<template>
  <div>
    <div
      v-if="showMenu"
      class="context-menu"
      :style="menuPosition"
      @click="handleMenuClick"
    >
      <div
        class="menu-item"
        @click="handleCopy"
        v-if="currentContextContent?.messageType === 0"
      >
        {{ getI18nPath('copy') }}
      </div>
      <!-- <div
        class="menu-item"
        @click="handleSave"
        v-if="[1, 5, 13].includes(currentContextContent?.messageType)"
      >
        {{ getI18nPath('save') }}
      </div> -->
      <div
        class="menu-item"
        @click="handleForward"
        v-if="canForward"
      >
        {{ getI18nPath('forward') }}
      </div>
    </div>
    <!-- 转发弹框 -->
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
      :forwardType="forwardType"
      :sessionListData="sessionListData"
      @submitForwardComplete="handleSubmitForwardComplete"
    ></forwardSession>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { MESSAGE_TYPE, FORWARD_MSG_TYPE, MESSAGE_MAX_LENGTH } from "@/constants";
import { createMessage } from "@/common/plugins/globalMessage";
import forwardSession from "@/components/forwardSession.vue";
import { getUserInfo } from "@/store";
import { messageIdGenerator } from "@/common/utils/encrypt";
const { ipcRenderer } = window.electron;

// 获取主渲染进程的 pinia 数据
const getMainPiniaData = (dataPath) => {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    ipcRenderer.once(`main-pinia-data-response-${requestId}`, (event, data) => {
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve(data.result);
      }
    });
    ipcRenderer.send("get-main-pinia-data", { dataPath, requestId });
  });
};

// 调用主渲染进程的 pinia 方法
const callMainPiniaMethod = (methodPath, ...args) => {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    ipcRenderer.once(`main-pinia-method-response-${requestId}`, (event, data) => {
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve(data.result);
      }
    });
    ipcRenderer.send("call-main-pinia-method", { methodPath, args, requestId });
  });
};

const props = defineProps({
  currentContextContent: {
    type: Object,
    default: () => ({}),
  },
  selectedText: {
    type: String,
    default: "",
  },
});

const showMenu = ref(false);
const menuPosition = ref({
  top: "0px",
  left: "0px",
});

// 转发相关状态
const forwardSessionShow = ref(false);
const forwardMsgList = ref([]);
const forwardType = ref(FORWARD_MSG_TYPE.SINGLE);

const show = async (x, y) => {
  // 先设置初始位置并显示
  menuPosition.value = {
    top: `${y}px`,
    left: `${x}px`,
  };
  showMenu.value = true;
  
  // 等待DOM渲染完成
  await nextTick();
  
  // 获取菜单元素
  const menuElement = document.querySelector('.context-menu');
  if (!menuElement) return;
  
  // 获取实际的菜单尺寸
  const menuRect = menuElement.getBoundingClientRect();
  const menuWidth = menuRect.width;
  const menuHeight = menuRect.height;
  
  // 获取视口尺寸
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  
  // 计算最终位置，处理边界情况
  let finalX = x;
  let finalY = y;
  
  // 右侧边界检查
  if (x + menuWidth > windowWidth) {
    finalX = x - menuWidth;
    // 如果左侧也放不下，则贴着右侧边缘
    if (finalX < 0) {
      finalX = windowWidth - menuWidth - 10;
    }
  }
  
  // 底部边界检查
  if (y + menuHeight > windowHeight) {
    finalY = y - menuHeight;
    // 如果上方也放不下，则贴着底部边缘
    if (finalY < 0) {
      finalY = windowHeight - menuHeight - 10;
    }
  }
  
  // 更新位置，确保不小于10px
  menuPosition.value = {
    top: `${Math.max(10, finalY)}px`,
    left: `${Math.max(10, finalX)}px`,
  };
};

const hide = () => {
  showMenu.value = false;
};

// 判断是否可以转发 - 所有消息类型都支持转发
const canForward = computed(() => {
  const msg = props.currentContextContent;
  return msg && msg.messageType !== undefined;
});

