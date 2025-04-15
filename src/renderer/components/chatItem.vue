<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import useNowSession from "@/hook/useNowSeesion";
import AvatarImage from "@/components/AvatarImage.vue";
import { useChatStore } from "@/store/pinia";
import { chatFormatTimestamp, formatBytes, formatString } from "@/common/utils";
import { useAsyncData, uploadFile } from "@/api";
import { getUserInfo, getState, setState } from "@/store";
import LoadingComponent from "./LoadingComponent.vue";
import WarnComponent from "./WarnComponent.vue";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
const { ipcRenderer } = window.electron;
const { downloadChatFile, getImageBase64 } = window.api;
import { ElMessage, ElMessageBox } from "element-plus";
const { nowSession } = useNowSession();
const props = defineProps(["chatItem", "lastItemTime"]);
const chatStore = useChatStore();
// const percentage = ref(0);
import { useOnline } from "@vueuse/core";
import { createMessage } from '@/common/plugins/globalMessage'

const online = useOnline();
const colors = [
  { color: "#f56c6c", percentage: 25 },
  { color: "#f56c6c", percentage: 50 },
  { color: "#f56c6c", percentage: 75 },
  { color: "#f56c6c", percentage: 100 },
];
const isShowTime = ref(false);
const timeout = 2 * 60 * 1000;
const foldedLength = ref(28);
if (props.lastItemTime === false) {
  isShowTime.value = true;
} else {
  if (props.chatItem.msgTime - props.lastItemTime.msgTime > timeout) {
    isShowTime.value = true;
  }
}
const str = ref("");
if (
  props.chatItem.msgType === 0 &&
  props.chatItem.msgBelong === 1 &&
  props.chatItem.msgContent.length > 300
) {
  str.value =
    props.chatItem.msgContent.substring(0, foldedLength.value) +
    `<span style=" color: #3D8AF5;
            cursor: pointer;">...更多</span>`;
}
const moreText = ref("...更多");
// const showMore = () => {
//   if (moreText.value == "...更多") {
//     moreText.value = "收起";
//     foldedLength.value = props.chatItem.msgContent.length;
//   } else if (moreText.value == "收起") {
//     moreText.value = "...更多";
//     foldedLength.value = 28;
//   }
// };
const formattedMessage = computed(() => {
  if (props.chatItem.msgType !== 0 || !props.chatItem.msgContent) {
    return props.chatItem.msgContent;
  }

  // 链接正则表达式，匹配http/https开头的链接
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]+)*)?/g;

  // 替换文本中的链接为可点击的HTML
  const formattedText = props.chatItem.msgContent.replace(urlRegex, (url) => {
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

  return formattedText;
});
const truncatedMessage = computed(() => {
  if (!props.chatItem.msgContent || props.chatItem.msgContent.length <= 300) {
    return formattedMessage.value;
  }

  // 如果已展开，返回完整内容
  if (foldedLength.value >= props.chatItem.msgContent.length) {
    return formattedMessage.value;
  }

  // 创建临时DOM元素解析HTML
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = formattedMessage.value;

  // 获取纯文本内容
  const textContent = tempDiv.textContent || tempDiv.innerText;

  // 如果纯文本内容小于等于截断长度，直接返回原始HTML
  if (textContent.length <= foldedLength.value) {
    return formattedMessage.value;
  }

  // 智能截断HTML内容
  let result = "";
  let currentLength = 0;
  let insideTag = false;
  let currentTag = "";

  for (let i = 0; i < formattedMessage.value.length; i++) {
    const char = formattedMessage.value[i];

    if (char === "<") {
      insideTag = true;
      currentTag += char;
    } else if (char === ">") {
      insideTag = false;
      currentTag += char;
      result += currentTag;
      currentTag = "";
    } else if (insideTag) {
      currentTag += char;
    } else {
      result += char;
      currentLength++;

      if (currentLength >= foldedLength.value) {
        break;
      }
    }
  }

  // 确保所有打开的标签都被关闭
  const openTags = [];
  const regex = /<(\w+)[^>]*>/g;
  const closingRegex = /<\/(\w+)>/g;

  let match;
  while ((match = regex.exec(result)) !== null) {
    openTags.push(match[1]);
  }

  while ((match = closingRegex.exec(result)) !== null) {
    const index = openTags.lastIndexOf(match[1]);
    if (index !== -1) {
      openTags.splice(index, 1);
    }
  }

  // 添加缺失的关闭标签
  for (let i = openTags.length - 1; i >= 0; i--) {
    result += `</${openTags[i]}>`;
  }

  return result;
});

