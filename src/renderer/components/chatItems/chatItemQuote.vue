<template>
  <div
    class="quote-box"
    :class="{ 'quote-box-reverse': chatItem.msgBelong == 0 }"
  >
    <div
      class="content-text-box"
      :style="{
        background: chatItem.msgBelong == 0 ? '#3d8af5' : '#fff',
        color: chatItem.msgBelong == 0 ? '#fff' : '#1a1a1a',
      }"
    >
      <pre v-html="formattedQuoteText"></pre>
    </div>
    <!-- 引用消息 -->
    <div class="content-quote">
      <!-- 引用消息展示  -->
      <div
        class="qutedataObj"
        @contextmenu.prevent.stop="showMenu($event, parsedData.quoteData)"
      >
        <!-- 文本 -->
        <div
          class="qutedata qutaQuatText"
          v-if="parsedData.quoteData?.messageType == 0"
        >
          <el-tooltip
            :placement="chatItem.msgBelong == 0 ? 'left' : 'right'"
            effect="light"
            popper-class="quote-tooltip"
            :teleported="true"
            :show-after="200"
            :popper-options="quoteTooltipPopperOptions"
          >
            <template #content>
              <div class="quote-content-popover-box">
                <pre
                  style="
                    white-space: pre-wrap;
                    max-height: none;
                    overflow: visible;
                  "
                  class="quoteUserName"
                  >{{ `${chatItem.qutamsg}` }}</pre
                >
              </div>
            </template>
            <div>
              <pre
                style="white-space: normal"
                class="quoteUserName"
                v-if="chatItem.msgBelong == 1"
                >{{
                  `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
                }}</pre
              >
              <pre style="white-space: normal" class="quoteUserName" v-else>{{
                `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
              }}</pre>
            </div>
          </el-tooltip>
        </div>

        <!-- 语音通话消息 -->
        <div
          v-if="
            parsedData?.quoteData?.messageType == 130 ||
            parsedData?.quoteData?.messageType == 131
          "
          class="qutedata"
        >
          <p>
            <span class="quoteUserName">
              {{
                parsedData?.quoteData?.user.userNick ||
                parsedData.quoteData?.user.name
              }}:</span
            >
            <span v-if="isQuoteMessageNotDeleted">{{
              getI18nPath("voiceCall")
            }}</span>
            <span v-else>{{ chatItem.qutamsg }}</span>
          </p>
        </div>

        <!-- 文件 -->
        <div
          class="qutedata disAc"
          v-else-if="parsedData.quoteData?.messageType == 5"
          @click="handleQuoteFileClick(chatItem.quotedMsgInfo)"
        >
          <p class="quoteUserName">
            <span>
              {{
                chatItem.quotedMsgInfo?.userNick ||
                parsedData.quoteData?.user.name
              }}:
            </span>
            <span v-if="!isQuoteMessageNotDeleted">
              {{ chatItem.qutamsg }}
            </span>
            <span v-else>
              {{ formatString(parsedData.quoteData?.File.fileName) }}
            </span>
          </p>
          <img
            v-if="isQuoteMessageNotDeleted && quoteFileIcon"
            :src="quoteFileIcon"
            alt=""
          />
        </div>

        <!-- 图片 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 1"
        >
          <div v-if="isQuoteMessageNotDeleted" class="quoteUserName">
            {{
              `${chatItem.quotedMsgInfo?.userNick || chatItem.quotedMsgInfo?.nickName || parsedData.quoteData?.user.userNick || parsedData.quoteData?.user.name}： `
            }}
          </div>
          <div v-if="isQuoteMessageNotDeleted">
            <img
              ref="imageRef"
              v-if="parsedQutamsg?.localUrl"
              :src="`file://${parsedQutamsg?.localUrl}`"
              class="content-img"
              style="width: 50px; height: 50px"
              @error="handleImageErrorQute(parsedQutamsg)"
              lazy
              @contextmenu.prevent
              @click="handleClickPreviewImage(parsedQutamsg,parsedData.quoteData)"
            />
          </div>
          <div v-else>
            {{
              `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
            }}
          </div>
        </div>

        <!-- 视频 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 13"
          @click.stop="locateMsgVideo(chatItem.quotedMsgInfo)"
        >
          <div v-if="isQuoteMessageNotDeleted" class="quoteUserName">
            {{
              `${chatItem.quotedMsgInfo?.userNick || chatItem.quotedMsgInfo?.nickName || parsedData.quoteData?.user.name}： `
            }}
          </div>
          <div v-if="isQuoteMessageNotDeleted" class="qutavideoItem">
            <img
              v-if="
                (chatItem.quotedMsgInfo?.videoImageLocalUrl ||
                  chatItem.quotedMsgInfo?.videoImageUrl) &&
                !videoExistsQute
              "
              :src="`file://${chatItem.quotedMsgInfo?.videoImageLocalUrl || chatItem.quotedMsgInfo?.videoImageUrl}`"
              alt=""
              @error="handleVideoErrorQute($event, chatItem.quotedMsgInfo)"
              lazy
              style="
                width: 60px;
                max-height: 200px;
                min-height: 35px;
                flex-shrink: 0;
                vertical-align: bottom;
              "
            />
            <div
              style="width: 60px; height: 80px; background: #ebebeb"
              v-if="videoExistsQute"
            ></div>
            <div
              class="playClass-container"
              v-if="chatItem.quotedMsgInfo?.fileState == 1"
            >
              <div class="playClass"></div>
            </div>
            <el-progress
              type="circle"
              :width="26"
              :stroke-width="2"
              :percentage="chatItem.quotedMsgInfo?.percentage"
              class="videoProGress"
              v-else
            >
              <template #default>
                <div
                  class="videoDownClass"
                  v-if="
                    (chatItem.quotedMsgInfo?.fileState == 0 &&
                      chatItem.quotedMsgInfo?.percentage == 0) ||
                    chatItem.quotedMsgInfo?.fileState == 2
                  "
                >
                  <img src="../../assets/images/upload.png" alt="" />
                </div>
                <div
                  class="videoDownClass"
                  v-if="
                    chatItem.quotedMsgInfo?.fileState == 0 &&
                    chatItem.quotedMsgInfo?.percentage
                  "
                >
                  <img src="../../assets/images/pause.png" alt="" />
                </div>
              </template>
            </el-progress>
          </div>
          <div v-else>
            {{
              `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
            }}
          </div>
        </div>

        <!-- 语音 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 2"
          @click="locateMsg(chatItem.quotedMsgInfo)"
        >
          <div v-if="isQuoteMessageNotDeleted" class="quoteUserName">
            {{
              `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name}： `
            }}
          </div>
          <div
            :style="{
              width: `${(parsedData.quoteData.voiceTime / 45) * 100 + 40}px`,
            }"
            v-if="isQuoteMessageNotDeleted"
          >
            <img
              class="qutaVoice"
              src="../../assets/images/icon_voice.png"
              alt=""
            />
            <p class="voice-time" style="float: right">
              {{
                parsedQutamsg?.voiceTime ? parsedQutamsg.voiceTime + "″" : ""
              }}
            </p>
          </div>
          <div v-else>
            {{
              `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
            }}
          </div>
        </div>

        <!-- 引用消息的消息文本 -->
        <div
          class="qutedata"
          style="align-items: normal"
          v-else-if="parsedData.quoteData?.messageType == 25"
        >
          <el-tooltip
            :placement="chatItem.msgBelong == 0 ? 'left' : 'right'"
            effect="light"
            trigger="hover"
            popper-class="quote-tooltip"
            :teleported="true"
            :show-after="200"
            :popper-options="quoteTooltipPopperOptions"
          >
            <template #content>
              <div class="quote-content-popover-box">
                <pre
                  style="white-space: pre-wrap"
                  class="quoteUserName"
                  v-if="isQuoteMessageNotDeleted"
                  >{{ `${filterQuoteText(parsedData.quoteData.text)}` }}</pre
                >
                <p v-else>{{ chatItem.qutamsg }}</p>
              </div>
            </template>
            <div class="qutaQuatText">
              <pre
                v-if="isQuoteMessageNotDeleted"
                style="white-space: normal"
                class="quoteUserName"
              >
                {{
                  nowSession.thirdType == 0
                    ? parsedData.quoteData?.user.name || chatItem.nickName
                    : chatItem.quotedMsgInfo?.userNick ||
                      parsedData.quoteData?.user.name
                }}: {{ filterQuoteText(parsedData.quoteData.text) }}
              </pre>
              <p v-else>
                {{
                  `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
                }}
              </p>
            </div>
          </el-tooltip>
        </div>

        <!-- 名片 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 6"
          @click="locateMsg(chatItem.quotedMsgInfo)"
        >
          <div v-if="nowSession.thirdType == 0" class="quoteUserName">
            {{ `${parsedData.quoteData?.user.name || chatItem.nickName}： ` }}
          </div>
          <div v-else class="quoteUserName">
            {{
              `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name}： `
            }}
          </div>
          <div>
            <p v-if="isQuoteMessageNotDeleted">
              {{ getI18nPath("userCard") }}
            </p>
            <p v-else>{{ `${chatItem.qutamsg}` }}</p>
          </div>
        </div>

        <!-- 文章 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 69"
          @click="locateMsg(chatItem.quotedMsgInfo)"
        >
          <div v-if="nowSession.thirdType == 0" class="quoteUserName">
            {{ `${chatItem.quotedMsgInfo?.senderUserNick || parsedData.quoteData?.user.name || chatItem.nickName}： ` }}
          </div>
          <div v-else class="quoteUserName">
            <!-- 群组 -->
            {{
              `${chatItem.quotedMsgInfo?.senderUserNick || chatItem.quoteData?.user.name || chatItem.nickName || chatItem.userNick || chatItem.userName}：`
            }}
          </div>
          <div>
            <p v-if="isQuoteMessageNotDeleted">
              {{ getI18nPath("articleMsg") }}
            </p>
            <p v-else>{{ `${chatItem.qutamsg}` }}</p>
          </div>
        </div>

        <!-- 合并转发 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 30"
        >
          <div v-if="isQuoteMessageNotDeleted" class="quoteUserName">
            {{
              `${parsedData.quoteData?.user.userNick || parsedData.quoteData?.user.name || ""} `
            }}：
          </div>
          <div>
            <p
              v-if="isQuoteMessageNotDeleted"
              @click="handleHebingMsgClick('2', chatItem)"
              style="white-space: wrap"
            >
              {{ `${getMessageSenders}${getI18nPath("userMsgHistory")}` }}
            </p>
            <p v-else>
              {{
                `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
              }}
            </p>
          </div>
        </div>
        <!-- 外部分享链接 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 70"
        >
          {{
            `${parsedData.quoteData?.user.userNick || parsedData.quoteData?.user.name || ""} `
          }}：

          <p v-if="isQuoteMessageNotDeleted" @click="handleClickOutLink()">
            {{ getI18nPath("outLink") }}
          </p>
          <p v-else>{{ chatItem.qutamsg }}</p>
        </div>
        <!-- 系统公告 -->
        <div
          class="qutedata"
          v-else-if="parsedData.quoteData?.messageType == 71"
        >
          {{
            `${parsedData.quoteData?.user.userNick || parsedData.quoteData?.user.name || ""} `
          }}：

          <p v-if="isQuoteMessageNotDeleted" @click="handleClickOutLink()">
            {{ getI18nPath("systemNotice") }}
          </p>
          <p v-else>{{ chatItem.qutamsg }}</p>
        </div>
        <div class="qutedata" v-else-if="parsedData.quoteData?.messageType == 71">
          <div>
          {{ getI18nPath("noSupportMsgType") }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { formatString } from "@/common/utils/index";
import { ElMessageBox, ElMessage } from "element-plus";
import { useChatStore } from "@/store/pinia";
import { nextTick } from "vue";
import { createMessage } from "@/common/plugins/globalMessage";
import DOMPurify from "dompurify";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import { PREVIEW_SOURCE } from "@/constants/index";
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";

const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
  nowSession: {
    type: Object,
    required: true,
  },
  multiSelect: {
    type: Boolean,
    default: false,
  },
});