// 检查消息长度
const checkMessageLength = (msg) => {
  if (msg.messageType === MESSAGE_TYPE.TEXT) {
    const content = msg.text || msg.msgContent || "";
    if (content.length > MESSAGE_MAX_LENGTH) {
      return false;
    }
  } else if (msg.messageType === MESSAGE_TYPE.QUOTE) {
    // 引用消息需要检查引用的文本内容
    try {
      const quoteContent = typeof msg.msgContent === 'string' 
        ? JSON.parse(msg.msgContent) 
        : msg.msgContent || {};
      if (quoteContent.text && quoteContent.text.length > MESSAGE_MAX_LENGTH) {
        return false;
      }
    } catch (e) {
      // 解析失败，不检查长度
    }
  }
  return true;
};

// 将预览消息格式转换为转发消息格式（参考收藏菜单的实现）
const convertMessageToForwardFormat = async (msg) => {
  const userInfo = await getUserInfo();
  const msgTime = msg.createdAt || msg.msgTime || Date.now();
  const clientMsgID = messageIdGenerator();

  let forwardMsg = {
    _id: clientMsgID,
    messageType: msg.messageType,
    msgType: msg.messageType,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    clientMsgID: msg._id || msg.id || msg.clientMsgID || clientMsgID,
  };

  // 根据消息类型设置内容
  switch (msg.messageType) {
    case MESSAGE_TYPE.TEXT: // 文本
      forwardMsg.text = msg.text || msg.msgContent || "";
      forwardMsg.msgContent = msg.text || msg.msgContent || "";
      break;
    case MESSAGE_TYPE.IMAGE: // 图片
      let imageData = {};
      try {
        if(!msg.msgContentJson&&!msg.msgContent){
          imageData = msg
        }else{
         imageData = msg.msgContentJson || JSON.parse(msg.msgContent || '{}');
        }
      } catch (e) {
        imageData = {
          imageUrl: msg.imageUrl || "",
          localUrl: msg.localUrl || "",
          picSuffix: msg.picSuffix || "",
        };
      }
     
      const result = await window.api.checkFileExists(msg.localUrl);
      if (result && result.exists){
        forwardMsg.localUrl = msg.localUrl 
      }else{
        forwardMsg.localUrl = imageData.localUrl || ""
      }
      forwardMsg.msgContent = JSON.stringify({
        picWidth: imageData.picWidth || imageData.width || 200,
        picHeight: imageData.picHeight || imageData.height || 200,
        picSuffix: imageData.picSuffix || msg.picSuffix || "",
        thumbWidth: imageData.thumbWidth || imageData.width || 200,
        thumbHeight: imageData.thumbHeight || imageData.height || 200,
        thumbURL: imageData.thumbURL || imageData.originalURL || imageData.imageUrl || imageData.image || "",
        picOriginalURL: imageData.picOriginalURL || imageData.imageUrl || imageData.originalURL || imageData.image || "",
      });
      break;
    case MESSAGE_TYPE.FILE: // 文件
      let fileData = {};
      try {
        fileData = msg.msgContentJson || JSON.parse(msg.msgContent);
      } catch (e) {
        fileData = msg.File || {};
      }
      let fileLocalUrl = fileData.localUrl || msg.localUrl || "";
      forwardMsg.localUrl = fileLocalUrl;
      forwardMsg.msgContent = JSON.stringify({
        fileName: fileData.fileName || msg.fileName || "",
        fileSize: fileData.fileSize || msg.fileSize || 0,
        fileSuffix: fileData.fileSuffix || msg.fileSuffix || "",
        fileType: fileData.fileType || fileData.type || "",
        localUrl: fileLocalUrl,
        fileURL: fileData.fileURL || fileData.uri || "",
        isUpload: false,
        fileState: fileLocalUrl ? 1 : 0,
      });
      break;
    case MESSAGE_TYPE.VIDEO: // 视频
      let videoData = {};
      try {
        videoData = msg.msgContentJson || JSON.parse(msg.msgContent);
      } catch (e) {
        videoData = msg.Video || msg
      }
      let videoLocalUrl = msg.localUrl || videoData.localUrl || "";
      forwardMsg.localUrl = videoLocalUrl;

      forwardMsg.msgContent = JSON.stringify({
        fileName: videoData.fileName || msg.fileName || "",
        fileSize: videoData.fileSize || msg.fileSize || 0,
        fileSuffix: videoData.fileSuffix || msg.fileSuffix || "",
        fileType: videoData.fileType || msg.fileType || "",
        videoImageLocalUrl: msg.videoImageLocalUrl || videoData.videoImageLocalUrl || "",
        videoImageUrl: videoData.videoImageUrl || videoData.videoImage || msg.videoImageUrl || "",
        localUrl: videoLocalUrl,
        fileURL: videoData.fileURL || videoData.fileUrl || videoData.video || "",
        videoImageHeight: videoData.videoImageHeight  || msg.videoImageHeight || 1920,
        videoImageWidth: videoData.videoImageWidth || msg.videoImageWidth || 1080,
        isUpload: false,
        fileState: videoLocalUrl ? 1 : 0,
      });
      break;
    case MESSAGE_TYPE.OUTLINK: // 外链
      let linkData = {};
      try {
        linkData = JSON.parse(msg.linkContent || '{}');
      } catch (e) {
        linkData = msg
      }
      forwardMsg.msgContent = JSON.stringify({
        content: linkData.content || linkData.url || msg.content || "",
        name: linkData.name || msg.name || "",
        logo: linkData.logo || msg.logo || "",
        referrer: linkData.referrer || msg.referrer || "",
      });
      break;
    case MESSAGE_TYPE.ARTICLE: // 文章
      let articleData = {};
      try {
        articleData = msg.msgContentJson || JSON.parse(msg.msgContent || '{}');
      } catch (e) {
        articleData = msg.Article || {};
      }
      forwardMsg.msgContent = JSON.stringify(articleData);
      break;
    case MESSAGE_TYPE.VOICE: // 语音
      let voiceData = {};
      try {
        voiceData = msg.msgContentJson || JSON.parse(msg.msgContent || '{}');
      } catch (e) {
        voiceData = msg.Voice || {};
      }
      forwardMsg.msgContent = JSON.stringify({
        voiceURL: voiceData.voiceURL || msg.voiceURL || "",
        voiceTime: voiceData.voiceTime || msg.voiceTime || 0,
        voiceSize: voiceData.voiceSize || msg.voiceSize || 0,
        voiceSuffix: voiceData.voiceSuffix || msg.voiceSuffix || "",
        localUrl: voiceData.localUrl || msg.localUrl || "",
      });
      break;
    case MESSAGE_TYPE.QUOTE: // 引用
      let quoteData = {};
      try {
        quoteData = typeof msg.msgContent === 'string' 
          ? JSON.parse(msg.msgContent) 
          : msg.msgContent || {};
      } catch (e) {
        quoteData = {};
      }
      forwardMsg.messageType = MESSAGE_TYPE.TEXT;
      forwardMsg.msgType = MESSAGE_TYPE.TEXT;
      forwardMsg.text = quoteData.text || "";
      forwardMsg.msgContent = quoteData.text || "";
      forwardMsg.quoteData = msg.quoteData || "";
      break;
    default:
      // 其他类型，尝试使用 msgContent
      forwardMsg.msgContent = msg.msgContent || "";
      break;
  }

  return forwardMsg;
};

