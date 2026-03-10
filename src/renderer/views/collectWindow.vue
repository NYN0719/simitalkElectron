<template>
  <div class="collect-window">
    <!-- 顶部标题 -->
    <div class="header-title">
      <h3>{{ getI18nPath('sendCollectTo') }}"{{ receiverName }}"</h3>
    </div>

    <!-- 收藏组件内容 -->
    <div class="collect-content-wrapper">
      <Collect ref="collectRef" source="editor" />
    </div>

    <!-- 底部操作按钮 -->
    <div class="footer-actions">
      <el-button @click="handleCancel">{{ getI18nPath('cancel') }}</el-button>
      <el-button type="primary" :disabled="selectedCount === 0" @click="handleSend">{{ getI18nPath('send') }} {{ selectedCount>1?'('+selectedCount+')':'' }}</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import Collect from '@/components/collect/index.vue';
import forwardSession from '@/components/forwardSession.vue';
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";
import { MessageManager } from "@/common/utils/message";
import { ElMessage } from 'element-plus';
import { useCollection } from '@/composables/useCollection'
import { messageIdGenerator } from "@/common/utils/encrypt";
import { getChatItemContent, formatBytes, formatString } from "@/common/utils/index";
import { FORWARD_MSG_TYPE, MESSAGE_TYPE } from "@/constants";
const { getI18nPath } = useI18nPath('message.renderer.components.collectWindow');
const { getI18nPath:getI18nPath2 } = useI18nPath('message.renderer.components.forwardSession');
const {
  handleMultiForwardCollection,
} = useCollection()
const { ipcRenderer } = window.electron
const route = useRoute();
const chatStore = useChatStore();

// 接收者名称
const receiverName = ref('');
// Collect 组件引用
const collectRef = ref(null);
// 会话信息
const sessionId = ref('');
const sessionType = ref('');

// 转发相关状态（不再使用弹窗）
const forwardMsgList = ref([]);

// 计算选中的数量
const selectedCount = computed(() => {
  return collectRef.value?.selectedCollections?.length || 0;
});
const selectList = ref([]);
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
const init = async () => {
  // 通过 IPC 从主渲染进程获取当前会话信息
  receiverName.value = route.query.sessionName || '';
  sessionId.value = route.query.thirdID || '';
  try {
    const nowSession = await getMainPiniaData('nowSession');
    if (nowSession && nowSession.thirdID) {
      // 设置 selectList 用于发送消息
      selectList.value = [nowSession];
    } 
  } catch (error) {
    console.error('获取主窗口数据失败:', error);
  }
}

onMounted(async () => {
  await init();
   // 监听窗口URL更新
  // ipcRenderer.on('update-window-url', (_, query) => {
  //   const queryObj = Object.fromEntries(new URLSearchParams(query))
  //   receiverName.value = queryObj.sessionName || '';
  //   sessionId.value = queryObj.sessionId || queryObj.thirdID || '';
  //   sessionType.value = queryObj.sessionType || '';
  // })
});

// 取消操作
const handleCancel = () => {
  ipcRenderer.send('close-collect-window');
};

// 发送操作
const handleSend = async () => {
  const selectedCollections = collectRef.value?.selectedCollections || [];
  const forwardMsgList = await handleMultiForwardCollection(selectedCollections);
  sendToCurrentSession(forwardMsgList);
  // 关闭窗口
  ipcRenderer.send('close-collect-window');
};

// 直接发送到当前会话
const sendToCurrentSession = async (msgList) => {
  msgList.forEach(item=>{
  if(item.isMerged){
      sendForwardMerged(item.data);
   }else{
      sendForwardOneByOne(item.data);
   }
  })
};

