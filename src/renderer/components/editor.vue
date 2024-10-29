<script setup>
import {
  ref,
  computed,
  getCurrentInstance,
  watch,
  nextTick,
  defineProps,
} from "vue";
import {
  sendMessage,
  insertImageChat,
  insertFileChat,
  updateChartItem,
} from "@/common/utils/ipcRendererEvents";
import { useChatStore } from "@/store/pinia";
import { uploadFile, shengWangGetToken } from "@/api";
import { formatBytes, formatString } from "@/common/utils";
import base64ToFile from "@/common/utils/base64ToFile";
import { messageIdGenerator } from "@/common/utils/encrypt";
import emojiList from "@/common/utils/emoji";
import { getUserInfo } from "@/store";
import { initAgora } from "@/common/utils/basicEngagement";
import useQuote from "@/hook/useQuote.js";
const { saveImageByBase64, screenshots } = window.api;
const { ipcRenderer } = window.electron;
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
const chatStore = useChatStore();
const { sendQuoteMessage, quoteObj } = useQuote();
const props = defineProps({
  groupDetail: {
    type: Object,
  },
});
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const historyEmoji = computed(() => {
  return ref(chatStore.historyEmoji).value;
});
const withdrawText = computed(() => {
  return ref(chatStore.withdrawText).value;
});
const editor = ref(null);
const handlePaste = (event) => {
  event.preventDefault();
  const items = (event.clipboardData || window.clipboardData).items;
  for (let item of items) {
    if (item.type.indexOf("image") !== -1) {
      const file = item.getAsFile();
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.createElement("img");
        img.src = event.target.result;
        img.setAttribute(
          "style",
          "max-width: 70%; max-height: 100%; height: auto;"
        );
        insertNodeAtCaret(img);
      };
      reader.readAsDataURL(file);
    } else if (item.kind === "string") {
      if (item.type === "text/plain") {
        item.getAsString((text) => {
          insertTextAtCaret(text);
        });
      }
    }
  }
};

const insertNodeAtCaret = (node) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    range.insertNode(node);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
};

const insertTextAtCaret = (text) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(text);
    range.insertNode(textNode);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
};
const sendContent = async () => {
  const messageContent = decodeHtml(editor.value.innerHTML); // 获取HTML内容
  const messages = parseMessages(messageContent);
  for (let i = 0; i < messages.length; i++) {
    if (messages[i].type === "image") {
      const clientMessageId = messageIdGenerator();
      //将图片存本地并入库
      const saveData = await saveImageByBase64(messages[i].content);
      if (saveData.success) {
        const sendData = {
          messageType: 1,
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          disturbSetting:nowSession.value.disturbSetting,
          messageBody: {
            clientMessageId,
            imageUrl: saveData.filePath,
          },
        };
        insertImageChat(sendData);
      }
      editor.value.innerHTML = "";
      editor.value.focus();
      //发送socket消息
      const imgfile = base64ToFile(messages[i].content, "chatImage.png");
      let userUploadIOSFileObj = await uploadFile(imgfile);
      if (userUploadIOSFileObj.resultCode === "200") {
        const sendData = {
          messageType: 1,
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          localUrl: saveData.filePath,
          messageBody: {
            clientMessageId,
            smallImageUrl: userUploadIOSFileObj.content.fileThumbnailUrl,
            smallImageWide: userUploadIOSFileObj.content.thumbnailFileWidth,
            smallImageHeight: userUploadIOSFileObj.content.thumbnailFileHeight,
            imageUrl: userUploadIOSFileObj.content.fileUrl,
            imageWide: userUploadIOSFileObj.content.fileWidth,
            imageHeight: userUploadIOSFileObj.content.fileHeight,
            imageSuffix: userUploadIOSFileObj.content.fileSuffix,
          },
        };
        sendMessage(sendData);

      } else {
        console.log("图片上传失败");
      }
    } else if (messages[i].type === "text") {
      const clientMessageId = messageIdGenerator();
      if (messages[i].content.length > 10922) {
        $message.error("消息过长，请重新输入！");
        editor.value.focus();
        return false;
      }
      editor.value.innerHTML = "";
      editor.value.focus();
      if (quoteObj.value.ID) {
        //发送引用消息
        sendQuoteMessage(nowSession.value, messages[i]);
      } else {
        const sendData = {
          messageType: 0,
          chartType: nowSession.value.thirdType,
          msgContent: messages[i].content,
          groupId: nowSession.value.thirdID,
          targetID: nowSession.value.thirdID,
          disturbSetting:nowSession.value.disturbSetting,
          messageBody: {
            clientMessageId,
          },
        };
        sendMessage(sendData);
      }
    }
  }
  quoteObj.value = {}; // 清空引用
};
const parseMessages = (messageContent) => {
  const regex = /(<img[^>]+>)/g; // 匹配所有&lt;img&gt;标签
  const messages = messageContent.split(regex).filter((item) => item.trim()); // 分割字符串并去除空白项
  return messages.map((item) => {
    if (item.startsWith("<img")) {
      const srcRegex = /src="([^"]*)"/;
      const match = item.match(srcRegex);
      return { type: "image", content: match?.[1] || "" };
    } else {
      return { type: "text", content: item };
    }
  });
};