const handleCopy = () => {
  const textToCopy =
    props.selectedText || props.currentContextContent?.text || props.currentContextContent?.msgContent || "";
  navigator.clipboard
    .writeText(textToCopy)
    .then(() => {
      createMessage(getI18nPath('copySuccess'));
      hide();
    })
    .catch(() => {
      createMessage(getI18nPath('copyFailed'));
    });
};

const handleSave = async () => {
  const { messageType, msgContent } = props.currentContextContent;
  let msgContentJson = {};
  try {
    msgContentJson = JSON.parse(msgContent);
  } catch (error) {
    msgContentJson = msgContent;
  }
  hide();
  if ((messageType == 5 || messageType == 13) && !msgContentJson?.localUrl) {
    createMessage(getI18nPath('downSave'));
    hide();
    return;
  }
  ipcRenderer.removeAllListeners("save-file-response");
  
  if (messageType == 1) {
    let fileName = "";
    const { localUrl, picSuffix } = props.currentContextContent;
    fileName = localUrl?.substring(localUrl.lastIndexOf("/") + 1) || "";
    ipcRenderer.send("save-file", localUrl, fileName || `image.${picSuffix}`);
  } else if (messageType == 5 || messageType == 13) {
    let fileName = "";
    const { localUrl, fileSuffix } = msgContentJson || {};
    fileName = localUrl?.substring(localUrl.lastIndexOf("/") + 1) || "";
    
    // 如果是视频文件且文件名没有后缀，添加后缀
    if (messageType == 13 && fileSuffix && !fileName.includes('.')) {
      fileName = `${fileName}.${fileSuffix}`;
    } else if (messageType == 13 && fileSuffix && !fileName.endsWith(`.${fileSuffix}`)) {
      const lastDotIndex = fileName.lastIndexOf('.');
      if (lastDotIndex > 0) {
        fileName = fileName.substring(0, lastDotIndex) + `.${fileSuffix}`;
      } else {
        fileName = `${fileName}.${fileSuffix}`;
      }
    }

    ipcRenderer.send("save-file", localUrl, fileName);
  }

  // 添加保存结果监听
  ipcRenderer.once("save-file-response", (event, response) => {
    if (response.success) {
      createMessage(getI18nPath('saveSuccess'));
    } else {
      createMessage(response.error || getI18nPath('saveFailed'));
    }
    hide();
  });
};