const chatStore = useChatStore();
const videoExistsQute = ref(false);

const quoteTooltipPopperOptions = {
  strategy: "fixed",
  modifiers: [
    { name: "offset", options: { offset: [0, 8] } },
    { name: "preventOverflow", options: { boundary: "viewport", padding: 12 } },
    {
      name: "flip",
      options: {
        // 只允许左右方向回退，避免翻到上/下导致“跑上去”
        fallbackPlacements: [
          "right",
          "right-start",
          "right-end",
          "left",
          "left-start",
          "left-end",
        ],
      },
    },
  ],
};

// 计算属性：判断引用消息是否未被删除
const isQuoteMessageNotDeleted = computed(() => {
  return props.chatItem.qutamsg != getI18nPath("disappearMsg");
});

// 点击消息定位
function locateMsg(locateMsg) {
  // props.chatItem.qutamsg = "该消息可能被删除或撤回"
  if (props.chatItem.qutamsg == getI18nPath("disappearMsg")) return;
  if (props.chatItem.msgType == 20) {
    videoExistsQute.value = true;
    nextTick(() => {
      locateMsgVideo(props.chatItem);
    });
    return;
  }
  const chatList = chatStore.chatList;
  const loadedMsg = chatList.find(
    (item) => item.clientMsgID === locateMsg.clientMsgID
  );
  if (loadedMsg) {
    chatStore.locateClientMsgId = loadedMsg.clientMsgID;
  } else {
    chatStore.getChaList({
      thirdID: chatStore.nowSession.thirdID,
      isFirst: false,
      locateMsgId: locateMsg.clientMsgID,
    });
    chatStore.locateClientMsgId = locateMsg.clientMsgID;
  }
  chatStore.setContextMenu({
    show: false,
  });
}
function locateMsgVideo(videoItem) {
  if (props.chatItem.qutamsg == getI18nPath("disappearMsg")) return;

  if (videoItem.fileState != 1) {
    locateMsg(videoItem);
  } else {
    // 检查视频文件是否存在
    window.api.checkFileExists(videoItem.localUrl).then((data) => {
      if (!data.exists) {
        // 重置引用视频状态
        videoItem.fileState = 0;
        videoItem.isUpload = false;
        videoItem.percentage = 0;

        // 重置原视频状态
        const chatList = chatStore.chatList;
        const originalMsg = chatList.find(
          (item) => item.clientMsgID === videoItem.clientMsgID
        );
        if (originalMsg) {
          originalMsg.fileState = 0;
          originalMsg.isUpload = false;
          originalMsg.percentage = 0;
          const msgContentObj = JSON.parse(originalMsg.msgContent);
          msgContentObj.fileState = 0;
          msgContentObj.isUpload = false;
          msgContentObj.percentage = 0;
          updateFileToChatOrGroup({
            thirdID: props.nowSession.thirdID,
            thirdType: props.nowSession.thirdType,
            clientMsgID: originalMsg.clientMsgID,
            msgContent: JSON.stringify(msgContentObj),
          });
        }
        return;
      }
      // 使用新窗口预览视频
      window.electron.ipcRenderer.send("open-media-preview", {
        clientMsgID: videoItem.clientMsgID,
        url: videoItem.localUrl,
        type: "video",
        nowSession: JSON.parse(JSON.stringify(props.nowSession)),
        source: PREVIEW_SOURCE.CHAT,
      });
    });
  }
}
const parsedData = computed(() => {
  try {
    const data = JSON.parse(props.chatItem.msgContent);
    // 判断 messageType 是否为 25，并进行替换
    if (data.quoteData?.messageType === 25) {
      data.text = data.text.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    } else {
      data.text = data.text.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    }
    return data;
  } catch (e) {
    return props.chatItem.msgContent;
  }
});