const sendForwardOneByOne = async (propsData) => {
  const messageManager = new MessageManager();

  const userInfo = await getMainPiniaData(`state.userInfo`).catch(() => ({}));
  const buildOriginAuthor = (src) => {
    if (!src) return null;
    const isSelf = src.msgBelong === 0 || src.isSelf === true;
    if (isSelf) {
      if (!userInfo?.id) return null;
      return {
        avatar: userInfo.userHeadUrl,
        name: userInfo.userNick || userInfo.userName || "",
        userId: userInfo.id,
      };
    }
    const userId = src.userId ?? src.senderID ?? src.senderId ?? src.sendUserId;
    const avatar = src.userHeadUrl ?? src.avatar ?? "";
    const name =
      src.markName ||
      src.userGroupNick ||
      src.userNick ||
      src.userName ||
      src.nickName ||
      "";
    if (!userId && !name && !avatar) return null;
    return { avatar, name, userId };
  };
  
  //获取转发消息
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  // 使用独立副本，避免修改 props - 先转为纯对象再复制
  const messageList = propsData.map(msg => {
    // 将 Proxy 对象转为纯对象
    const plainMsg = JSON.parse(JSON.stringify(msg));
    // 手动恢复 thumbnailImagesPreview（因为它可能在序列化时丢失）
    if (msg.thumbnailImagesPreview) {
      plainMsg.thumbnailImagesPreview = Array.isArray(msg.thumbnailImagesPreview) 
        ? [...msg.thumbnailImagesPreview] 
        : msg.thumbnailImagesPreview;
    }
    return plainMsg;
  });
  for (let i = 0; i < messageList.length; i++) {
    const { msgContent, msgType, localUrl, thumbnailImagesPreview } = messageList[i];
    const originAuthor = buildOriginAuthor(messageList[i]);
    const originAuthorJson = originAuthor ? JSON.stringify(originAuthor) : null;
    
    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType,
        msgContent,
        localUrl,
        thumbnailImagesPreview: thumbnailImagesPreview || [], // 确保是纯数组
      };
       data.targetID = ele.thirdID;
       data.chartType = ele.thirdType;
      if (msgType === 25) {
        data.msgType = 0;
        data.msgContent = JSON.parse(data.msgContent).text;
      }

      if (msgType === 2) {
        data.msgType = 0;
        data.msgContent =`[${getI18nPath2('voiceMsg')}]`;
      }
      
      if (msgType === 131) {
        data.msgContent = getChatItemContent(data);
        data.msgType = 0;
      }
      
      const message = messageManager.getMessage(data);
      if (originAuthorJson && message?.messageBody?.messageOriginAuthor == null) {
        message.messageBody.messageOriginAuthor = originAuthorJson;
      }
      sendForwardMessage.messageList[i].push(message);
    });
  }
  //发送消息（逐条转发）
  messageManager.sendMessage(sendForwardMessage);
};
const sendForwardMerged = async (propsData) => {
  const messageManager = new MessageManager();
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = propsData.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  messageList.forEach((item) => {
    const { msgType } = item;
    const data = {
      ...item,
    };

    if (msgType === MESSAGE_TYPE.QUOTE) {
      data.msgType = 0;
      data.msgContent = JSON.parse(data.msgContent).text;
    }
    sendForwardMessage.messageList.push(data);
  });
  const userList = selectList.value.map((item) => {
    return {
      ...item,
      targetID: item.thirdID ,
      chartType: item.thirdType,
      clientMessageId: messageIdGenerator(),
      messageId: messageIdGenerator(),
    };
  });

  sendForwardMessage.userList = userList;
  sendForwardMessage.forwardMsgType = FORWARD_MSG_TYPE.MERGED;
  messageManager.sendMessage(JSON.parse(JSON.stringify(sendForwardMessage)));
};
</script>

<style scoped lang="less">
.collect-window {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
  overflow: hidden;
  :deep(.main-header){
    -webkit-app-region: no-drag;
  }
}

.header-title {
  background-color: #EDEDED;
  border-bottom: 1px solid #e0e0e0;
  height: 40px;
  line-height: 40px;
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    color: #333;
    text-align: center;
  }
}

.collect-content-wrapper {
  flex: 1;
  overflow: hidden;
  
  :deep(.collect) {
    height: 100%;
  }
}

.footer-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  background-color: #EDEDED;
  border-top: 1px solid #e0e0e0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
  
  .selected-count {
    margin-left: 8px;
    font-size: 14px;
    color: #666;
  }
  .el-button {
    min-width: 100px;
    height: 36px;
  }
}
</style>