const handleForward = async () => {
  const msg = props.currentContextContent;
  if (!msg) {
    hide();
    return;
  }

  let msgContentJson = {};
  try {
    msgContentJson = typeof msg.msgContent === 'string' 
      ? JSON.parse(msg.msgContent || '{}') 
      : msg.msgContent || {};
  } catch (error) {
    msgContentJson = msg.msgContent || {};
  }

  // 检查消息长度
  if (!checkMessageLength(msg)) {
    createMessage(getI18nPath('forwardMessageTooLong'));
    hide();
    return;
  }

  // 检查文件和视频是否已下载
  // if ((msg.messageType == MESSAGE_TYPE.FILE || msg.messageType == MESSAGE_TYPE.VIDEO)) {
  //   const localUrl = msgContentJson?.localUrl || msg.localUrl;
  //   if (!localUrl) {
  //     createMessage(getI18nPath('forwardTips'));
  //     hide();
  //     return;
  //   }
  // }

  try {
    // 转换为转发消息格式
    const forwardMsg = await convertMessageToForwardFormat(msg);
    
    // 设置转发消息列表和类型
    forwardMsgList.value = [forwardMsg];
    forwardType.value = FORWARD_MSG_TYPE.SINGLE;
    
    // 显示转发弹框
    forwardSessionShow.value = true;
    
    hide();
  } catch (error) {
    console.error('转发消息失败:', error);
    hide();
  }
};

// 转发完成回调
const handleSubmitForwardComplete = () => {
  forwardSessionShow.value = false;
  forwardMsgList.value = [];
};

const handleMenuClick = (event) => {
  event.stopPropagation(); // 阻止事件冒泡
};

// 组件挂载和卸载时不需要特殊处理，方法已准备好

defineExpose({
  show,
  hide,
});
const sessionListData = ref([]);
onMounted(async () => {
  const sessionList = await getMainPiniaData('sessionList');
  sessionListData.value = sessionList;
})

</script>

<style scoped lang="less">
.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  padding: 4px 0;
  .menu-item {
    padding: 10px 16px;
    cursor: pointer;
    min-width: 80px;
    &:hover {
      background-color: #ededed;
    }
  }
}
</style>