// 安全地解析qutamsg，避免撤回消息的JSON解析错误
const parsedQutamsg = computed(() => {
  if (props.chatItem.qutamsg === getI18nPath("disappearMsg")) {
    return null;
  }
  try {
    return JSON.parse(props.chatItem.qutamsg);
  } catch (e) {
    return null;
  }
});

const quoteFileIcon = computed(() => {
  if (!isQuoteMessageNotDeleted.value) {
    return "";
  }
  const fileData = parsedData.value?.quoteData?.File || {};
  const fileUrl =
    fileData.fileUrl ||
    fileData.fileURL ||
    fileData.url ||
    fileData.localUrl ||
    props.chatItem?.quotedMsgInfo?.fileURL ||
    "";
  const fileType =
    fileData.type ??
    props.chatItem?.quotedMsgInfo?.fileType ??
    props.chatItem?.quotedMsgInfo?.fileSuffixType ??
    props.chatItem?.quotedMsgInfo?.fileSuffix;

  return getFileTypeImagesByUrlOrType(fileUrl, fileType);
});

const formattedQuoteText = computed(() => {
  if (!parsedData.value?.text) {
    return "";
  }

  // 链接正则表达式，匹配http/https开头的链接
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]+)*)?/g;

  // 替换文本中的链接为可点击的HTML
  const formattedText = parsedData.value.text.replace(urlRegex, (url) => {
    // 验证URL格式
    try {
      new URL(url);
      // 使用data-url属性存储URL，而不是直接在onclick中使用
      return `<a href="javascript:void(0)" data-url="${url}" class="message-link">${url}</a>`;
    } catch (e) {
      // 如果URL格式无效，返回原始文本
      return url;
    }
  });

  // 使用DOMPurify消毒HTML内容
  return DOMPurify.sanitize(formattedText, {
    ALLOWED_TAGS: ["a"], // 空数组表示不允许任何标签
    KEEP_CONTENT: true, // 保留标签内的文本内容
  });
});

