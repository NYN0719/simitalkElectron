<script setup>
import { ref, computed, getCurrentInstance, watch, nextTick } from "vue";
import {
  sendMessage,
  insertFileChatSync,
} from "@/common/utils/ipcRendererEvents";
import { insertImageChat } from "../common/utils/ipcRender/ipcRenderImg";
import { useChatStore } from "@/store/pinia";
import { uploadFile, shengWangGetToken } from "@/api";
import { formatBytes, formatString } from "@/common/utils";
import base64ToFile from "@/common/utils/base64ToFile";
import { messageIdGenerator } from "@/common/utils/encrypt";
import emojiList from "@/common/utils/emoji";
import { getUserInfo } from "@/store";
import { initAgora } from "@/common/utils/basicEngagement";
import useQuote from "@/hook/useQuote.js";
import useFile from "@/hook/useFile";
const { saveImageByBase64, screenshots } = window.api;
const { ipcRenderer } = window.electron;
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
const chatStore = useChatStore();
const { sendQuoteMessage, quoteObj } = useQuote();
// 文件hook
const {
  sendFileVisible,
  fileInput,
  fileMessage,
  progress,
  selectAndSendFile,
  cancelSendFile,
  handleFileChange,
  triggerFileInput,
  file,
  getFileType,
} = useFile();
const props = defineProps({
  groupDetail: {
    type: Object,
  },
  changFileValue: {
    type: Object,
  },
});
// 如果是文件的时候拖拽到聊天记录里有值证明是调用的
watch(
  () => props.changFileValue,
  (newValue, oldValue) => {
    if (newValue.lastModified) {
      file.value = newValue;
      sendFileVisible.value = true;
    }
    console.log(newValue);
    // 在这里处理 changFileValue 变化的逻辑
  },
  { deep: true } // 如果需要深度监听对象的变化
);

let isPinYin = false;
const handleCompositionStart = () => {
  isPinYin = true;
};
const handleCompositionEnd = () => {
  isPinYin = false;
};

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const historyEmoji = computed(() => {
  return ref(chatStore.historyEmoji).value;
});
const withdrawText = computed(() => {
  return ref(chatStore.withdrawText).value;
});
// const callListArr = computed(() => {
//   return chatStore.callListArr
// });
// watch(
//   () => callListArr.value,
//   (newValue, oldValue) => {
//     const content = editor.value.innerText;
//     const lastAtIndex = content.lastIndexOf("@");
//     // 获取数组的最后一项
//     const lastUserNick = newValue[newValue.length - 1]?.userNick;

//     // 如果存在最后一项且有 "@" 符号
//     if (lastUserNick && lastAtIndex !== -1) {
//       // 检查最后一个 "@" 后面是否已经有相同的用户昵称
//       const currentMention = content.slice(lastAtIndex + 1, content.indexOf(" ", lastAtIndex + 1)).trim();
//       if (currentMention === lastUserNick) {
//         return; // 如果已经提到过这个用户，直接返回
//       }

//       // 获取光标位置
//       const selection = window.getSelection();
//       const cursorPosition = selection.focusOffset;

//       // 在光标位置插入新内容
//       const newContent = content.slice(0, lastAtIndex + 1) + lastUserNick + " " + content.slice(cursorPosition);
//       editor.value.innerText = newContent;