//避免转义字符
function decodeHtml(html) {
  var txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}
// 处理回车键事件
const handleKeyDown = (event) => {
  if (event.key === "Enter" && event.shiftKey) {
    // 阻止默认行为，防止新的段落创建
    event.preventDefault();
    // 获取当前选区
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    // 创建一个新的 <br> 元素
    const br = document.createElement("br");
    // 在光标位置插入 <br>
    range.insertNode(br);
    // 将光标移动到新插入的 <br> 后面
    range.collapse(false);
    // 更新选区
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  if (event.key === "Enter") {
    // 阻止默认行为
    event.preventDefault();
    sendContent();
    return;
  }
};

const sendFileVisible = ref(false);
const loading = ref(false);
const file = ref(null);
const fileInput = ref(null);
const fileMessage = ref("");
const progress = ref(-1);
const selectAndSendFile = async () => {
  loading.value = true;
  if (fileMessage.value) {
    const sendData = {
      messageType: 0,
      chartType: nowSession.value.thirdType,
      msgContent: fileMessage.value,
      targetID: nowSession.value.thirdID,
    };
    sendMessage(sendData);
  }

  //上传文件并发送socket消息
  let userUploadFileObj = await uploadFile(file.value, updateProgress);

  if (userUploadFileObj.resultCode === "200") {
    //文件消息入库
    const clientMessageId = messageIdGenerator();
    const fileDataLocal = {
      messageType: 5,
      chartType: nowSession.value.thirdType,
      targetID: nowSession.value.thirdID,
      messageBody: {
        clientMessageId,
        localUrl: file.value.path,
        fileName: file.value.name,
        fileUrl: file.value.path,
        fileType: getFileType(file.value.name),
        fileSuffix: getFileSuffix(file.value.name),
        fileSize: file.value.size,
        fileUrlCdn: userUploadFileObj.content.fileUrl,
      },
    };
    insertFileChat(fileDataLocal);
    loading.value = false;
    sendFileVisible.value = false;
    const fileData = {
      messageType: 5,
      chartType: nowSession.value.thirdType,
      targetID: nowSession.value.thirdID,
      messageBody: {
        clientMessageId,
        fileName: file.value.name,
        fileUrl: file.value.path,
        fileUrlCdn: userUploadFileObj.content.fileUrl,
        fileType: getFileType(file.value.name),
        fileSuffix: getFileSuffix(file.value.name),
        fileSize: file.value.size,
      },
    };
    sendMessage(fileData);
    // fileData.fileUrlCdn = userUploadFileObj.content.fileUrl
  }
  loading.value = false;
  fileMessage.value = "";
  file.value = null;
};
const cancelSendFile = () => {
  sendFileVisible.value = false;
  setTimeout(() => {
    fileMessage.value = "";
    file.value = null;
    loading.value = false
  }, 300);
};
const handleFileChange = (event) => {
  file.value = event.target.files[0];
  if (file.value.size > 100 * 1024 * 1024) {
    $message.error("文件大小超过100M，请重新选择！");
  } else {
    //展开发送文件框
    sendFileVisible.value = true;
  }
};
const triggerFileInput = () => {
  fileInput.value.click();
};

const updateProgress = (value) => {
  console.log("进度：", value);
  progress.value = value;
  //实时修改上传进度，100时修改消息状态
};
const getFileSuffix = (filename) => {
  const parts = filename.split(".");
  return parts[parts.length - 1];
};
const getFileType = (filename) => {
  const suffix = getFileSuffix(filename);
  if (
    suffix === "jpg" ||
    suffix === "png" ||
    suffix === "jpeg" ||
    suffix === "gif"
  ) {
    return 0;
  } else if (
    suffix === "mp4" ||
    suffix === "avi" ||
    suffix === "mov" ||
    suffix === "wmv" ||
    suffix === "flv" ||
    suffix === "mkv" ||
    suffix === "rmvb" ||
    suffix === "rm" ||
    suffix === "3gp" ||
    suffix === "webm" ||
    suffix === "m4v" ||
    suffix === "mpg"
  ) {
    return 1;
  } else if (
    suffix === "mp3" ||
    suffix === "wav" ||
    suffix === "wma" ||
    suffix === "aac" ||
    suffix === "flac" ||
    suffix === "ogg" ||
    suffix === "m4a" ||
    suffix === "aiff" ||
    suffix === "wma" ||
    suffix === "amr" ||
    suffix === "mid" ||
    suffix === "ape"
  ) {
    return 1;
  } else if (suffix === "doc" || suffix === "docx") {
    return 2;
  } else if (suffix === "xls" || suffix === "xlsx") {
    return 3;
  } else if (suffix === "pdf") {
    return 4;
  } else if (
    suffix === "zip" ||
    suffix === "rar" ||
    suffix === "7z" ||
    suffix === "tar" ||
    suffix === "gz" ||
    suffix === "iso" ||
    suffix === "cab" ||
    suffix === "dmg" ||
    suffix === "lzh" ||
    suffix === "arj" ||
    suffix === "z" ||
    suffix === "ace" ||
    suffix === "lz"
  ) {
    return 6;
  } else {
    return 5;
  }
};

//表情
const emojiDisabled = ref(false);
const openEmoji = () => {
  emojiDisabled.value = true;
};
const closeEmoji = () => {
  emojiDisabled.value = false;
};
const addEmoji = (item) => {
  const el = editor.value;
  if (el && window.getSelection) {
    const sel = window.getSelection();
    if (sel.getRangeAt && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const textNode = document.createTextNode(item);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
  editor.value.focus();
  chatStore.setHistoryEmoji(item);
  closeEmoji();
};
watch(
  () => withdrawText.value,
  (newText) => {
    editor.value.innerHTML = newText;
    setFocusToEnd();
  }
);
watch(
  () => nowSession.value,
  (newText) => {
    if (newText.thirdType && props.groupDetail.groupType) {
      editor.value.innerHTML = "";
      editor.value.focus();
      quoteObj.value = {};
    }
  }
);

const setFocusToEnd = () => {
  nextTick(() => {
    const el = editor.value;
    if (el && el.innerHTML) {
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      el.focus();
    }
  });
};

ipcRenderer.on("screenshots-result", (event, data) => {
  if (editor.value) {
    const img = document.createElement("img");
    img.src = data.dataUrl;
    img.style.maxWidth = "70%";
    img.style.maxHeight = "70%";
    img.style.height = "auto";
    editor.value.appendChild(img);
  }
});

const voiceCall = async (type) => {
  const userInfo = await getUserInfo();
  const channel = `simi${userInfo.id}-${nowSession.value.thirdID}`;
  //获取音视频通话token
  const reData = {
    uid: userInfo.id,
    channelName: channel,
    role: 1,
  };
  const shengWangGetTokenObj = await shengWangGetToken(reData);
  console.log("shengWangGetTokenObj==>", shengWangGetTokenObj);
  if (shengWangGetTokenObj.code === "200") {
    const data = {
      token: shengWangGetTokenObj.token,
      channel: channel,
      uid: userInfo.id,
    };
    initAgora(data);
  } else {
    $message.error("获取音视频通话token失败！");
  }
};
// 删除引用
const delQute = async () => {
  quoteObj.value = {};
  chatStore.setQuoteContent({});
};
const parsedData = computed(() => {
  try {
    if (quoteObj.value?.msgType == 25) {
      return JSON.parse(quoteObj.value?.msgContent);
    }
  } catch (e) {
    return quoteObj.value;
  }
});
</script>
<template>
  <div class="editor">
    <!-- 判断是否有群详情id -->
    <div v-if="groupDetail.groupType">
      <div class="tool">
        <div class="tool-left">
          <img src="../assets/images/svg/emoji.svg" alt="" @click="openEmoji" />
          <img
            src="../assets/images/svg/folder.svg"
            alt=""
            @click="triggerFileInput"
          />
          <img
            src="../assets/images/svg/jq.svg"
            alt="截图(ctrl+shift+a)"
            @click="screenshots"
          />
        </div>
        <!-- <div class="tool-right">
          <img
            src="../assets/images/svg/call.svg"
            alt="语音通话"
            @click="voiceCall('voice')"
          />
          <img
            src="../assets/images/svg/videocall.svg"
            alt="视频通话"
            @click="voiceCall('video')"
          />
        </div> -->
      </div>
      <div
        ref="editor"
        contenteditable="true"
        @paste="handlePaste"
        @keydown.enter.prevent="handleKeyDown"
        class="editormain"
        :style="{ height: quoteObj.msgContent ? '64px' : '110px' }"
      ></div>
      <div class="quoteClass" v-if="quoteObj.msgContent">
        <div class="quoteClassName"></div>
        <div class="quoteClassMsg">
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 0"
            >{{ quoteObj.nickName }}:{{ quoteObj.msgContent }}</span
          >
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 11"
            >{{ quoteObj.nickName }}:[群公告] <br />{{
              quoteObj.groupNotice
            }}</span
          >
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 6"
            >{{ quoteObj.nickName }}:[个人名片]</span
          >
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 25"
            >{{ quoteObj.nickName }}:{{
              parsedData.text || quoteObj.msgContent
            }}</span
          >
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 5"
            >{{ quoteObj.nickName }}：【文件】
          </span>
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 1">
            {{ quoteObj.nickName }}：【图片】
          </span>
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 2"
            >{{ quoteObj.nickName }}:【语音】</span
          >
          <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 13"
            >{{ quoteObj.nickName }}:【视频】</span
          >
        </div>
        <span class="quoteClassMsg-icon" @click="delQute">
          <el-icon size="18"><CircleClose /></el-icon>
        </span>
      </div>
      <!-- <div class="submit">
        <el-button
          type="primary"
          plain
          class="submit-button"
          @click="sendContent"
          >发送</el-button
        >
      </div> -->
    </div>

    <div class="editGround" v-if="!groupDetail.groupType">
      <el-icon><Warning /></el-icon>无法在已解散/退出的群聊中发送消息
    </div>
    <input
      type="file"
      class="file-input"
      ref="fileInput"
      @change="handleFileChange"
    />
    <el-dialog
      v-model="sendFileVisible"
      title="发送给:"
      :show-close="false"
      style="width: 400px; border-radius: 10px"
      :close-on-click-modal="false"
      class="send-file-dialog"
    >
      <div v-loading="loading">
        <div class="user-info">
          <img :src="nowSession.sessionPic" alt="" class="user-avatar" />
          <p class="user-nick">{{ nowSession.sessionName }}</p>
        </div>
        <ul class="file-list">
          <li>
            <img
              v-if="file && file.name && getFileType(file.name) === 0"
              src="../assets/images/filetype/filetype_0.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 1"
              src="../assets/images/filetype/filetype_1.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 2"
              src="../assets/images/filetype/filetype_2.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 3"
              src="../assets/images/filetype/filetype_3.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 4"
              src="../assets/images/filetype/filetype_4.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 5"
              src="../assets/images/filetype/filetype_5.png"
              alt=""
              class="file-icon"
            />
            <img
              v-if="file && file.name && getFileType(file.name) === 6"
              src="../assets/images/filetype/filetype_6.png"
              alt=""
              class="file-icon"
            />
            <p>
              <span class="file-name">{{
                file && file.name ? formatString(file.name, 28) : "文件1"
              }}</span>
              <span class="file-size">{{
                file && file.size ? formatBytes(file.size) : "1mb"
              }}</span>
            </p>
          </li>
        </ul>
        <input
          type="text"
          placeholder="给朋友留言"
          class="file-send-message"
          v-model="fileMessage"
        />
        <div class="btn-group">
          <el-button type="primary" class="btn-send" @click="selectAndSendFile"
            >发送</el-button
          >
          <el-button class="btn-cancel" @click="cancelSendFile">取消</el-button>
        </div>
      </div>
    </el-dialog>
    <div class="emoji-box" v-if="emojiDisabled">
      <p class="emoji-box-title">最近使用</p>
      <ul class="emoji-list history-list">
        <li v-if="historyEmoji.length === 0"></li>
        <li
          class="emoji-list-main"
          v-for="item in historyEmoji"
          @click="addEmoji(item)"
        >
          {{ item }}
        </li>
      </ul>
      <p class="emoji-box-title">全部表情</p>
      <ul class="emoji-list">
        <li
          class="emoji-list-main"
          v-for="item in emojiList"
          @click="addEmoji(item)"
        >
          {{ item }}
        </li>
      </ul>
    </div>
    <div class="emoji-shadow" v-if="emojiDisabled" @click="closeEmoji"></div>
  </div>
</template>
<style scoped lang="less">
.editor {
  width: 100%;
  height: 174px;
  background: #f3f3f3;
  box-shadow: 0px -1px 0px 0px #e0e0e0;
  display: flex;
  flex-direction: column;
  // align-items: center;
  justify-content: flex-start;
  position: relative;
  .tool {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 40px;
    padding: 10px;
    box-sizing: border-box;
    .tool-left {
      display: flex;
      align-items: center;
      justify-content: flex-start;
    }
    .tool-right {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      img {
        margin-left: 0;
        margin-right: 15px;
      }
    }
    div {
      img {
        width: 21px;
        height: 21px;
        margin-left: 15px;
        cursor: pointer;
      }
    }
  }

  .editormain {
    width: 100%;
    height: calc(174px - 100px);
    border: none;
    outline: none;
    background: none;
    box-sizing: border-box;
    padding: 0 15px;
    font-size: 15px;
    color: #1a1a1a;
    line-height: 24px;
    overflow-y: scroll;
    white-space: pre-wrap; /* 保留换行符并自动换行 */
    word-wrap: break-word; /* 长单词换行 */
    .dynamic-img {
      max-width: 70% !important; /* 确保图片宽度不超过容器宽度 */
      max-height: 70% !important; /* 确保图片高度不超过容器高度 */
      height: auto !important;
    }
  }
  .submit {
    width: 100%;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    box-sizing: border-box;
    padding: 0 30px;
  }
  .file-input {
    display: none;
  }
  .send-file-dialog {
    box-sizing: border-box;
    padding: 0 20px;
    .user-info {
      width: 100%;
      border-bottom: 1px solid #ebebeb;
      padding-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      .user-avatar {
        width: 39px;
        height: 39px;
        border-radius: 12px;
      }
      .user-nick {
        font-size: 15px;
        color: #191919;
        margin-left: 10px;
      }
    }
    .file-list {
      width: 100%;
      height: 280px;
      box-sizing: border-box;
      padding: 10px 10px 0;
      li {
        display: flex;
        align-items: center;
        width: 100%;
        margin-bottom: 10px;
        .file-icon {
          width: 35px;
          height: 46px;
        }
        p {
          display: flex;
          flex-direction: column;
          margin-left: 10px;
          width: calc(100% - 45px);
          .file-name {
            width: 100%;
            font-weight: 500;
            font-size: 15px;
            color: #191919;
            margin-bottom: 7px;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .file-size {
            font-weight: 500;
            font-size: 15px;
            color: #b2b2b2;
          }
        }
      }
    }
    .file-send-message {
      width: 100%;
      height: 40px;
      line-height: 40px;
      border: none;
      border-bottom: 1px solid #ebebeb;
      box-sizing: border-box;
      padding: 8px 10px;
      background: transparent;
      font-size: 15px;
      color: #191919;
    }
    .btn-group {
      display: flex;
      flex-direction: row-reverse;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 30px 0 20px;
      button {
        width: 116px;
        height: 35px;
        font-size: 15px;
        cursor: pointer;
        text-align: center;
        line-height: 30px;
        margin: 0 10px;
        outline: none;
        border: none;
      }
      .btn-send {
        color: #fff;
        background: #3d8af5;
      }
      .btn-cancel {
        color: #737373;
        background: #f2f2f2;
      }
    }
  }
  .emoji-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    width: 484px;
    height: 380px;
    background-color: #fff;
    position: absolute;
    top: -385px;
    left: 10px;
    z-index: 1000;
    box-sizing: border-box;
    padding: 20px;
    border-radius: 10px;
    box-shadow: 0 0 3px 0px rgba(0, 0, 0, 0.3);
    .emoji-box-title {
      width: 100%;
      font-size: 14px;
      color: #b2b2b2;
      line-height: 24px;
    }
    .history-list {
      flex-direction: row-reverse;
      justify-content: flex-end;
    }
    .emoji-list {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      width: 100%;
      max-height: 255px;
      overflow-y: scroll;
      overflow-x: hidden;
      li {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 37px;
        height: 37px;
        border-radius: 5px;
        font-size: 20px;
      }
      .emoji-list-main:hover {
        background-color: rgba(0, 0, 0, 0.1);
      }
    }
  }
  .emoji-box::before {
    content: "";
    width: 40px;
    height: 20px;
    background-color: #fff;
    position: absolute;
    bottom: 0;
    left: 10px;
    z-index: 2;
  }
  .emoji-box::after {
    content: "";
    display: block;
    width: 0;
    height: 0;
    border: 10px solid transparent;
    border-bottom-color: #fff;
    background-color: #fff;
    position: absolute;
    bottom: -5px;
    left: 15px;
    z-index: 1;
    transform: rotate(45deg);
    box-shadow: 0 0 3px 0px rgba(0, 0, 0, 0.3);
  }
  .emoji-shadow {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 999;
    background-color: rgba(0, 0, 0, 0);
  }
}
.quoteClass {
  padding: 12px;
  // width: 60%;
  margin-left: 15px;
  font-size: 12px;
  line-height: 1.5;
  color: #737373;
  background: #e8e7e7;
  border-radius: 10px;
  max-width: 320px;
  display: inline-block;
  position: relative;
  .quoteClassMsg {
    display: flex;
    align-items: center;
    justify-content: space-between;
    span {
      line-height: 1.5;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-overflow: ellipsis; /* 在多行情况下可能不起作用 */
      white-space: pre-wrap; /* 或者根据需要改为 nowrap */
      display: -webkit-box; /* 必须设置以使 -webkit-line-clamp 生效 */
    }
  }
  .quoteClassMsg-icon {
    position: absolute;
    right: -24px;
    top: 50%;
    transform: translateY(-50%);
  }
  .quteImg {
    width: 40px;
    height: 40px;
  }
}
.editGround {
  display: flex;
  height: 174px;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #737373;
}
</style>