// 打开引用文件
const downloadQutaData = (item) => {
  createMessage(getI18nPath("noSupportOpen"));
};

// 图片加载错误处理
async function handleImageErrorQute(msgItem) {
  if (msgItem.localUrl) {
    try {
      const result = await window.api.checkFileExists(msgItem.localUrl);
      if (!result.exists) {
        // 如果文件不存在，更新消息内容
        props.chatItem.qutamsg = getI18nPath("disappearMsg");
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
      props.chatItem.qutamsg = getI18nPath("fileDeleted");
    }
  } else {
    props.chatItem.qutamsg = getI18nPath("disappearMsg");
  }
}

// 视频错误处理
const handleVideoErrorQute = async (event, msgItem) => {
  if (msgItem.videoImageLocalUrl) {
    try {
      const result = await window.api.checkFileExists(
        msgItem.videoImageLocalUrl
      );
      console.log("检查文件结果:", result);
      if (!result.exists) {
        videoExistsQute.value = true;
        console.log("文件不存在");
        // 如果文件不存在，更新消息内容
        props.chatItem.qutamsg = getI18nPath("disappearMsg");
      } else {
        videoExistsQute.value = false;
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
      props.chatItem.qutamsg = getI18nPath("disappearMsg");
    }
  } else {
    props.chatItem.qutamsg = getI18nPath("disappearMsg");
  }
};

// 视频下载控制
const startOrcontinueDownFileVideo = (item) => {
  window.api.startDownFile({
    ...item,
    ...props.nowSession,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};

const pauseFileVideo = (item) => {
  window.api.pauseDownFile({
    ...item,
    ...props.nowSession,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};

// 打开引用的合并转发
const openHebingMsg = (num, itemObj) => {
  if (num == 2) {
    // 点击引用的合并转发消息
    if (itemObj.quotedMsgInfo.ID) {
      const parsed = JSON.parse(itemObj.quotedMsgInfo.msgContent) || [];
      const transParsed = parsed.map((e) => {
        return {
          ...e,
          // 记录外层的消息id
          originClientMsgID: props.chatItem.clientMsgID,
          isForward: true,
          msgContentJson: e.msgContent ? JSON.parse(e.msgContent) : {},
        };
      });
      chatStore.setHebingMsgData({
        show: true,
        messages: transParsed,
        title: getMessageSenders.value,
      });
    }
  }
};

// 打开引用的文字 判断链接
const openQuat = (item) => {
  // 检查是否包含链接
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]+)*)?/g;

  // 如果包含链接，处理链接
  if (urlRegex.test(item)) {
    const formattedText = item.replace(urlRegex, (url) => {
      try {
        new URL(url);
        // 使用内联样式确保颜色和下划线生效
        return `<span style="color: #3D8AF5; text-decoration: underline; cursor: pointer;" data-url="${url}" class="message-link">${url}</span>`;
      } catch (e) {
        return url;
      }
    });

    // 使用自定义类名，以便在全局样式中定义
    ElMessageBox.alert(formattedText, {
      confirmButtonText: "确定",
      closeOnClickModal: true,
      showClose: false,
      customClass: "custom-message-box link-message-box", // 添加特定类名
      dangerouslyUseHTMLString: true, // 允许使用HTML
    });

    // 在下一个事件循环中添加事件监听器
    nextTick(() => {
      const messageBox = document.querySelector(".link-message-box");
      if (messageBox) {
        const links = messageBox.querySelectorAll(".message-link");
        links.forEach((link) => {
          // 移除可能存在的旧事件监听器
          link.removeEventListener("click", handleMessageBoxLinkClick);
          // 添加新的事件监听器
          link.addEventListener("click", handleMessageBoxLinkClick);
        });
      }
    });
  } else {
    // 如果不包含链接，正常显示
    ElMessageBox.alert(item, {
      confirmButtonText: "确定",
      closeOnClickModal: true,
      showClose: false,
      customClass: "custom-message-box",
    });
  }
};

const handleMessageBoxLinkClick = (event) => {
  event.preventDefault();
  event.stopPropagation();

  const url = event.target.getAttribute("data-url");
  if (url) {
    try {
      new URL(url);
      // 使用一个标志变量防止重复打开
      if (!window._isOpeningLink) {
        window._isOpeningLink = true;
        // 使用electron的shell模块打开链接
        window.api.openExternal(url).finally(() => {
          // 操作完成后重置标志
          setTimeout(() => {
            window._isOpeningLink = false;
          }, 1000); // 设置一个延迟，防止快速点击
        });
      }
    } catch (e) {
      console.error("无效的URL:", url);
      ElMessage.error(getI18nPath("invalidLink"));
    }
  }
};

// 合并转发上的名字展示
const getMessageSenders = computed(() => {
  // 处理引用的合并转发消息
  if (
    props.chatItem.quotedMsgInfo?.ID &&
    props.chatItem.quotedMsgInfo?.msgType == 30
  ) {
    const qutaMageList = JSON.parse(
      props.chatItem.quotedMsgInfo?.msgContent || "[]"
    );
    if (!Array.isArray(qutaMageList) || qutaMageList.length === 0) return "";
    const hasGroupNick = qutaMageList.some((msg) => msg.user?.userGroupNick);
    if (hasGroupNick) {
      return getI18nPath("groupChat");
    }
    const uniqueUsers = new Set(
      qutaMageList.map((msg) => msg.user.userNick || msg.user.name)
    );
    const userArray = Array.from(uniqueUsers);
    return processUserArray(userArray);
  }
  return "";
});

// 处理用户数组逻辑
const processUserArray = (userArray) => {
  if (!userArray || userArray.length === 0) {
    return getI18nPath("groupChat");
  }

  // 直接返回第一个用户名
  if (userArray.length === 1) {
    return userArray[0];
  }

  if (userArray.length === 2) {
    if (userArray[1]) {
      return `${userArray[0]}${getI18nPath("and")}${userArray[1]}`;
    } else {
      return userArray[0];
    }
  }

  return getI18nPath("groupChat");
};

const handleQuoteTextClick = (text) => {
  if (props.multiSelect) {
    return null;
  }
  return openQuat(text);
};

const handleHebingMsgClick = (num, item) => {
  if (props.multiSelect) {
    return null;
  }
  return openHebingMsg(num, item);
};

const handleQuoteFileClick = async (item) => {
  if (props.multiSelect) {
    return null;
  }
  if (props.chatItem.qutamsg == getI18nPath("disappearMsg")) return;

  if (item.fileState != 1) {
    locateMsg(item);
  } else {
    try {
      // 先检查文件是否存在
      const data = await window.api.checkFileExists(item.localUrl);
      if (!data.exists) {
        locateMsg(item);
        // 重置引用文件状态
        item.fileState = 0;
        item.isUpload = false;
        item.percentage = 0;
        // 重置原文件状态
        const chatList = chatStore.chatList;
        const originalMsg = chatList.find(
          (msg) => msg.clientMsgID === item.clientMsgID
        );
        if (originalMsg) {
          originalMsg.fileState = 0;
          originalMsg.isUpload = false;
          originalMsg.percentage = 0;
          const msgContentObj = JSON.parse(originalMsg.msgContent);
          msgContentObj.fileState = 0;
          msgContentObj.isUpload = false;
          msgContentObj.percentage = 0;
          updateFileToChatOrGroup({
            thirdID: props.nowSession.thirdID,
            thirdType: props.nowSession.thirdType,
            clientMsgID: originalMsg.clientMsgID,
            msgContent: JSON.stringify(msgContentObj),
          });
        }
        ElMessage.error(getI18nPath("noFileTips"));
        // 定位到原消息
        return;
      }

      // 文件存在，尝试打开
      const result = await window.electron.ipcRenderer.invoke(
        "open-file",
        item.localUrl
      );
      if (!result.success) {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("打开文件失败:", error);
      ElMessage.error(error.message || getI18nPath("openFileFail"));
    }
  }
};

//右键增强菜单
const showMenu = (event, item) => {
  if (props.chatItem.qutamsg == getI18nPath("disappearMsg")) return;
  chatStore.setChatItem({ ...item, isQuoteMessage: true });
  chatStore.setContextMenu({
    show: true,
    x: event.pageX - 50,
    y: event.pageY,
  });
};

// 添加阻止预览图片右键事件的方法
const handlePreviewContextMenu = (e) => {
  e.preventDefault();
  e.stopPropagation();
};

const handleClickOutLink = () => {
  const quotedMsgInfo = props.chatItem.quotedMsgInfo;
  const msgContent = quotedMsgInfo.msgContent;
  const parseMsgContent = JSON.parse(msgContent);
  if (parseMsgContent) {
    window.open(parseMsgContent.content, "_blank");
  }
};
const handleClickPreviewImage = async (parsedQutamsg, quoteData) => {
  const localUrl = parsedQutamsg.localUrl;
  const clientMsgID = quoteData._id;
  const result = await window.api.checkFileExists(localUrl);
  if (result.exists) {
    window.electron.ipcRenderer.send("open-media-preview", {
      clientMsgID: clientMsgID,
      url: localUrl,
      type: "image",
      nowSession: JSON.parse(JSON.stringify(props.nowSession)),
      source: PREVIEW_SOURCE.CHAT,
    });
  }
};
// 过滤 '*\n'
const filterQuoteText = (text) => {
  return text.replace(/\*\\n/g, "");
};
onMounted(() => {
  // 监听预览图片的右键事件
  const previewContainer = document.querySelector(".el-image-viewer__wrapper");
  if (previewContainer) {
    previewContainer.addEventListener("contextmenu", handlePreviewContextMenu);
  }
});

onUnmounted(() => {
  // 移除事件监听
  const previewContainer = document.querySelector(".el-image-viewer__wrapper");
  if (previewContainer) {
    previewContainer.removeEventListener(
      "contextmenu",
      handlePreviewContextMenu
    );
  }
});
</script>

<style scoped lang="less">
.quote-box {
  text-align: left;
  user-select: text;
}
.quote-box-reverse {
  text-align: right;
  .content-quote {
    display: block;
    width: fit-content;
    margin-left: auto;
  }
}
pre {
  white-space: pre-wrap;
  overflow-wrap: break-word; /* 允许长单词换行 */
  word-break: break-all;
  text-align: left;
}

.content-text-box {
  border-radius: 10px;
  box-sizing: border-box;
  padding: 7px 12px;
  background-color: #fff;
  overflow: hidden;
  display: inline-block;
  max-width: 100%;
  line-height: 1.5;
  font-size: var(--global-font-size);
  margin-right: auto;
}
.content-quote {
  // width: 100%;
  display: table-cell;
}

.qutedataObj {
  margin-top: 6px;
  padding: 8px 12px;
  background: #e7e7e7;
  border-radius: 6px;
  font-size: calc(var(--global-font-size) * 0.75);
  color: #737373;
  width: 100%;
  box-sizing: border-box;
  position: relative;
}

.qutedata {
  display: flex;
  overflow: hidden;
  align-items: center;
  line-height: 1.4;
  cursor: pointer;

  div {
    max-width: 100%;
    flex-grow: 1;

    pre {
      cursor: pointer;
      line-height: 1.4;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis; /* 在多行情况下可能不起作用 */
      white-space: pre-wrap; /* 或者根据需要改为 nowrap */
      display: -webkit-box; /* 必须设置以使 -webkit-line-clamp 生效 */
      width: 100%;
    }
  }
}

.qutaVoice {
  width: 16px;
  height: 16px;
}

.content-img {
  width: auto;
  height: auto;
  max-width: 50px;
  max-height: 50px;
  cursor: pointer;
  display: block;
  object-fit: contain;
}

.qutaQuatText {
  max-width: 400px !important;
  p {
    line-height: 1.4;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis; /* 在多行情况下可能不起作用 */
    white-space: pre-wrap; /* 或者根据需要改为 nowrap */
    display: -webkit-box; /* 必须设置以使 -webkit-line-clamp 生效 */
  }
}

.qutavideoItem {
  position: relative;
  vertical-align: bottom;
}

.videoProGress {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.playClass-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid #fff;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  .playClass {
    width: 0;
    height: 0;
    border-top: 5px solid transparent; /* 上边框透明 */
    border-bottom: 5px solid transparent; /* 下边框透明 */
    border-left: 8px solid white; /* 左边框为白色，形成三角形 */
    cursor: pointer;
    transform: translate(7px);
  }
}

.videoDownClass {
  width: 16px;
  height: 16px;
  position: absolute;
  top: 50%;
  left: 50%;
  margin-left: -8px;
  margin-top: -8px;
  cursor: pointer;

  img {
    width: 100%;
    height: 100%;
    transform: rotate(180deg);
  }
}

.disAc {
  display: flex;
  align-items: center;
  justify-content: space-between;

  p {
    width: 100%;
    display: -webkit-box; /* 使用 -webkit-box 显示模式 */
    -webkit-box-orient: vertical; /* 设置为垂直方向 */
    overflow: hidden; /* 隐藏溢出的内容 */
    text-overflow: ellipsis; /* 使用省略号表示溢出内容 */
    -webkit-line-clamp: 2; /* 限制显示的行数为2行 */

    span {
      word-wrap: break-word; /* 确保单词在达到指定宽度时换行 */
      white-space: normal; /* 确保文本在达到指定宽度时换行 */
    }
  }

  img {
    width: 35px;
    height: 46px;
    margin-left: 10px;
    flex-shrink: 0;
  }
}

.voice-time {
  font-size: var(--global-font-size);
  line-height: 20px;
}
// 引用消息的用户昵称
.quoteUserName {
  align-self: center;
  margin-right: 4px;
  // white-space: pre-wrap;
}
.quote-content-popover-box {
  max-width: 280px;
  max-height: none;
  overflow: visible;
  font-size: calc(var(--global-font-size) * 0.8125);
  line-height: 1.4;
  padding: 5px;
}
</style>

<style>
.el-image-viewer__close {
  app-region: no-drag !important;
}
/* 添加全局样式 */
.el-popper.is-light {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  background: #fff !important;
  margin-right: 10px;
  margin-left: 10px;
  border-radius: 8px;
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
  padding: 8px;
}

.el-popper.is-light .el-popper__content {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  white-space: pre-wrap !important;
  word-break: break-word !important;
}

.el-popper.is-light .quote-content-popover-box {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  cursor: text;
  white-space: pre-wrap !important;
  word-break: break-word !important;
  max-width: 280px;
  max-height: none;
  overflow: visible;
}

.el-popper.is-light pre {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  cursor: text;
  /* white-space: normal !important; */
  word-break: break-word !important;
  margin: 0;
  padding: 0;
}

.el-popper__arrow::before {
  background: #fff !important;
}

/* 添加样式来阻止预览图片的右键菜单 */
:deep(.el-image-viewer__wrapper) {
  pointer-events: auto !important;
}

:deep(.el-image-viewer__wrapper *) {
  pointer-events: auto !important;
}
/* 取消tooltip的动画 */
.quote-tooltip {
  transition: none !important;
  max-width: min(280px, calc(100vw - 24px));
  max-height: 200px;
  overflow-x: hidden;
  overflow-y: auto!important
}
.quote-tooltip * {
  overflow-wrap: anywhere;
  word-break: break-word;
}
/* 容器的隐藏时 隐藏tooltip */
.quote-tooltip[data-popper-reference-hidden="true"] {
  visibility: hidden !important;
  pointer-events: none !important;
}
</style>