// 修改showMore函数
const showMore = () => {
  if (moreText.value === "...更多" || moreText.value === "更多") {
    moreText.value = "收起";
    // 使用完整消息内容
    foldedLength.value = props.chatItem.msgContent.length;

    // 添加延时，等待DOM更新后再滚动
    nextTick(() => {
      // 获取当前消息元素
      const messageElement = document.querySelector(
        `[data-msg-id="${props.chatItem.clientMsgID}"]`
      );
      if (messageElement) {
        // 滚动到元素位置，保持在可视区域内
        messageElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  } else {
    moreText.value = "...更多";
    // 恢复截断长度
    foldedLength.value = 28;
    nextTick(() => {
      // 获取当前消息元素
      const messageElement = document.querySelector(
        `[data-msg-id="${props.chatItem.clientMsgID}"]`
      );
      if (messageElement) {
        // 滚动到元素位置，保持在可视区域内
        messageElement.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }
};
//右键增强菜单
const showMenu = (event, item) => {
  chatStore.setChatItem(item);
  chatStore.setContextMenu({
    show: true,
    x: event.pageX - 50,
    y: event.pageY,
  });
};
const isDownloading = ref(false); // 判断文件下载状态
const downloadFileFun = async () => {
  if (!online.value) {
    return ElMessage({
      type: "error",
      message: "请连接网络后重试",
    });
  }
  if (!props.chatItem.fileURL) {
    return ElMessage({
      type: "error",
      message: "下载失败",
    });
  }
  if (isDownloading.value) {
    return; // 如果正在下载，直接返回
  }

  if (Number(props.chatItem.fileState) === 0) {
    isDownloading.value = true; // 开始下载，设置状态

    const item = {
      fileName: props.chatItem.fileName,
      fileURL: props.chatItem.fileURL,
    };

    try {
      // window.api.startDownFile({
      //   ...props.chatItem,
      //   ...nowSession.value,
      //   fileName: item.fileName,
      //   fileUrl: item.fileURL,
      // });
    } catch (error) {
      console.log("error", error);
      ElMessage({
        type: "error",
        message: "下载过程中发生错误",
      });
    } finally {
      isDownloading.value = false; // 下载完成，重置状态
    }
  } else if (Number(props.chatItem.fileState) === 1) {
    // 打开文件
    // if (props.chatItem.msgBelong === 0 && props.chatItem.msgState == 2) {
    const data = await window.api.checkFileExists(
      props.chatItem.localUrl || props.chatItem.fileURL
    );
    if (data.exists) {
      ipcRenderer.send(
        "open-file",
        props.chatItem.localUrl || props.chatItem.fileURL
      );
    } else {
      ElMessage({
        type: "error",
        message: "文件不存在,请重新下载",
      });
      props.chatItem.fileState = 0;
      props.chatItem.isUpload = false;
      props.chatItem.percentage = 0;
    }
    // } else if (props.chatItem.msgBelong === 1) {
    //   ipcRenderer.send("open-file", props.chatItem.localUrl);
    // }
  }
};

const reEdit = (withdrawText) => {
  chatStore.setWithdrawText(withdrawText);
};
const isLongPress = ref(false);
const longPressTimeout = ref(null);

const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  const friendListObj = (await getState("fiendList")) || [];
  const friend =
    friendListObj
      .flatMap((friend) => friend.data)
      .find((item) => item.userId === id) || null;
  const reData = {
    userId: id,
  };
  let userUserInfoObj = await useAsyncData("userUserInfo", reData);
  if (userUserInfoObj.resultCode === "200") {
    if (friend) {
      userUserInfoObj.content.data.markName = objInfo.markName;
      userUserInfoObj.content.data.userNick =
        userUserInfoObj.content.data.userNick || objInfo.nickName;
      const userInfoCardObj = {
        show: true,
        x: event.pageX,
        y: event.pageY,
        userInfo: {
          isFriend: true,
          isMe: userInfo.id == id ? true : false,
          ...userUserInfoObj.content.data,
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    } else {
      const userInfoCardObj = {
        show: userInfo.id == id ? false : true,
        x: userInfo.id != id ? event.pageX : event.pageX - 300,
        y: event.pageY,
        userInfo: {
          isFriend: false,
          isMe: userInfo.id == id ? true : false,
          ...userUserInfoObj.content.data,
          userNick: objInfo.nickName,
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    }
  }
};
const startLongPress = async (chatItem) => {
  // const userInfo = await getUserInfo();
  // isLongPress.value = false; // 重置长按状态
  // longPressTimeout.value = setTimeout(() => {
  //   isLongPress.value = true;
  //   if (chatItem.senderID !== userInfo.id && nowSession.value.thirdType == 1) {
  //     const newCallItem = {
  //       userNick: chatItem.userNick,
  //       userId: chatItem.senderID, // 假设 senderID 是 userID
  //     };
  //     // 将新对象推送到 callListArr
  //     chatStore.setAddCallItem(newCallItem);
  //   }
  // }, 1000); // 1000ms 作为长按的阈值
};

const stopLongPress = (event, item, objInfo) => {
  clearTimeout(longPressTimeout.value); // 清除定时器
  if (!isLongPress.value) {
    showCard(event, item, objInfo); // 如果不是长按，执行 showCard
  }
  isLongPress.value = false; // 重置状态
};

const showImg = (url) => {
  //打开文件
  ipcRenderer.send("open-file", url);
};
const voiceIsPlay = ref(false);
const voiceClientMsgID = computed(() => {
  return ref(chatStore.voiceClientMsgID).value;
});
const playvoice = () => {
  chatStore.setVoiceClientMsgID(props.chatItem.clientMsgID);
  if (voiceIsPlay.value) {
    const voiceObj = {
      isPlay: false,
      voiceUrl: "",
      voiceTime: 0,
      localUrl: "",
    };
    chatStore.setVoiceObj(voiceObj);
    voiceIsPlay.value = false;
  } else {
    const voiceObj = {
      isPlay: true,
      voiceUrl: props.chatItem.voiceURL,
      voiceTime: props.chatItem.voiceTime,
      localUrl: props.chatItem.localUrl,
    };
    chatStore.setVoiceObj(voiceObj);
    voiceIsPlay.value = true;
    setTimeout(
      () => {
        voiceIsPlay.value = false;
      },
      Number(props.chatItem.voiceTime) * 1000
    );
  }
};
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
// 打开引用文件
const downloadQutaData = (item) => {
  // ipcRenderer.send("open-file", item.File.uri);
  // ElMessage({
  //   type: "warning",
  //   message: "暂不支持打开",
  // });
  createMessage('暂不支持打开')
};
const tostClick = () => {
  createMessage('请前往手机端查看')
  // ElMessage({
  //   type: "warning",
  //   message: "请前往手机端查看",
  // });
};
const fileUrl = ref("");
const isloading = ref(true);
const getUrl = async (localUrl) => {
  const message = await getImageBase64(localUrl);
  if (message.code == 200) {
    return message.data;
  } else {
    return "";
  }
};
const fileExists = ref(false);
const handleImageError = async () => {
  if (props.chatItem.localUrl) {
    try {
      const result = await window.api.checkFileExists(props.chatItem.localUrl);
      fileExists.value = result.exists;
      if (!result.exists) {
        // 如果文件不存在，更新消息内容
        const msgContentObj = JSON.parse(props.chatItem.msgContent);
        msgContentObj.localUrl = "";
        msgContentObj.msgState = 3;
        updateFileToChatOrGroup({
          thirdID: nowSession.value.thirdID,
          thirdType: nowSession.value.thirdType,
          clientMsgID: props.chatItem.clientMsgID,
          msgContent: JSON.stringify(msgContentObj),
          msgState: 3,
        });
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
      fileExists.value = true;
    }
  }
  isloading.value = false;
};
async function handleImageErrorQute(msgItem) {
  if (msgItem.localUrl) {
    try {
      const result = await window.api.checkFileExists(msgItem.localUrl);
      if (!result.exists) {
        // 如果文件不存在，更新消息内容
        props.chatItem.qutamsg = "该消息可能被删除或撤回";
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
      chatItem.qutamsg = "文件已删除";
    }
  } else {
    props.chatItem.qutamsg = "该消息可能被删除或撤回";
  }
}

const handleImageLoad = async () => {
  // if (props.chatItem.localUrl) {
  //   const result = await window.api.checkFileExists(props.chatItem.localUrl);
  //   console.log("result", result);
  //   fileExists.value = result.exists;
  // }
  // isloading.value = false;
};
// 监听 chatItem.localUrl 的变化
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
      ElMessage.error("无效的链接");
    }
  }
};
// 视屏播放
const videoPlayer = ref(null);
const currentTime = ref(0);
const duration = ref(0);
const isPlaying = ref(false);
const hasPlayedToEnd = ref(false); // 新增状态，标记视频是否播放完

const updateProgress = () => {
  if (videoPlayer.value) {
    currentTime.value = videoPlayer.value.currentTime;
  }
};

const setDuration = () => {
  if (videoPlayer.value) {
    duration.value = videoPlayer.value.duration;
  }
};
// 暂停下载
const fileLoading = ref(false);
const pauseFile = (isUpload) => {
  if (fileLoading.value) return; // 如果正在加载，直接返回
  // console.log("我进来啦");
  fileLoading.value = true; // 设置加载状态为 true
  if (isUpload) {
    window.api.pauseUploadFile({ ...props.chatItem, ...nowSession.value });
  } else {
    window.api.pauseDownFile({
      ...props.chatItem,
      ...nowSession.value,
      fileName: props.chatItem.fileName,
      fileUrl: props.chatItem.fileURL,
    });
  }
  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};
const continueFile = (isUpload, num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  if (isUpload) {
    window.api.continueUploadFile({
      ...props.chatItem,
      ...nowSession.value,
    });
  } else {
    if (num == 0) {
      window.api.startDownFile({
        ...props.chatItem,
        ...nowSession.value,
        fileName: `${props.chatItem.fileName}.${props.chatItem.fileSuffix}`,
        fileUrl: props.chatItem.fileURL,
      });
    } else {
      window.api.continueDownFile({
        ...props.chatItem,
        ...nowSession.value,
        fileName: `${props.chatItem.fileName}.${props.chatItem.fileSuffix}`,
        fileUrl: props.chatItem.fileURL,
      });
    }
  }

  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};

const startOrcontinueDownFileVideo = (item) => {
  if (fileLoading.value) return; // 如果正在加载，直接返回
  // console.log("我进来啦");
  fileLoading.value = true; // 设置加载状态为 true
  if (item.fileState == 0) {
    window.api.startDownFile({
      ...item,
      ...nowSession.value,
      fileName: `${item.fileName}.${item.fileSuffix}`,
      fileUrl: item.fileURL,
    });
  } else {
    window.api.continueDownFile({
      ...item,
      ...nowSession.value,
      fileName: `${item.fileName}.${item.fileSuffix}`,
      fileUrl: item.fileURL,
    });
  }
  setTimeout(() => {
    fileLoading.value = false;
  }, 10000);
};
const pauseFileVideo = (item) => {
  window.api.pauseDownFile({
    ...item,
    ...nowSession.value,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};
// 消息同步开始下载
const startFileSync = (item) => {
  window.api.startDownFile({
    ...item,
    ...nowSession.value,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};
// 消息同步暂停
const pauseFileSync = (item) => {
  window.api.pauseDownFile({
    ...item,
    ...nowSession.value,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};
// 消息同步继续下载
const continueFileSync = (item) => {
  window.api.continueDownFile({
    ...item,
    ...nowSession.value,
    fileName: `${item.fileName}.${item.fileSuffix}`,
    fileUrl: item.fileURL,
  });
};
const videoQutoItem = computed(() => {
  // 检查 quoteData 是否存在
  if (!props.chatItem.qutamsg) {
    console.warn("quoteData is undefined or null");
    return ""; // 返回一个默认值或空字符串
  }
  try {
    const videoQuto = JSON.parse(props.chatItem.qutamsg);
    return videoQuto;
  } catch (e) {
    return ""; // 或者返回一个默认的视频 URL
  }
});
// 预览图片、视频
const prviewChat = async (chatItem) => {
  chatStore.chatPrviewObj = {};
  if (chatItem.msgType === 13) {
    // 检查视频文件是否存在
    const data = await window.api.checkFileExists(chatItem.localUrl);
    if (!data.exists) {
      ElMessage({
        type: "error",
        message: "视频文件不存在,请重新下载",
      });
      // 重置视频状态
      chatItem.fileState = 0;
      chatItem.isUpload = false;
      chatItem.percentage = 0;
      const msgContentObj = JSON.parse(chatItem.msgContent);
      msgContentObj.fileState = 0;
      msgContentObj.isUpload = false;
      msgContentObj.percentage = 0;
      updateFileToChatOrGroup({
        thirdID: nowSession.value.thirdID,
        thirdType: nowSession.value.thirdType,
        clientMsgID: chatItem.clientMsgID,
        msgContent: JSON.stringify(msgContentObj),
      });
      return;
    }
  }
  if (chatItem.msgType == 25 && chatItem.quotedMsgInfo.msgType == 1) {
    const obj = {
      clientMsgID: chatItem.clientMsgID,
      msgType: 1,
      localUrl: JSON.parse(chatItem.qutamsg).localUrl,
      thumbWidth: JSON.parse(chatItem.qutamsg).thumbWidth,
    };
    return chatStore.setPrivewChat(obj);
  } else if (chatItem.msgType == 25 && chatItem.quotedMsgInfo.msgType == 13) {
    const obj = {
      clientMsgID: chatItem.clientMsgID,
      msgType: 13,
      localUrl: chatItem.quotedMsgInfo.localUrl,
    };
    return chatStore.setPrivewChat(obj);
  }
  chatStore.setPrivewChat(chatItem);
};
// 点击图片阻止事件冒泡
const handleImageContextMenu = (event) => {
  event.preventDefault();
  event.stopPropagation(); // 阻止事件冒泡
};
// 默认头像
const setDefaultAvatar = (event) => {
  event.target.src = "../assets/images/mrPoto.png";
};
// 点击名片
const cardInfoFun = async (event, cardInfo) => {
  let msgContent = JSON.parse(cardInfo.msgContent);
  const userInfo = await getUserInfo();
  const friendListObj = await getState("fiendList");
  const friend = friendListObj
    .flatMap((friend) => friend.data)
    .find((item) => item.userId === msgContent.cardID);
  const userInfoObj = {
    markName: friend?.markName || "",
    userNick: friend?.userNick || msgContent.cardNick,
    userHeadUrl: msgContent.cardAvatarURL,
    userId: msgContent.cardID,
    addCardType: 0,
  };
  if (friend) {
    const userInfoCardObj = {
      show: true,
      x: event.pageX - 100,
      y: event.pageY,
      userInfo: {
        isFriend: true,
        isMe: userInfo.id == msgContent.cardID ? true : false,
        ...userInfoObj,
      },
    };
    chatStore.setUserInfoCard(userInfoCardObj);
  } else {
    const userInfoCardObj = {
      show: true,
      x:
        userInfo.id != msgContent.cardID
          ? event.pageX - 200
          : event.pageX - 200,
      y: event.pageY,
      userInfo: {
        isFriend: false,
        isMe: userInfo.id == msgContent.cardID ? true : false,
        ...userInfoObj,
      },
    };
    chatStore.setUserInfoCard(userInfoCardObj);
  }
};
const messages = computed(() => {
  if (props.chatItem.msgType == 30 && props.chatItem.msgContent) {
    try {
      // 检查msgContent是否为字符串类型
      if (typeof props.chatItem.msgContent !== "string") {
        return [];
      }
      const parsed = JSON.parse(props.chatItem.msgContent) || [];
      const transParsed = parsed.map(e=>{
        return {
          ...e,
          // 记录外层的消息id
          originClientMsgID: props.chatItem.clientMsgID,
          isForward: true,
          msgContentJson: e.msgContent?JSON.parse(e.msgContent):{}
        }
      })
      // 检查解析结果是否为数组
      if (Array.isArray(transParsed)) {
        return transParsed;
      } else {
        console.warn("解析后的msgContent不是数组类型:", parsed);
        return []; // 返回空数组
      }
    } catch (error) {
      console.error("解析 msgContent 时出错:", error);
      return []; // 返回空数组
    }
  }
});
const getMessageTypeText = (msgType) => {
  switch (msgType) {
    case 1:
      return "[图片]";
    case 2:
      return "[语音]";
    case 5:
      return "[文件]";
    case 6:
      return "[名片]";
    case 13:
      return "[视频]";
    case 69:
      return "[文章]";
    case 131:
      return "[语音通话]";
    default:
      return "暂不支持的消息类型";
  }
};
// 打开合并转发
const openHebingMsg = (num, itemObj) => {
  if (num == 1) {
    //正常点击的合并转发消息
    if (messages.value && messages.value.length > 0) {
      chatStore.setHebingMsgData({
        show: true,
        messages: messages.value,
        title: getMessageSenders.value,
        data: props.chatItem,
        nowSession: nowSession.value
      });
    }
  } else {
    // 点击引用的合并转发消息
    if (itemObj.quotedMsgInfo.ID) {
      const parsed = JSON.parse(itemObj.quotedMsgInfo.msgContent)|| [];
      const transParsed = parsed.map(e=>{
        return {
          ...e,
          // 记录外层的消息id
          originClientMsgID: props.chatItem.clientMsgID,
          isForward: true,
          msgContentJson: e.msgContent?JSON.parse(e.msgContent):{}
        }
      })
      chatStore.setHebingMsgData({
        show: true,
        messages: transParsed,
        title: getMessageSenders.value,
      });
    }
  }
};
const isLoading = ref(true);
const videoExists = ref(false);

// 监听 chatItem.videoImageLocalUrl 的变化
watch(
  () => props.chatItem.videoImageLocalUrl,
  async (newVal) => {
    if (newVal && props.chatItem.msgType === 13 && !props.chatItem.isUpload) {
      isLoading.value = true;
      try {
        const result = await window.api.checkFileExists(newVal);
        videoExists.value = !result.exists;
      } catch (error) {
        console.error("检查文件是否存在时出错:", error);
        videoExists.value = true;
      } finally {
        isLoading.value = false;
      }
    }
  },
  { immediate: true }
);

// 视频
const handleQuoteVideoImageError = async (videoImageLocalUrl) => {
  isLoading.value = true;
  try {
    const urlToCheck = videoImageLocalUrl;
    const result = await window.api.checkFileExists(urlToCheck);

    if (!result.exists) {
      videoExists.value = true;
      console.log("文件不存在");
    } else {
      videoExists.value = false;
    }
  } catch (error) {
    videoExists.value = true;
    console.error("检查文件是否存在时出错:", error);
  } finally {
    isLoading.value = false;
  }
};

// 添加图片加载成功的处理函数
const handleVideoImageLoad = () => {
  videoExists.value = false;
  isLoading.value = false;
};

// 在 onMounted 中初始化检查
onMounted(async () => {
  document.removeEventListener("click", handleLinkClick);
  document.addEventListener("click", handleLinkClick);
  if (props.chatItem.msgType === 13 && !props.chatItem.isUpload) {
    const urlToCheck =
      props.chatItem.videoImageLocalUrl || props.chatItem.videoImageUrl;
    if (urlToCheck) {
      isLoading.value = true;
      try {
        const result = await window.api.checkFileExists(urlToCheck);
        videoExists.value = !result.exists;
      } catch (error) {
        console.error("检查文件是否存在时出错:", error);
        videoExists.value = true;
      } finally {
        isLoading.value = false;
      }
    }
  }
});
onBeforeUnmount(() => {
  document.removeEventListener("click", handleLinkClick);
});
// 处理链接点击的函数
const handleLinkClick = async (event) => {
  // 检查点击的元素是否是我们的链接
  if (event.target.classList.contains("message-link")) {
    // 阻止默认行为
    event.preventDefault();
    event.stopPropagation();

    // 获取存储在data-url属性中的URL
    const url = event.target.getAttribute("data-url");

    try {
      // 验证URL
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
      ElMessage.error("无效的链接");
    }
  }
};
const videoExistsQute = ref(false);
const handleVideoErrorQute = async (event, msgItem) => {
  if (msgItem.videoImageLocalUrl) {
    try {
      const result = await window.api.checkFileExists(
        msgItem.videoImageLocalUrl || msgItem.videoImageUrl
      );
      console.log("检查文件结果:", result); // 添加这行来查看检查结果
      if (!result.exists) {
        videoExistsQute.value = true;
        console.log("文件不存在");
        // 如果文件不存在，更新消息内容
        props.chatItem.qutamsg = "该消息可能被删除或撤回";
      } else {
        videoExistsQute.value = false;
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
      props.chatItem.qutamsg = "该消息可能被删除或撤回";
    }
  } else {
    props.chatItem.qutamsg = "该消息可能被删除或撤回";
  }
};
// 合并转发上的名字tilte展示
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
      return "群聊";
    }
    const uniqueUsers = new Set(
      qutaMageList.map((msg) => msg.user.userNick || msg.user.name)
    );
    const userArray = Array.from(uniqueUsers);
    return processUserArray(userArray);
  }

  // 处理普通合并转发消息
  if (!messages.value || messages.value.length === 0) return "";
  const hasGroupNick = messages.value.some((msg) => msg.user.userGroupNick);
  if (hasGroupNick) {
    return "群聊";
  }
  const uniqueUsers = new Set(
    messages.value.map(
      (msg) => msg.user?.userNick || msg.user?.userName || msg.user?.name
    )
  );
  const userArray = Array.from(uniqueUsers);
  return processUserArray(userArray);
});
// 抽取公共的用户数组处理逻辑
const processUserArray = (userArray) => {
  if (!userArray || userArray.length === 0) {
    return "群聊";
  }

  // 直接返回第一个用户名
  if (userArray.length === 1) {
    return userArray[0];
  }

  if (userArray.length === 2) {
    return `${userArray[0]}与${userArray[1]}`;
  }

  return "群聊";
};
</script>
<template>
  <div class="chat-item-box" v-if="chatItem">
    <p
      class="chat-item-time"
      v-if="isShowTime && chatItem.msgContent && chatItem.msgType !== 11"
    >
      {{ chatFormatTimestamp(chatItem.msgTime) }}
    </p>
    <div v-if="chatItem.msgType === 9" class="chat-item-revoke">
      <!-- 撤回消息 -->
      <p>
        {{
          `${chatItem.msgBelong === 1 ? chatItem.nickName : "你"}撤回了一条消息`
        }}<span
          @click="reEdit(chatItem.msgContent)"
          v-if="chatItem.msgState === 4"
          >重新编辑</span
        >
      </p>
    </div>
    <div v-if="chatItem.msgType === 15" class="chat-item-revoke">
      <!-- 修改群名称消息 -->
      <p>{{ chatItem.msgContent }}</p>
    </div>

    <div
      :class="{
        'chat-item': true,
        'chat-item-right': chatItem.msgBelong === 0,
      }"
      v-else-if="
        chatItem.msgType !== 9 &&
        chatItem.msgContent &&
        chatItem.msgType !== 11 &&
        chatItem.msgType !== 15
      "
    >
      <div class="avatar">
        <AvatarImage
          :src="chatItem.avatar"
          @mousedown="startLongPress(chatItem)"
          @mouseup="stopLongPress($event, chatItem.senderID, chatItem)"
        />
      </div>
      <div class="content">
        <!-- 如果是自己发送的名片背景色为白色 -->
        <div
          :class="{
            chatItemClass: true,
            chatItemClassRight: chatItem.msgBelong === 0,
          }"
        >
          <div
            :class="{
              'self-left': true,
              'self-left-right': chatItem.msgBelong === 1,
              'self-left-left': chatItem.msgBelong === 0,
            }"
          >
            <div
              class="self-loading"
              v-if="
                chatItem.msgState === 1 &&
                chatItem.msgType != 5 &&
                chatItem.msgBelong == 0 &&
                chatItem.msgType != 13 &&
                chatItem.msgBelong == 0
              "
            >
              <LoadingComponent />
            </div>
            <!-- <div class="self-loading" v-if="chatItem.msgState === 2">
              发送成功
            </div> -->
            <div class="self-loading">
              <WarnComponent
                :chatItem="chatItem"
                v-if="chatItem.msgState === 3"
              />
            </div>
          </div>
          <div
            class="content-nick"
            v-if="chatItem.msgBelong !== 0 && nowSession.thirdType == 1"
          >
            <!-- <span v-if="nowSession.thirdType == 1 && chatItem.userName" class="userCid" :style="{
                  color:chatItem.isDeputyGroupMaster == 0 
                    ? '#07C160'
                    : chatItem.isGroupMaster == 0
                      ? '#EF872B'
                      : '',
                }">{{chatItem.userName}}</span> -->
            {{ chatItem.markName || chatItem.nickName || chatItem.userNick }}
          </div>
          <div
            class="content-box"
            :style="{
              background:
                chatItem.msgBelong === 0 &&
                (chatItem.msgType === 6 ||
                  chatItem.msgType === 69 ||
                  chatItem.msgType === 1 ||
                  chatItem.msgType == 13 ||
                  chatItem.msgType == 30)
                  ? '#fff'
                  : '',
              marginTop:
                nowSession.thirdType === 0 && chatItem.msgBelong == 1
                  ? '6px'
                  : '',
            }"
            @contextmenu.prevent="showMenu($event, chatItem)"
          >
            <!-- 文字消息 -->
            <div
              class="content-text"
              v-if="
                chatItem.msgContent &&
                chatItem.msgType === 0 &&
                chatItem.msgBelong === 0
              "
            >
              <pre v-html="formattedMessage"></pre>
            </div>
            <div
              class="content-text"
              v-if="
                chatItem.msgType === 0 &&
                chatItem.msgBelong === 1 &&
                chatItem.msgContent
              "
              :data-msg-id="chatItem.clientMsgID"
              ref="messageContent"
            >
              <pre v-html="truncatedMessage"></pre>
              <span
                class="more"
                @click="showMore"
                v-if="chatItem.msgContent.length > 300"
                >{{ moreText }}</span
              >
            </div>
            <!--  -->
            <!-- 图片消息 -->
            <div
              v-if="chatItem.msgType === 1"
              style="
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
              "
            >
              <div v-if="!chatItem.localUrl">
                <img
                  style="width: 100px; height: 100px"
                  src="@/assets/def.png"
                  class="content-img"
                  fit="cover"
                  :lazy="true"
                />
              </div>
              <div v-else>
                <el-image
                  style="
                    max-width: 250px;
                    max-height: 300px;
                    width: auto;
                    height: auto;
                    cursor: pointer;
                  "
                  :src="`file://${chatItem.localUrl}`"
                  :preview-src-list="[`file://${chatItem.localUrl}`]"
                  :preview-options="{ enableDrag: false }"
                  class="content-img"
                  fit="cover"
                  :lazy="true"
                  :hide-on-click-modal="true"
                  @error="handleImageError"
                  @load="handleImageLoad"
                  @contextmenu.prevent
                >
                  <template #error>
                    <div class="error-icon">
                      <el-icon style="color: #000"><Loading /></el-icon>
                    </div>
                  </template>
                </el-image>
              </div>
            </div>
            <!-- 视频消息 autoplay-->
            <div
              class="videoItem"
              v-if="chatItem.msgType === 13"
              @click="
                chatItem.fileState == 1
                  ? prviewChat(chatItem)
                  : (chatItem.fileState == 0 && chatItem.percentage == 0) ||
                      chatItem.fileState == 2
                    ? continueFile(chatItem.isUpload, chatItem.percentage)
                    : chatItem.fileState == 0 && chatItem.percentage > 0
                      ? pauseFile(chatItem.isUpload)
                      : null
              "
            >
              <img
                v-if="
                  !chatItem.isUpload &&
                  (chatItem.videoImageLocalUrl || chatItem.videoImageUrl) &&
                  !videoExists &&
                  !isLoading
                "
                @error="
                  () =>
                    handleQuoteVideoImageError(
                      chatItem.videoImageLocalUrl || chatItem.videoImageUrl
                    )
                "
                @load="handleVideoImageLoad"
                :src="`file://${chatItem.videoImageLocalUrl || chatItem.videoImageUrl}`"
                style="width: 100%; height: 100%"
              />
              <div
                v-else-if="videoExists"
                style="
                  width: 200px;
                  height: 300px;
                  background: #ebebeb;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                "
              ></div>
              <div
                class="imgEmpty"
                v-if="
                  !chatItem.isUpload &&
                  !chatItem.videoImageLocalUrl &&
                  !chatItem.videoImageUrl
                "
              ></div>
              <video
                v-if="chatItem.isUpload && chatItem.localUrl"
                :src="`file://${chatItem.localUrl}`"
                :id="`video_${chatItem.clientMsgID}`"
                style="width: 100%; height: 100%"
              ></video>
              <canvas
                :id="`canvas_${chatItem.clientMsgID}`"
                ref="canvas"
                width="320"
                height="240"
                style="display: none"
                v-if="chatItem.isUpload"
              ></canvas>
              <!-- 移除原有的点击事件，保留样式 -->
              <div class="playClass" v-if="chatItem.fileState == 1"></div>
              <el-progress
                type="circle"
                :width="33"
                :stroke-width="4"
                :percentage="chatItem.percentage"
                :color="colors"
                class="videoProGress"
                v-else
              >
                <template #default="{ percentage }">
                  <div class="icon-container">
                    <img
                      src="../assets/images/upload.png"
                      v-if="
                        (chatItem.fileState == 0 && percentage == 0) ||
                        (chatItem.fileState == 2 && !fileLoading)
                      "
                      alt=""
                      style="width: 15px; height: 15px"
                      :class="{ rotated: !chatItem.isUpload }"
                    />
                    <img
                      src="../assets/images/pause.png"
                      v-if="
                        chatItem.fileState == 0 &&
                        percentage > 0 &&
                        !fileLoading
                      "
                      alt=""
                      style="width: 15px; height: 15px"
                    />
                    <el-icon v-if="fileLoading && percentage > 0" size="20"
                      ><Loading
                    /></el-icon>
                  </div>
                </template>
              </el-progress>
            </div>
            <!-- <el-dialog
              v-model="videoModel"
              width="500"
              center
              style="border-radius: 8px;"
              @open="playVideo"
            >
              <video
                v-if="videoModel && prviewVideo"
                controls
                ref="videoPlayer"
                class="content-video1"
                :src="`file://${prviewVideo}`"
                @loadedmetadata="setDuration"
                @timeupdate="updateProgress"
              ></video>
            </el-dialog> -->
            <!-- 文件消息 -->
            <div
              class="content-file"
              v-if="chatItem.msgType === 5 && chatItem.msgBelong === 1"
              @click="downloadFileFun()"
            >
              <div class="img-filetype">
                <img
                  v-if="Number(chatItem.fileType) === 0"
                  src="../assets/images/filetype/filetype_0.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 1"
                  src="../assets/images/filetype/filetype_1.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 2"
                  src="../assets/images/filetype/filetype_2.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 3"
                  src="../assets/images/filetype/filetype_3.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 4"
                  src="../assets/images/filetype/filetype_4.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 5"
                  src="../assets/images/filetype/filetype_5.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 6"
                  src="../assets/images/filetype/filetype_6.png"
                  alt=""
                />

                <div
                  class="percentage-box"
                  v-if="
                    Number(props.chatItem.fileState) === 0 ||
                    Number(props.chatItem.fileState) === 2
                  "
                >
                  <el-progress
                    type="circle"
                    :width="33"
                    :stroke-width="4"
                    :percentage="props.chatItem.percentage"
                    :color="colors"
                    v-if="chatItem.fileState !== 1"
                  >
                    <template #default="{ percentage }">
                      <div class="icon-container">
                        <img
                          src="../assets/images/upload.png"
                          v-if="
                            (chatItem.fileState == 0 && percentage == 0) ||
                            (chatItem.fileState == 2 && !fileLoading)
                          "
                          alt=""
                          style="width: 15px; height: 15px"
                          :class="{ rotated: !chatItem.isUpload }"
                          @click.stop="
                            continueFile(chatItem.isUpload, percentage)
                          "
                        />
                        <img
                          src="../assets/images/pause.png"
                          v-if="
                            chatItem.fileState == 0 &&
                            percentage > 0 &&
                            !fileLoading
                          "
                          alt=""
                          style="width: 15px; height: 15px"
                          @click.stop="pauseFile(chatItem.isUpload)"
                        />
                        <el-icon v-if="fileLoading && percentage > 0" size="20"
                          ><Loading
                        /></el-icon>
                      </div>
                    </template>
                  </el-progress>
                </div>
              </div>
              <div class="content-file-info">
                <p class="filename" v-if="chatItem.fileName">
                  {{ formatString(chatItem.fileName, 20) }}
                </p>
                <p class="filesize" v-if="Number(chatItem.fileSize) > 0">
                  {{ formatBytes(Number(chatItem.fileSize)) }}
                </p>
                <p class="filesize" v-else>
                  {{ chatItem.fileSize }}
                </p>
              </div>
            </div>
            <div
              class="content-file"
              style="position: relative"
              v-if="chatItem.msgType === 5 && chatItem.msgBelong === 0"
              @click="downloadFileFun()"
            >
              <div class="img-filetype">
                <img
                  v-if="Number(chatItem.fileType) === 0"
                  src="../assets/images/filetype/filetype_0.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 1"
                  src="../assets/images/filetype/filetype_1.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 2"
                  src="../assets/images/filetype/filetype_2.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 3"
                  src="../assets/images/filetype/filetype_3.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 4"
                  src="../assets/images/filetype/filetype_4.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 5"
                  src="../assets/images/filetype/filetype_5.png"
                  alt=""
                />
                <img
                  v-if="Number(chatItem.fileType) === 6"
                  src="../assets/images/filetype/filetype_6.png"
                  alt=""
                />

                <div
                  class="percentage-box"
                  v-if="
                    Number(props.chatItem.fileState) === 0 ||
                    Number(props.chatItem.fileState) === 2
                  "
                >
                  <el-progress
                    type="circle"
                    :width="33"
                    :stroke-width="4"
                    :percentage="props.chatItem.percentage"
                    :color="colors"
                    v-if="chatItem.fileState != 1"
                  >
                    <template #default="{ percentage }">
                      <div
                        class="icon-container"
                        v-if="chatItem.isUpload && percentage > 0"
                      >
                        <img
                          src="../assets/images/upload.png"
                          v-if="
                            (chatItem.fileState == 0 && percentage == 0) ||
                            (chatItem.fileState == 2 && !fileLoading)
                          "
                          alt=""
                          style="width: 15px; height: 15px"
                          :class="{ rotated: !chatItem.isUpload }"
                          @click.stop="continueFile(chatItem.isUpload)"
                        />
                        <img
                          src="../assets/images/pause.png"
                          alt=""
                          v-if="
                            chatItem.fileState == 0 &&
                            percentage > 0 &&
                            !fileLoading
                          "
                          style="width: 15px; height: 15px"
                          @click.stop="pauseFile(chatItem.isUpload)"
                        />
                        <el-icon v-if="fileLoading && percentage > 0" size="20"
                          ><Loading
                        /></el-icon>
                      </div>
                      <div class="icon-container" v-else>
                        <img
                          src="../assets/images/upload.png"
                          v-if="
                            (chatItem.fileState == 0 && percentage == 0) ||
                            chatItem.fileState == 2
                          "
                          alt=""
                          style="width: 15px; height: 15px"
                          class="rotated"
                          @click.stop="startFileSync(chatItem)"
                        />
                        <img
                          src="../assets/images/pause.png"
                          v-if="chatItem.fileState == 0 && percentage > 0"
                          alt=""
                          style="width: 15px; height: 15px"
                          @click.stop="pauseFileSync(chatItem)"
                        />
                        <!-- <img
                          src="../assets/images/upload.png"
                          alt=""
                          style="width: 15px; height: 15px"
                          @click.stop="continueFileSync(chatItem)"
                          v-if="chatItem.fileState == 2 && percentage > 0"
                          class="rotated"
                        /> -->
                        <el-icon v-if="fileLoading && percentage > 0" size="20"
                          ><Loading
                        /></el-icon>
                      </div>
                    </template>
                  </el-progress>
                </div>
              </div>
              <div class="content-file-info">
                <p class="filename" v-if="chatItem.fileName">
                  {{ formatString(chatItem.fileName, 20) }}
                </p>
                <p class="filesize" v-if="Number(chatItem.fileSize) > 0">
                  {{ formatBytes(Number(chatItem.fileSize)) }}
                </p>
                <p class="filesize" v-else>
                  {{ chatItem.fileSize }}
                </p>
              </div>
            </div>

            <!-- 语音消息 如裹clientMsgID后拼接_forword为转发的语音消息 消息体展示语音二字 否则正常展示-->
            <div
              class="content-voice"
              v-if="
                chatItem.msgType === 2 &&
                !chatItem.clientMsgID.includes('forword')
              "
              :style="{ width: `${(chatItem.voiceTime / 45) * 100 + 40}px` }"
              @click="playvoice"
            >
              <p class="voice-time">{{ `${chatItem.voiceTime + "″"}` }}</p>
              <img
                class="icon-voice"
                :class="{ 'rotate-180': chatItem.msgBelong === 0 }"
                src="../assets/images/icon_voice.png"
                alt=""
                v-if="!voiceIsPlay"
              />
              <img
                class="icon-voice"
                :class="{ 'rotate-180': chatItem.msgBelong === 0 }"
                src="../assets/images/icon_voice01.gif"
                alt=""
                v-else
              />
            </div>
            <div
              class="voice-time"
              v-else-if="
                chatItem.msgType === 2 &&
                chatItem.clientMsgID.includes('forword')
              "
            >
              [语音]
            </div>
            <!-- 名片消息  -->
            <div
              class="content-card"
              v-if="chatItem.msgType === 6"
              @click="cardInfoFun($event, chatItem)"
            >
              <div class="card-info">
                <img :src="chatItem.cardAvatarURL" alt="" class="card-avatar" />
                <div class="card-info-box">
                  <p class="card-nick">{{ chatItem.cardNick }}</p>
                  <p class="card-id">CID:{{ chatItem.cardName }}</p>
                </div>
              </div>
              <p class="card-text">个人名片</p>
            </div>
            <!-- 文章消息 -->
            <div
              class="content-article"
              v-if="chatItem.msgType === 69"
              @click="tostClick"
            >
              <div class="article-info">
                <p class="article-preview">
                  {{ chatItem.contentPreview || chatItem.content }}
                </p>
                <img
                  src="../assets/images/img_article.png"
                  alt=""
                  class="article-img"
                />
              </div>
              <div class="article-userinfo">
                <img
                  :src="chatItem.userHeadUrl"
                  alt=""
                  class="article-userheader"
                />
                <p class="article-username">{{ chatItem.userNick }}</p>
              </div>
            </div>

            <!-- 群公告消息 -->
            <!-- <div class="content-quote" v-if="chatItem.msgType === 11">
            <p class="content-text">群公告 <br />{{ chatItem.groupNotice }}</p>
          </div> -->
            <!-- 语音通话消息 -->
            <div
              class="content-quote"
              v-if="
                chatItem.msgType == 16 ||
                chatItem.msgType == 18 ||
                chatItem.msgType == 14
              "
            >
              <p class="content-text">暂不支持消息类型，请前往移动端查看</p>
            </div>
            <!-- 视频通话消息 -->
            <div v-if="chatItem.msgType == 130 || chatItem.msgType == 131">
              [语音通话]
            </div>
            <!-- 合并转发消息 -->
            <div
              class="content-quote forward-message"
              v-if="chatItem.msgType == 30 && messages.length > 0"
              @click="openHebingMsg('1')"
            >
              <div class="forward-header">
                <span class="forward-title"
                  >{{ getMessageSenders }}的聊天记录</span
                >
              </div>
              <div class="forward-content">
                <div
                  class="forward-item"
                  v-for="(msg, index) in messages.slice(0, 4)"
                  :key="index"
                >
                  <div class="forward-info">
                    <div
                      class="forward-name"
                      v-if="msg.messageType == 0 || msg.messageType == 25"
                    >
                      <span class="user-name">{{
                        msg.user.userNick || msg.user.name
                      }}</span
                      >：<span class="message-text">{{ msg.text }}</span>
                    </div>
                    <div class="forward-text" v-else>
                      {{ msg.user.userNick || msg.user.name }}：{{
                        getMessageTypeText(msg.messageType)
                      }}
                    </div>
                  </div>
                </div>
              </div>
              <p class="forward-footer">聊天记录</p>
            </div>
            <!-- 兼容之前的老数据 -->
            <div v-if="chatItem.msgType == 30 && messages.length == 0">
              暂不支持该消息，请前往移动端查看
            </div>
            <!-- 引用消息 -->
            <div class="content-quote" v-if="chatItem.msgType === 25">
              <div class="content-text">
                <pre>{{ parsedData.text }}</pre>
                <!-- {{ chatItem.text || chatItem.msgContent }} -->
              </div>
            </div>
          </div>
        </div>

        <!-- 引用消息展示  -->
        <div v-if="chatItem.msgType === 25" class="qutedataObj">
          <!-- 文本 -->
          <div class="qutedata" v-if="parsedData.quoteData?.messageType == 0">
            <div @click="openQuat(chatItem.qutamsg)">
              <pre style="white-space: normal">{{
                `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name} : ${chatItem.qutamsg}`
              }}</pre>
            </div>
          </div>
          <!-- 语音消息 -->
          <div
            v-if="
              parsedData?.quoteData?.messageType == 130 ||
              parsedData?.quoteData?.messageType == 131
            "
            class="qutedata"
          >
            <p>
              <span>
                {{
                  parsedData?.quoteData?.user.userNick ||
                  parsedData.quoteData?.user.name
                }}:</span
              >
              <!-- <span v-if="chatItem.qutamsg == '该消息可能被删除或撤回'">{{
                chatItem.qutamsg
              }}</span>
              <span v-else> 【语音通话】</span> -->
              <span>【语音通话】</span>
            </p>
          </div>
          <!-- 文件 -->
          <div
            class="qutedata disAc"
            v-else-if="chatItem.quoteData?.messageType == 5"
            @click="downloadQutaData(parsedData.quoteData)"
          >
            <p>
              <span v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
                {{
                  chatItem.quotedMsgInfo?.userNick ||
                  parsedData.quoteData?.user.name
                }}:</span
              >
              <span v-if="chatItem.qutamsg == '该消息可能被删除或撤回'">{{
                chatItem.qutamsg
              }}</span>
              <span v-else>
                {{ formatString(parsedData.quoteData?.File.fileName) }}</span
              >
            </p>
            <img
              v-if="
                parsedData.quoteData?.File.type == 0 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_0.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 1 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_1.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 2 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_2.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 3 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_3.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 4 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_4.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 5 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_5.png"
              alt=""
            />
            <img
              v-if="
                parsedData.quoteData?.File.type == 6 &&
                chatItem.qutamsg != '该消息可能被删除或撤回'
              "
              src="../assets/images/filetype/filetype_6.png"
              alt=""
            />
          </div>
          <!-- 图片 -->
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 1"
          >
            <div v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
              {{
                `${chatItem.quotedMsgInfo?.userNick || chatItem.quotedMsgInfo?.nickName || parsedData.quoteData?.user.userNick || parsedData.quoteData?.user.name}： `
              }}
            </div>
            <div v-if="chatItem.qutamsg !== '该消息可能被删除或撤回'">
              <el-image
                v-if="JSON.parse(chatItem.qutamsg).localUrl"
                @contextmenu.prevent
                :src="`file://${JSON.parse(chatItem.qutamsg).localUrl}`"
                :preview-src-list="[
                  `file://${JSON.parse(chatItem.qutamsg).localUrl}`,
                ]"
                :hide-on-click-modal="true"
                fit="cover"
                class="content-img"
                style="width: 50px; height: 50px"
                @error="handleImageErrorQute(JSON.parse(chatItem.qutamsg))"
                lazy
              />
            </div>
            <div v-else>
              {{ chatItem.qutamsg }}
            </div>
          </div>
          <!-- 视频 -->
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 13"
          >
            <div v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
              {{
                `${chatItem.quotedMsgInfo?.userNick || chatItem.quotedMsgInfo?.nickName || parsedData.quoteData?.user.name}： `
              }}
            </div>
            <div
              v-if="chatItem.qutamsg != '该消息可能被删除或撤回'"
              class="qutavideoItem"
            >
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
                style="width: 60px; height: 80px; flex-shrink: 0"
              />
              <!-- <img src="../assets/def.png" alt="" v-if="videoExists" /> -->
              <div
                style="width: 60px; height: 80px; background: #ebebeb"
                v-if="videoExistsQute"
              ></div>
              <div
                class="playClass"
                v-if="chatItem.quotedMsgInfo?.fileState == 1"
                @click="prviewChat(chatItem)"
              ></div>
              <el-progress
                type="circle"
                :width="33"
                :stroke-width="4"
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
                    @click.stop="
                      startOrcontinueDownFileVideo(chatItem.quotedMsgInfo)
                    "
                  >
                    <img src="../assets/images/upload.png" alt="" />
                  </div>
                  <div
                    class="videoDownClass"
                    v-if="
                      chatItem.quotedMsgInfo?.fileState == 0 &&
                      chatItem.quotedMsgInfo?.percentage
                    "
                    @click.stop="pauseFileVideo(chatItem.quotedMsgInfo)"
                  >
                    <img src="../assets/images/pause.png" alt="" />
                  </div>
                </template>
              </el-progress>
            </div>
            <div v-else>
              {{ chatItem.qutamsg }}
            </div>
          </div>
          <!-- 语音 -->
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 2"
          >
            <div v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
              {{
                `${chatItem.quotedMsgInfo?.userNick || parsedData.quoteData?.user.name}： `
              }}
            </div>
            <div
              :style="{
                width: `${(parsedData.quoteData.voiceTime / 45) * 100 + 40}px`,
              }"
              v-if="chatItem.qutamsg != '该消息可能被删除或撤回'"
            >
              <img
                class="qutaVoice"
                src="../assets/images/icon_voice.png"
                alt=""
              />
              <p class="voice-time" style="float: right">
                {{ JSON.parse(chatItem.qutamsg).voiceTime + "″" }}
                <!-- {{ `${parsedData.quoteData.voiceTime + "″"}` }} -->
              </p>
            </div>
            <div v-else>
              {{ chatItem.qutamsg }}
            </div>
          </div>

          <!-- 引用消息的消息文本 -->
          <div
            class="qutedata"
            style="align-items: normal"
            v-else-if="parsedData.quoteData?.messageType == 25"
          >
            <!-- {{ parsedData.quoteData }} -->
            <!-- <div v-if="nowSession.thirdType == 0">
              {{ `${parsedData.quoteData?.user.name || chatItem.nickName}： ` }}
            </div>
            <div v-else>
              {{
                `${chatItem.quotedMsgInfo?.userNick}： `
              }}
            </div> -->
            <div class="qutaQuatText">
              <pre
                v-if="chatItem.qutamsg != '该消息可能被删除或撤回'"
                style="white-space: normal"
                @click="openQuat(parsedData.quoteData.text)"
              >
              {{
                  nowSession.thirdType == 0
                    ? parsedData.quoteData?.user.name || chatItem.nickName
                    : chatItem.quotedMsgInfo?.userNick
                }}: {{ parsedData.quoteData.text }}
              </pre>
              <p v-else>{{ chatItem.qutamsg }}</p>
            </div>
          </div>
          <!-- 名片 -->
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 6"
          >
            <div v-if="nowSession.thirdType == 0">
              {{ `${parsedData.quoteData?.user.name || chatItem.nickName}： ` }}
            </div>
            <div v-else>
              {{ `${chatItem.quotedMsgInfo?.userNick}： ` }}
            </div>
            <div>
              <p v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
                【个人名片】
              </p>
              <p v-else>{{ chatItem.qutamsg }}</p>
            </div>
          </div>
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 69"
          >
            <div v-if="nowSession.thirdType == 0">
              {{ `${parsedData.quoteData?.user.name || chatItem.nickName}： ` }}
            </div>
            <div v-else>
              {{ `${chatItem.quotedMsgInfo?.userNick}： ` }}
            </div>
            <div>
              <p v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
                【文章消息】
              </p>
              <p v-else>{{ chatItem.qutamsg }}</p>
            </div>
          </div>
          <div
            class="qutedata"
            v-else-if="parsedData.quoteData?.messageType == 30"
          >
            <div v-if="chatItem.qutamsg != '该消息可能被删除或撤回'">
              {{ `${parsedData.quoteData?.user.name || chatItem.nickName} ` }}：
            </div>
            <div>
              <p
                v-if="chatItem.qutamsg != '该消息可能被删除或撤回'"
                @click="openHebingMsg('2', chatItem)"
                style="white-space: wrap"
              >
                {{ getMessageSenders }}的聊天记录
              </p>
              <p v-else>{{ chatItem.qutamsg }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped lang="less">
pre {
  white-space: pre-wrap;
  overflow-wrap: break-word; /* 允许长单词换行 */
  // white-space: pre;
}
.self-left {
  position: absolute;
  top: 60%;
  transform: translateY(-60%);
  display: flex;
  align-items: center;

  &.self-left-right {
    top: 60%;
    transform: translateY(-69%);
    left: auto;
    right: -35px;
  }
}
.self-left-left {
  left: -25px;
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
  }
}
:deep(.el-loading-spinner) {
  font-size: 10px; /* 将 30px 替换为你想要的大小 */
}
.chat-item-box {
  width: 100%;
  // margin-top: 12px;
  padding-top: 15px;
  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
  .el-image {
    .el-icon {
      color: #fff;
      animation: rotate 2s linear infinite; /* 持续旋转动画 */
    }
  }

  .chat-item-time {
    width: 100%;
    text-align: center;
    font-size: 12px;
    color: #aaa;
    padding-bottom: 10px;
  }

  .chat-item-revoke {
    width: 100%;
    text-align: center;

    p {
      width: 100%;
      font-size: 14px;
      color: #aaa;
      line-height: 36px;
      padding: 10px 0;

      span {
        color: #3d8af5;
        cursor: pointer;
      }
    }
  }

  .chat-item {
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    width: 100%;
    position: relative;

    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      margin: 6px;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
      }
    }

    .content {
      width: calc(100% - 44px);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: flex-start;

      .content-nick {
        font-size: 14px;
        color: #aaa;
        padding: 6px 0 5px 4px;
        // margin-bottom: 10px;
      }
      .chatItemClass {
        max-width: 60%;
        position: relative;
        // flex-direction: column;
      }
      .chatItemClassRight {
        display: flex;
        align-items: center;
      }
      .content-box {
        border-radius: 10px;
        box-sizing: border-box;
        padding: 12px;
        background-color: #fff;
        overflow: hidden;
        display: inline-block;
        max-width: 100%;
        // margin-top: 6px;
        // width: 100%;
        // position: relative;

        .content-text {
          width: 100%;
          white-space: pre-wrap;
          word-wrap: break-word;
          color: #1a1a1a;
          font-size: 14px;
          line-height: 20px;
          user-select: text;

          .more {
            color: #3d8af5;
            cursor: pointer;
          }
        }

        .content-img {
          width: auto;
          height: auto;
          max-width: 100%;
          max-height: 400px;
          cursor: pointer;
          display: block;
          object-fit: contain;
          :deep(.el-image-viewer__wrapper) {
            top: 5% !important;
            left: 5% !important;
            position: fixed;
            right: 0;
            /* top: 0; */
            width: 90% !important;
            height: 90% !important;
            background: #fff;
            border-radius: 10px;
          }
          :deep(.el-image-viewer__mask) {
            background: transparent;
            opacity: 0;
          }
        }

        .content-video {
          max-width: 100%;
          // display: flex;
          // align-items: center;
          // justify-content: center;
          max-height: 200px;
          // object-fit: cover;
        }
        .content-video1 {
          max-width: 400px;
          max-height: 700px;
          border-radius: 4px;
        }

        .content-file {
          display: flex;
          flex-direction: row-reverse;
          align-items: flex-start;
          justify-content: space-between;
          z-index: 1;

          .content-file-info {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: space-between;
            margin-right: 20px;
            .filename {
              font-size: 15px;
              color: #191919;
              line-height: 20px;
              margin-bottom: 10px;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: break-spaces;
            }

            .filesize {
              font-size: 14px;
              color: #b2b2b2;
            }
          }

          .img-filetype {
            width: 35px;
            height: 46px;
            position: relative;
            cursor: pointer;
            flex-shrink: 0;
            img {
              width: 100%;
              height: 100%;
            }

            .percentage-box {
              width: 100%;
              height: 100%;
              box-sizing: border-box;
              padding-top: 9px;
              padding-left: 1px;
              position: absolute;
              top: 0;
              left: 0;
              background-color: rgba(0, 0, 0, 0.3);

              .percentage-value {
                display: inline-block;
                width: 23px;
                font-size: 12px;
                color: #fff;
                text-align: center;
                line-height: 23px;
                margin-left: -30%;
              }

              .download {
                width: 23px;
                height: 23px;
                color: #b2b2b2;
                position: absolute;
                top: 17px;
                left: 6px;
                cursor: pointer;
              }
            }
          }
        }

        .img-loading {
          position: absolute;
          left: -12px;
          top: 50%;
        }

        .content-voice {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          cursor: pointer;

          .icon-voice {
            width: 16px;
            height: 16px;
          }
          .rotate-180 {
            transform: rotate(180deg);
          }

          .voice-time {
            font-size: 14px;
            line-height: 20px;
            margin-left: 5px;
          }
        }

        .content-card {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          cursor: pointer;

          .card-info {
            display: flex;
            align-items: center;

            .card-avatar {
              width: 48px;
              height: 48px;
              border-radius: 13px;
            }

            .card-info-box {
              width: 200px;
              height: 44px;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              margin-left: 10px;

              .card-nick {
                font-size: 16px;
                color: #191919;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                padding-bottom: 2px;
              }

              .card-id {
                font-size: 12px;
                color: #999;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
            }
          }

          .card-text {
            width: 100%;
            font-size: 14px;
            color: #999;
            border-top: 1px solid #a0a0a82f;
            padding-top: 10px;
            margin-top: 10px;
          }
        }

        .content-article {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          cursor: pointer;

          .article-info {
            display: flex;
            align-items: center;
            justify-content: space-between;

            .article-preview {
              width: 200px;
              height: 48px;
              /* 高度设置为2行的高度，具体数值根据行高调整 */
              font-size: 14px;
              line-height: 24px;
              /* 行高 */
              overflow: hidden;
              text-overflow: ellipsis;
              display: -webkit-box;
              -webkit-line-clamp: 2;
              /* 限制显示的行数为2行 */
              -webkit-box-orient: vertical;
              word-wrap: break-word;
              /* 确保单词在达到指定宽度时换行 */
              white-space: normal;
              /* 确保文本在达到指定宽度时换行 */
            }

            .article-img {
              width: 48px;
              height: 48px;
            }
          }

          .article-userinfo {
            display: flex;
            align-items: center;
            justify-content: flex-start;
            width: 100%;
            border-top: 1px solid #a0a0a82f;
            padding-top: 10px;
            margin-top: 10px;

            .article-userheader {
              width: 16px;
              height: 16px;
              border-radius: 50%;
            }

            .article-username {
              font-size: 14px;
              color: #191919;
              margin-left: 5px;
            }
          }
        }
      }
    }
  }

  .chat-item-right {
    flex-direction: row-reverse;
    // margin-top: 24px;
    // padding-top:24px;

    .avatar {
      margin-top: 0;
    }

    .content {
      align-items: flex-end;
      // flex-direction: row;
      // justify-content: right;
      // align-items: center;
      .content-box {
        background-color: #3d8af5;

        .content-text {
          color: #fff;
        }

        .content-file {
          width: calc(100% + 28px);
          min-width: 200px;
          padding: 12px;
          box-sizing: border-box;
          background-color: #fff;
          margin: -14px;
        }
      }
    }
  }
}
.qutedataObj {
  margin-top: 6px;
  padding: 12px 18px;
  background: #e7e7e7;
  border-radius: 8px;
  font-size: 12px;
  color: #737373;
  max-width: 50%;
}
.qutedata {
  display: flex;
  overflow: hidden;
  align-items: center;
  line-height: 1.5;
  cursor: pointer;
  div {
    max-width: 100%;
    flex-grow: 1;
    pre {
      cursor: pointer;
      line-height: 1.5;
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
.error-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8); /* 可选：添加背景色以提高可读性 */
}
.qutaQuatText {
  p {
    line-height: 1.5;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis; /* 在多行情况下可能不起作用 */
    white-space: pre-wrap; /* 或者根据需要改为 nowrap */
    display: -webkit-box; /* 必须设置以使 -webkit-line-clamp 生效 */
    // width: 95%;
  }
}
.custom-message-box {
  white-space: pre-wrap;
  white-space: break-spaces;
}
:deep(.el-message-box) {
  max-height: 600px !important;
  overflow-y: scroll !important;
}
.videoItem {
  width: 110px;
  // height: 200px;
  position: relative;
  max-height: 180px;
  overflow: hidden;
  cursor: pointer;
  background: #ebebeb;
}
.videoProGress {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.playClass {
  width: 0;
  height: 0;
  border-top: 10px solid transparent; /* 上边框透明 */
  border-bottom: 10px solid transparent; /* 下边框透明 */
  border-left: 15px solid white; /* 左边框为白色，形成三角形 */
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
}
.videoDownClass {
  width: 20px;
  height: 20px;
  position: absolute;
  top: 50%;
  left: 50%;
  margin-left: -10px;
  margin-top: -10px;
  cursor: pointer;
  img {
    width: 100%;
    height: 100%;
    transform: rotate(180deg);
  }
}
.upload-retry-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 10;
  background: rgba(255, 255, 255, 0.8);
  padding: 5px;
  border-radius: 5px;
  margin-bottom: 5px; /* 调整与文件信息的间距 */
  color: #737373;
}

.retry-dot {
  margin-right: 5px; /* 调整图标与文本之间的间距 */
  // color: red; /* 可以根据需要调整颜色 */
}
:deep(.el-dialog__body) {
  display: flex;
  align-items: center;
  justify-content: center;
}
.no-background {
  background: none;
}
.qutavideoItem {
  position: relative;
}
:deep(.el-progress__text) {
  min-width: 0 !important;
  width: 100% !important;
}
.icon-container {
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rotated {
  transform: rotate(180deg);
}
.imgEmpty {
  width: 200px;
  height: 200px;
  background: #cccccc;
}
.userCid {
  padding: 5px 8px;
  background: #ededed;
  border-radius: 3px;
}

.forward-message {
  cursor: pointer;
  width: 260px;
  background: #ffffff;
  // border: 1px solid #e5e5e5;
  border-radius: 4px;
}

.forward-header {
  padding: 6px 0 4px;
  // border-bottom: 1px solid #e5e5e5;
  display: flex;
  align-items: center;
}
.forward-footer {
  border-top: 0.5px solid #f2f2f2;
  padding-top: 10px;
  color: #b2b2b2;
  font-size: 14px;
  margin-top: 5px;
}

.forward-title {
  font-size: 14px;
  color: #191919;
  white-space: nowrap; /* 不换行 */
  overflow: hidden; /* 隐藏超出部分 */
  text-overflow: ellipsis;
  padding-bottom: 2px;
}

.forward-content {
  max-height: 105px;
  overflow: hidden;
  padding-bottom: 5px;
}

.forward-item {
  // display: flex;
  align-items: flex-start;
  justify-content: center;
  // overflow: hidden;
  // margin-bottom: 10px;
}

.forward-item:last-child {
  margin-bottom: 0;
}

.forward-text {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-bottom: 2px;
  color: #B2B2B2;
  font-size: 13px;
  line-height: 1.2;
}

.forward-info {
  display: flex;
  align-items: center;
  width: 100%;
  color: #b2b2b2;
  white-space: wrap;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; /* 限制文本显示为2行 */
  overflow: hidden;
}

.forward-name {
  flex-wrap: wrap;
  align-items: flex-start;
  word-break: break-all;
  padding: 1px 0;
  line-height: 1.3;
  color: #B2B2B2;
  font-size: 13px;
  font-family: PingFang SC;
  font-weight: normal;
  .user-name {
    white-space: nowrap;
    margin-right: 2px;
    display: inline;
  }
  
  .message-text {
    flex: 1;
    min-width: 0;
    word-break: break-all;
    display: inline;
    overflow: hidden;
  }
}
.lineText {
  text-decoration: underline;
}
:deep(.message-link) {
  color: blue;
  text-decoration: underline;
  cursor: pointer;
}
:deep(.message-link:hover) {
  opacity: 0.8;
}
</style>
<style>
.el-message-box__message {
  width: 400px !important;
  max-height: 500px !important;
  overflow-y: scroll !important;
}
.el-message-box__message p {
  white-space: pre-wrap !important;
  white-space: break-spaces !important;
}
/* 全局样式文件 */
.custom-message-box .el-message-box__message {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  cursor: text;
}

/* 优化文本显示 */
.custom-message-box .el-message-box__content {
  white-space: pre-wrap;
  word-break: break-word;
  padding: 10px;
  line-height: 1.4;
}
</style>