//       // 设置光标位置到新内容后面
//       const newRange = document.createRange();
//       const newSelection = window.getSelection();
//       newRange.setStart(editor.value.childNodes[0], lastAtIndex + 1 + lastUserNick.length + 1); // +1 for space
//       newRange.collapse(true);
//       newSelection.removeAllRanges();
//       newSelection.addRange(newRange);
//     }
//   },
//   { deep: true } // 如果需要深度监听对象的变化
// );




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
  // 根据消息类型解码HTML内容
  const messageContent = decodeHtml(
    editor.value.innerText || editor.value.innerHTML
  ); // 默认使用 innerText
  const messages = parseMessages(messageContent);
  if (!editor.value.innerText && editor.value.innerHTML) {
    for (let i = 0; i < messages.length; i++) {
      const clientMessageId = messageIdGenerator();
      if (messages[i].type === "image") {
        // 对于图片，使用 innerHTML
        const imageContent = editor.value.innerHTML; // 获取图片的HTML内容
        const saveData = await saveImageByBase64(imageContent);
        if (saveData.success) {
          const sendData = {
            messageType: 1,
            chartType: nowSession.value.thirdType,
            targetID: nowSession.value.thirdID,
            disturbSetting: nowSession.value.disturbSetting,
            isTop: nowSession.value.isTop, // 是否置顶
            // localUrl: saveData.filePath,
            messageBody: {
              clientMessageId,
              localUrl: saveData.filePath,
            },
          };
          console.log("---sendData---", sendData);
          insertImageChat(sendData);
        }

        editor.value.innerHTML = "";
        editor.value.focus();

        // 发送socket消息
        try {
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
                smallImageHeight:
                  userUploadIOSFileObj.content.thumbnailFileHeight,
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
        } catch (error) {
          console.error("上传过程中发生错误:", error);
        }
      } else if (messages[i].type === "text") {
        // 对于文本，使用 innerText
        const textContent = editor.value.innerText; // 获取文本内容

        if (textContent.length > 10922) {
          $message.error("消息过长，请重新输入！");
          editor.value.focus();
          return false;
        }

        editor.value.innerHTML = "";
        editor.value.focus();

        if (quoteObj.value.ID) {
          console.log("1");
          // 发送引用消息
          console.log("messages[i]", messages[i]);
          sendQuoteMessage(nowSession.value, messages[i], {
            callIdList: callList.map((item) => item.userId),
            callNameList: callList.map((item) => item.userNick),
          });
          quoteObj.value = {}; // 清空引用
        } else {
          const sendData = {
            messageType: 0,
            chartType: nowSession.value.thirdType,
            msgContent: textContent, // 这里使用 textContent
            groupId: nowSession.value.thirdID,
            targetID: nowSession.value.thirdID,
            disturbSetting: nowSession.value.disturbSetting,
            isTop: nowSession.value.isTop, // 是否置顶
            messageBody: {
              clientMessageId,
              callIdList: callList.map((item) => item.userId),
              callNameList: callList.map((item) => item.userNick),
            },
          };
          sendMessage(sendData);
        }
      }
    }
  } else if (editor.value.innerText) {
    for (let i = 0; i < messages.length; i++) {
      const clientMessageId = messageIdGenerator();

      if (messages[i].type === "image") {
      } else if (messages[i].type === "text") {
        // 对于文本，使用 innerText
        const textContent = editor.value.innerText; // 获取文本内容

        if (textContent.length > 10922) {
          $message.error("消息过长，请重新输入！");
          editor.value.focus();
          return false;
        }

        editor.value.innerHTML = "";
        editor.value.focus();

        if (quoteObj.value.ID) {
          // 发送引用消息
          sendQuoteMessage(nowSession.value, messages[i], {
            callIdList: callList.map((item) => item.userId),
            callNameList: callList.map((item) => item.userNick),
          });
          quoteObj.value = {}; // 清空引用
        } else {
          const sendData = {
            messageType: 0,
            chartType: nowSession.value.thirdType,
            msgContent: textContent, // 这里使用 textContent
            groupId: nowSession.value.thirdID,
            targetID: nowSession.value.thirdID,
            disturbSetting: nowSession.value.disturbSetting,
            isTop: nowSession.value.isTop, // 是否置顶
            messageBody: {
              clientMessageId,
              callIdList: callList.map((item) => item.userId),
              callNameList: callList.map((item) => item.userNick),
            },
          };
          if (textContent) {
            sendMessage(sendData);
          }
        }
      }
    }
  }
  callList = [];
  // callListArr.value = [];
  // chatStore.setCallListArr(callListArr);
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
  if (event.key === "Enter" && !isPinYin) {
    // 阻止默认行为
    event.preventDefault();
    sendContent();
    return;
  }
};

//表情
const emojiDisabled = ref(false);
const openEmoji = () => {
  emojiDisabled.value = true;
  editor.value.focus();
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
    if (newText) {
      editor.value.innerHTML = newText;
      chatStore.setWithdrawText("");
      setFocusToEnd();
    }
  },
  { immediate: true } // 立即执行
);
watch(
  () => nowSession.value,
  (newText) => {
    if (newText.thirdType && props.groupDetail.groupType) {
      editor.value.innerHTML = "";
      editor.value.focus();
      quoteObj.value = {};
      callList = [];
      // callListArr.value = [];
      // chatStore.setCallListArr(callListArr);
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
    // img.id = data.localPath;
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
const handleDragOver = (event) => {
  // 可以在这里添加一些样式来指示可以放置文件
};
const showSuggestions = ref(false);
const filteredPeople = ref([]);
const userSearchKey = ref("");
// const callIdList = ref([]);
// const callNameList = ref([]);
let callList = [];
const handleInput = (event) => {
  // 检查当前会话是否允许提及
  if (nowSession.value.thirdType === 0) return;

  // 清空搜索关键词
  userSearchKey.value = "";

  // 获取编辑器内容
  const content = editor.value.innerText;
  const lastAtIndex = content.lastIndexOf("@");
  
  if (content.trim() === "") {
    chatStore.setCallListArr([]);
    showSuggestions.value = false; // 隐藏建议框
    return;
  }

  // 检查是否是删除操作
  if (
    event.inputType === "deleteContentBackward" ||
    event.inputType === "deleteByCut"
  ) {
    let newCallList = [];
    for (var i = 0; i < callList.length; i++) {
      const item = callList[i];
      if (content.includes(item.userNick)) {
        newCallList.push(item);
      }
    }
    callList = newCallList;
    showSuggestions.value = false; // 不显示建议框
    return;
  }

  // 只在输入“@”时显示建议框
  if (event.data === "@") {
    showSuggestions.value = true; // 直接显示建议框
  } else {
    showSuggestions.value = false; // 如果不是“@”，则隐藏建议
  }
};

// 选择建议的处理函数
const selectSuggestion = (suggestion) => {
  const content = editor.value.innerText;
  const lastAtIndex = content.lastIndexOf("@");
  
  // 确保只插入一个 @ 字符
  const newContent = content.slice(0, lastAtIndex) + "@" + suggestion + " ";
  editor.value.innerText = newContent;

  // 更新光标位置
  const range = document.createRange();
  const selection = window.getSelection();
  range.setStart(editor.value.childNodes[0], newContent.length);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);

  // 隐藏建议框
  showSuggestions.value = false;
};


// const selectPerson = (item) => {
//   const content = editor.value.innerText;
//   const lastAtIndex = content.lastIndexOf("@");
//   showSuggestions.value = false;
//   const newCallItem = {
//     userNick: item.userNick,
//     userId: item.userId, // 假设 senderID 是 userId
//   };
//   // 将新对象推送到 callListArr
//   callList.push(newCallItem)
//   // callListArr.value.push(newCallItem);
//   // chatStore.setCallListArr(callListArr);
// };
const selectPerson = (item) => {
  const content = editor.value.innerText;

  // 获取光标位置
  const selection = window.getSelection();
  const cursorPosition = selection.focusOffset;

  // 检查光标前面是否有 @ 符号
  const lastAtIndex = content.lastIndexOf("@", cursorPosition - 1);

  // 生成新的内容
  let newContent;
  if (lastAtIndex !== -1 && cursorPosition > lastAtIndex) {
    // 如果光标在最后一个 @ 后面，替换掉 @ 后面的内容
    newContent = content.slice(0, lastAtIndex) + "@" + item.userNick + " " + content.slice(cursorPosition);
  } else {
    // 如果光标在 @ 前面，直接插入
    newContent = content.slice(0, cursorPosition) + "@" + item.userNick + " " + content.slice(cursorPosition);
  }

  // 更新内容
  editor.value.innerText = newContent;

  // 关闭建议框
  showSuggestions.value = false;

  // 设置光标位置
  const newCursorPosition = lastAtIndex !== -1 ? lastAtIndex + item.userNick.length + 2 : cursorPosition + item.userNick.length + 2; // 光标位置在新内容的末尾
  editor.value.focus(); // 重新聚焦输入框

  // 使用 setSelectionRange 设置光标位置
  const range = document.createRange();
  range.selectNodeContents(editor.value); // 选择整个内容
  range.collapse(true); // 将光标移动到内容的末尾
  range.setStart(editor.value.childNodes[0], newCursorPosition); // 设置光标位置
  selection.removeAllRanges();
  selection.addRange(range);

  const newCallItem = {
    userNick: item.userNick,
    userId: item.userId, // 假设 senderID 是 userId
  };
  // 将选中的用户添加到 callList
  callList.push(newCallItem);
};





const userInfo = ref({});
const fetchUserInfo = async () => {
  userInfo.value = await getUserInfo(); // 获取用户信息
};
fetchUserInfo();
const filteredUserList = computed(() => {
  // 过滤用户列表
  const filteredList = props.groupDetail?.userList.filter((item) => {
    return (
      userInfo.value.id !== item.userId &&
      (item.userMarkName
        .toLowerCase()
        .includes(userSearchKey.value.toLowerCase()) ||
        item.userNick.toLowerCase().includes(userSearchKey.value.toLowerCase()))
    );
  });

  // 创建一个新的数组并进行排序
  const sortedList = [...filteredList].sort((a, b) => {
    const nameA = (a.userMarkName || a.userNick).toLowerCase();
    const nameB = (b.userMarkName || b.userNick).toLowerCase();

    // 自定义排序逻辑
    const orderA = getOrder(nameA);
    const orderB = getOrder(nameB);

    // 如果两个字符串的顺序相同，则按字母顺序排序
    if (orderA === orderB) {
      return nameA.localeCompare(nameB);
    }

    return orderA - orderB;
  });
  // 检查 userInfo.value.id 是否在 deputyMasterIdList 中
  if (
    props.groupDetail.groupUserId == userInfo.value.id ||
    props.groupDetail.deputyMasterIdList.length > 0
  ) {
    const containsId = props.groupDetail.deputyMasterIdList.some(
      (id) => id === userInfo.value.id
    );
    if (containsId || props.groupDetail.groupUserId == userInfo.value.id) {
      // 如果包含，推入所有用户数据到数组的第一项
      sortedList.unshift({
        userHeadUrl:
          "https://objectstorage.ap-singapore-1.oraclecloud.com/n/cnv0rhttwcqq/b/bucket-im/o/im-system%2Fim_userdefault.png",
        userMarkName: "所有人",
        userNick: "所有人",
        userId: `isCallAll${nowSession.value.thirdID}`,
      });
    }
  }
  // 返回排序后的列表
  return sortedList;
});

// 获取字符的排序顺序
function getOrder(name) {
  if (/^[\u4e00-\u9fa5]+/.test(name)) {
    return 1; // 文字（汉字）
  } else if (/^[a-zA-Z]/.test(name)) {
    return 2; // 字母（A-Z）
  } else if (/^[0-9]/.test(name)) {
    return 3; // 数字（0-9）
  } else {
    return 4; // 其他字符
  }
}
</script>
<template>
  <div class="editor">
    <!-- 判断是否有群详情id -->
    <div v-if="groupDetail?.groupType">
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
        @compositionstart="handleCompositionStart"
        @compositionend="handleCompositionEnd"
        @dragover.prevent="handleDragOver"
        class="editormain"
        :style="{ height: quoteObj.ID ? '64px' : '110px' }"
        @input="handleInput"
      ></div>
      <div class="quoteClass" v-if="quoteObj.ID">
        <div class="quoteClassName"></div>
        <div class="quoteClassMsg">
          <div class="quoteClassMsg-text" v-if="quoteObj.msgType == 0">
            <span style="white-space: nowrap">{{ quoteObj.nickName }}</span
            >:<span class="qutaMsgContent">{{ quoteObj.msgContent }}</span>
          </div>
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
      <div class="submit">
        <el-button type="primary" class="submit-button" @click="sendContent"
          >发送</el-button
        >
      </div>
    </div>
    <div class="editGround" v-else>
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
      <div>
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
          v-for="(item, index) in historyEmoji"
          :key="index"
          @click="addEmoji(item)"
        >
          {{ item }}
        </li>
      </ul>
      <p class="emoji-box-title">全部表情</p>
      <ul class="emoji-list">
        <li
          class="emoji-list-main"
          v-for="(item, index) in emojiList"
          :key="index"
          @click="addEmoji(item)"
        >
          {{ item }}
        </li>
      </ul>
    </div>
    <div class="emoji-shadow" v-if="emojiDisabled" @click="closeEmoji"></div>
    <!-- <ul v-if="showSuggestions" class="suggestions-list">
      <li
        v-for="person in filteredPeople"
        :key="person.id"
        @click="selectPerson(person)"
      >
        {{ person.name }}
      </li>
    </ul> -->
    <!-- @人的样式 -->
    <el-dialog
      v-model="showSuggestions"
      style="width: 400px; border-radius: 10px"
      class="send-file-dialog"
    >
      <div class="searchUserkey">
        <el-input
          v-model="userSearchKey"
          class="sidebar-top-search"
          placeholder="搜索"
        >
          <template #prefix>
            <el-icon class="el-input__icon"><search /></el-icon>
          </template>
        </el-input>
      </div>
      <div class="userListArr">
        <div
          v-for="(item, index) in filteredUserList"
          :key="index"
          class="userListClass"
          @click="selectPerson(item)"
        >
          <div class="headerImg"><img :src="item.userHeadUrl" alt="" /></div>
          <div class="userName">{{ item.userMarkName || item.userNick }}</div>
        </div>
      </div>
    </el-dialog>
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
    position: relative; /* 使下拉列表相对于编辑器定位 */
    .dynamic-img {
      max-width: 70% !important; /* 确保图片宽度不超过容器宽度 */
      max-height: 70% !important; /* 确保图片高度不超过容器高度 */
      height: auto !important;
    }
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
    max-width: 100%;
    .quoteClassMsg-text {
      display: -webkit-box; /* 使用 WebKit 盒子模型 */
      -webkit-box-orient: vertical; /* 设置盒子方向为垂直 */
      -webkit-line-clamp: 2; /* 限制文本显示为2行 */
      overflow: hidden; /* 隐藏超出内容 */
      text-overflow: ellipsis; /* 超出部分显示省略号 */
      white-space: normal; /* 允许换行 */
      line-height: 1.5; /* 设置行高 */
      flex: 1; /* 消息内容占据剩余空间 */
      overflow-wrap: break-word; /* 允许长单词换行 */
      word-wrap: break-word; /* 兼容性处理 */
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
.submit {
  height: 50px;
  position: absolute;
  right: 20px;
  bottom: 10px;
  border-radius: 10px;
}
.suggestions-list {
  border: 1px solid #ccc;
  list-style: none;
  padding: 0;
  margin: 0;
  position: absolute; /* 使下拉列表绝对定位 */
  background: white; /* 背景颜色 */
  z-index: 1000; /* 确保下拉列表在其他元素之上 */
}
.suggestions-list li {
  padding: 8px;
  cursor: pointer;
}
.suggestions-list li:hover {
  background-color: #f0f0f0;
}
.userListArr {
  max-height: 300px;
  overflow-y: scroll;
}
.searchUserkey {
  margin: 10px 0 20px;
}
.userListClass {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  cursor: pointer; /* 鼠标指针 */
  .headerImg {
    width: 30px;
    height: 30px;
    margin-right: 10px;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
      border-radius: 12px;
    }
  }
  .userName {
    white-space: nowrap; /* 不换行 */
    overflow: hidden; /* 隐藏超出部分 */
    text-overflow: ellipsis; /* 显示省略号 */
  }
}
</style>
