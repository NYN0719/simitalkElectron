<script setup>
import {
  ref,
  computed,
  getCurrentInstance,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import {
  sendMessage,
  updateSessionobj,
} from "@/common/utils/ipcRendererEvents";
import { insertImageChat } from "../common/utils/ipcRender/ipcRenderImg";
import { useChatStore } from "@/store/pinia";
import { uploadFile, uploadImge, shengWangGetToken, useAsyncData } from "@/api";
import { formatBytes, isEmptyObj, formatString } from "@/common/utils";
import base64ToFile from "@/common/utils/base64ToFile";
import { messageIdGenerator } from "@/common/utils/encrypt";
import emojiList from "@/common/utils/emoji";

import { getUserInfo } from "@/store";

import useQuote from "@/hook/useQuote.js";
import useFile from "@/hook/useFile";
import eventBus from "@/common/utils/eventBus";
import {
  updateFileToChatOrGroup,
  getSingleChatById,
} from "@/common/utils/ipcRender/ipcRenderChat";
import CommonAvatarImage from "./commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import { MESSAGE_MAX_LENGTH,LOCALMESSAGE } from "@/constants";
import useI18nPath from "@/hook/useI18n";
import { createMessage } from "@/common/plugins/globalMessage";
import { getState, setState } from "@/store";
import { Check, Warning, CircleClose } from "@element-plus/icons-vue";
import { useAppShortcuts } from "@/composables/useAppShortcuts";
import { polishText } from "@/utils/aiPolishSimple";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { saveImageByBase64, screenshots } = window.api;
const { ipcRenderer } = window.electron;
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
const chatStore = useChatStore();
const { sendQuoteMessage, quoteObj } = useQuote();
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline

// 快捷键管理器
const { resetShortcutState, updateScreenshotShortcut } = useAppShortcuts();

// 检测操作系统
const isMac = ref(true);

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
    if(props.groupDetail?.userWordsState == 1||!props.groupDetail?.groupType){
      return
    }
    // 只有当有实际文件数据时才打开发送窗口，避免清空时触发
    // changFileValue 可能是数组或对象，需要检查是否有实际内容
    const hasFiles = Array.isArray(newValue) ? newValue.length > 0 : (newValue && Object.keys(newValue).length > 0);
    if (hasFiles) {
      file.value = newValue;
      sendFileVisible.value = true;
    }
    // 在这里处理 changFileValue 变化的逻辑
  },
  { deep: true } // 如果需要深度监听对象的变化
);

let isPinYin = false;
const handleCompositionStart = () => {
  isPinYin = true;
};
const handleCompositionEnd = (event) => {
  isPinYin = false;
  if (nowSession.value?.thirdType == 0) return;
  if (event.data == "@") {
    fetchUserInfo(nowSession.value);
    showSuggestions.value = true;
  }
};

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const historyEmoji = computed(() => {
  return ref(chatStore.historyEmoji).value;
});
const reEditChatItem = computed(() => {
  return ref(chatStore.reEditChatItem).value;
});
const sendType = ref(1);
const showSendTips = ref(false);
const EDITOR_SEND_TYPE = "editorSendType";
const EDITOR_SEND_TIPS = "editorSendTipsList";

// 从shortcutSetting加载发送方式配置
const loadSendTypeFromShortcuts = async () => {
  try {
    const shortcutsConfig = await getState("getDefaultShortcuts");
    if (
      shortcutsConfig &&
      shortcutsConfig.shortcuts &&
      shortcutsConfig.shortcuts.sendMessage
    ) {
      const sendMessageKeys = shortcutsConfig.shortcuts.sendMessage.keys;

      // 根据快捷键配置确定发送方式
      if (sendMessageKeys.length === 0) {
        sendType.value = 0; // 按钮发送
      } else if (
        sendMessageKeys.length === 1 &&
        sendMessageKeys[0] === "Enter"
      ) {
        sendType.value = 1; // Enter发送
      } else if (
        sendMessageKeys.length === 2 &&
        (sendMessageKeys.includes("⌘") || sendMessageKeys.includes("Ctrl")) &&
        sendMessageKeys.includes("Enter")
      ) {
        sendType.value = 2; // Ctrl/Cmd + Enter发送
      }

      // 同步到editor的本地存储
      setState(sendType.value, EDITOR_SEND_TYPE);
    } else {
      // 如果没有shortcuts配置，从editor本地配置加载
      const editorSendType = await getState(EDITOR_SEND_TYPE);
      sendType.value = editorSendType == undefined ? 1 : editorSendType;
    }
  } catch (error) {
    console.error("加载发送方式配置失败:", error);
    sendType.value = 1; // 默认值
  }
};

// 监听发送方式变化，同步到shortcutSetting
const syncSendTypeToShortcuts = async (newSendType) => {
  try {
    const shortcutsConfig = (await getState("getDefaultShortcuts")) || {
      shortcuts: {},
    };

    // 根据发送方式更新快捷键配置
    let newKeys = [];
    switch (newSendType) {
      case 0: // 按钮发送
        newKeys = [];
        break;
      case 1: // Enter发送
        newKeys = ["Enter"];
        break;
      case 2: // Ctrl/Cmd + Enter发送
        newKeys = [isMac.value ? "⌘" : "Ctrl", "Enter"];
        break;
    }

    if (!shortcutsConfig.shortcuts.sendMessage) {
      shortcutsConfig.shortcuts.sendMessage = {};
    }

    shortcutsConfig.shortcuts.sendMessage.keys = newKeys;
    shortcutsConfig.shortcuts.sendMessage.conflict = false;
    shortcutsConfig.shortcuts.sendMessage.conflictMsg = "";

    // 保存到shortcuts配置
    setState(shortcutsConfig, "getDefaultShortcuts");
  } catch (error) {
    console.error("同步发送方式到快捷键设置失败:", error);
  }
};

let isInserting = false; // 标志位
let isDeleting = false; // 标志位，指示是否正在删除
let lastCursorPosition = null; // 用于跟踪上次光标位置
const focusShow = ref(false);
// 获取所有文本节点的辅助函数
function getAllTextNodes(editor) {
  const textNodes = [];
  const walker = document.createTreeWalker(
    editor,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );

  let node;
  while ((node = walker.nextNode())) {
    textNodes.push(node);
  }
  return textNodes;
}
function setCursorPosition(editor, targetPosition) {
  const selection = window.getSelection();
  const range = document.createRange();

  try {
    let currentPosition = 0;
    const treeWalker = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (node) => {
          if (node.nodeType === Node.TEXT_NODE || node.nodeName === "BR") {
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_SKIP;
        },
      }
    );

    let currentNode;
    let found = false;

    while ((currentNode = treeWalker.nextNode())) {
      const nodeLength =
        currentNode.nodeType === Node.TEXT_NODE ? currentNode.length : 1;

      if (currentPosition + nodeLength >= targetPosition) {
        if (currentNode.nodeType === Node.TEXT_NODE) {
          range.setStart(currentNode, targetPosition - currentPosition);
        } else {
          // BR节点情况
          range.setStartAfter(currentNode);
        }
        found = true;
        break;
      }
      currentPosition += nodeLength;
    }
    // 如果没找到合适位置，设置到最后
    if (!found && editor.lastChild) {
      range.setStartAfter(editor.lastChild);
    }
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);

    // 确保编辑器获得焦点
    editor.focus();
  } catch (error) {
    console.error("设置光标位置失败:", error);
  }
}

// 监听函数
watch(
  () => chatStore.callListArr.length,
  (newLength, oldLength) => {
    if (newLength < oldLength) {
      isDeleting = true;
    } else {
      isDeleting = false;
    }

    if (!isInserting && !isDeleting) {
      isInserting = true;
      const lastUserNick = chatStore.callListArr[newLength - 1]?.userNick;
      const editor = document.querySelector('[contenteditable="true"]');

      if (!editor || !lastUserNick) {
        isInserting = false;
        return;
      }

      const content = editor.innerText || "";
      const insertContent = lastUserNick + " ";

      // 使用lastLineCursor.value和lastCursorPosition1.value来定位插入位置
      const lines = content.split("\n");
      let insertPosition = 0;
      const targetLine = Math.min(lastLineCursor.value, lines.length);

      // 计算到目标行的位置
      for (let i = 0; i < targetLine - 1; i++) {
        insertPosition += lines[i].length + 1;
      }

      // 在当前行添加光标位置
      if (targetLine > 0 && lines[targetLine - 1]) {
        insertPosition += Math.min(
          lastCursorPosition1.value,
          lines[targetLine - 1].length
        );
      }
      // 使用 DOM 操作而不是直接修改 innerHTML，以保持撤销历史
      // 先设置光标到插入位置
      setCursorPosition(editor, insertPosition);
      
      // 使用 insertText 命令插入文本，这样可以保持撤销历史
      document.execCommand('insertText', false, insertContent);
      
      // 确保DOM更新后保存光标位置
      nextTick(() => {
        // 计算新的光标位置（在插入的内容之后）
        const finalPosition = insertPosition + insertContent.length;
        
        // 保存新的光标位置，以便下次插入时使用
        lastCursorPosition1.value =
          finalPosition -
          (lines.slice(0, targetLine - 1).join("\n").length +
            (targetLine > 1 ? targetLine - 1 : 0));

        // 确保编辑器获得焦点
        editor.focus();
      });

      isInserting = false;
    }
  }
);
const lastCursorPosition1 = ref(0);
const lastLineCursor = ref(0);
const fouceBlurNum = () => {
  // 在失焦时立即捕获当前会话信息和编辑器内容
  // 这样即使延迟执行,也能保存到正确的会话
  const currentSession = {
    thirdID: nowSession.value.thirdID,
    thirdType: nowSession.value.thirdType
  };
  
  if (!editor.value) return;
  
  const innerHTML = editor.value.innerHTML.trim();
  const innerText = editor.value.innerText.trim();
  const cleanText = innerText.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  const hasImages = editor.value.getElementsByTagName("img").length > 0;
  const currentQuoteObj = { ...quoteObj.value };
  const currentCallListArr = [...chatStore.callListArr];
  
  // 延迟更新草稿,让点击事件有足够时间完成
  // 使用捕获的数据而不是当前的 nowSession
  setTimeout(() => {
    // 如果既没有文本内容也没有图片,删除草稿
    if (!cleanText && !hasImages) {
      chatStore.delSessionDraft({
        thirdID: currentSession.thirdID,
        thirdType: currentSession.thirdType,
      });
      return;
    }
    
    // 检查是否只包含空的 div 或 br 标签
    const isEmptyDivs = innerHTML === "<div></div>" || 
                       innerHTML === "<div><br></div>" || 
                       innerHTML === "<br>" ||
                       innerHTML === "<div><br></div><div></div>" ||
                       innerHTML === "<div></div><div></div>";
    
    if (isEmptyDivs) {
      chatStore.delSessionDraft({
        thirdID: currentSession.thirdID,
        thirdType: currentSession.thirdType,
      });
      return;
    }
    
    // 检查引用对象是否为空
    if (!cleanText && !hasImages && isEmptyObj(currentQuoteObj)) {
      chatStore.delSessionDraft({
        thirdID: currentSession.thirdID,
        thirdType: currentSession.thirdType,
      });
      return;
    }
    
    // 保存草稿到捕获的会话
    chatStore.updateSessionDraft({
      thirdID: currentSession.thirdID,
      thirdType: currentSession.thirdType,
      content: innerHTML,
      quoteObj: currentQuoteObj,
      callListArr: currentCallListArr,
      time: Date.now(),
    });
  }, 200);
  
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const container = range.startContainer;

    // 获取编辑器元素
    const editorElement = document.querySelector('[contenteditable="true"]');

    // 计算光标之前的所有文本
    let textBeforeCursor = "";
    const treeWalker = document.createTreeWalker(
      editorElement,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      null,
      false
    );

    let currentNode;
    let found = false;

    while ((currentNode = treeWalker.nextNode()) && !found) {
      if (currentNode === container) {
        textBeforeCursor += currentNode.textContent.substring(
          0,
          range.startOffset
        );
        found = true;
      } else if (currentNode.nodeType === Node.TEXT_NODE) {
        textBeforeCursor += currentNode.textContent;
      } else if (currentNode.nodeName === "BR") {
        textBeforeCursor += "\n";
      }
    }

    // 计算行号
    const lines = textBeforeCursor.split("\n");
    lastLineCursor.value = lines.length;

    // 计算当前行的光标位置
    const currentLineContent = lines[lines.length - 1] || "";
    lastCursorPosition1.value = currentLineContent.length;
  }
};
const handleEditorClick = () => {
  const editor = document.querySelector('[contenteditable="true"]');
  editor.focus();
};
function insertAtLine(content, lineNumber, insertContent) {
  // 基础检查
  if (!content)
    return {
      newContent: insertContent,
      insertPosition: 0,
    };

  const lines = content.split("\n");
  let position = 0;

  // 确保行号有效
  const targetLine = Math.max(0, Math.min(lineNumber, lines.length));

  for (let i = 0; i < targetLine; i++) {
    position += lines[i].length + 1;
  }

  return {
    newContent:
      content.slice(0, position) + insertContent + content.slice(position),
    insertPosition: position,
  };
}
function getLineNumber(node) {
  let line = 0;
  let currentNode = node;

  if (
    currentNode.nodeType === Node.ELEMENT_NODE &&
    currentNode.tagName === "DIV"
  ) {
    let sibling = currentNode.previousSibling;
    while (sibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE) {
        if (sibling.tagName === "DIV") {
          // line++;
        } else if (sibling.tagName === "BR") {
          line++;
        }
      }
      sibling = sibling.previousSibling;
    }

    const childNodes = currentNode.childNodes;
    for (let i = 0; i < childNodes.length; i++) {
      const child = childNodes[i];
      if (child.nodeType === Node.ELEMENT_NODE && child.tagName === "BR") {
        line++;
      }
    }

    if (currentNode.textContent.trim() !== "") {
      line++;
    }
  }
  return line;
}

const editor = ref(null);
const editorScrollContainer = ref(null);
const setContextMenu = ref({
  show: false,
  x: 0,
  y: 0,
});
const hasClipboardContent = ref(false); // 用于跟踪剪贴板是否有内容
// 检查剪贴板内容
const checkClipboard = async () => {
  const clipboardIText = window.api.clipboard.readText();
  const clipboardImg = window.api.clipboard.readImage();
  if (clipboardIText || clipboardImg) {
    hasClipboardContent.value = true;
  } else {
    hasClipboardContent.value = false;
  }
};
// 处理右键菜单
const showMenu = async (event) => {
  event.preventDefault();
  const editorRect = editor.value.getBoundingClientRect();
  try {
    await checkClipboard(); // 等待剪贴板检查完成
  } catch (error) {
    console.error("检查剪贴板失败:", error);
    hasClipboardContent.value = false;
  }
  setContextMenu.value = {
    show: true,
    x: event.clientX - editorRect.left,
    y: event.clientY - editorRect.top - 25,
    hasContent: hasClipboardContent.value,
  };
};

// 处理粘贴操作
const handleContextPaste = async () => {
  const editor = document.querySelector('[contenteditable="true"]');
  editor.focus();
  window.electron.ipcRenderer.send("trigger-paste");
};

// 关闭右键菜单
const closeContextMenu = () => {
  setContextMenu.value.show = false;
};

// 添加和移除全局点击事件监听
onMounted(async () => {
  document.addEventListener("click", closeContextMenu);
  getDraft();
  // 获取系统信息
  try {
    const systemInfo = await ipcRenderer.invoke("get-system-info");
    isMac.value = systemInfo.osName === "macOS";
  } catch (error) {
    console.error("获取系统信息失败:", error);
    // 如果获取失败，使用 navigator 作为备选
    isMac.value = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
    console.log("使用备选方法检测系统:", {
      platform: navigator.platform,
      isMac: isMac.value,
    });
  }

  loadSendTypeFromShortcuts();
  loadScreenshotShortcut();

  // 监听shortcutSetting配置变化
  let lastShortcutsConfig = null;
  const checkShortcutsConfigChange = async () => {
    try {
      const currentConfig = await getState("getDefaultShortcuts");
      const currentConfigStr = JSON.stringify(
        currentConfig?.shortcuts?.sendMessage
      );
      const lastConfigStr = JSON.stringify(
        lastShortcutsConfig?.shortcuts?.sendMessage
      );

      if (currentConfigStr !== lastConfigStr && currentConfig) {
        lastShortcutsConfig = currentConfig;
        await loadSendTypeFromShortcuts();
      }

      // 检查截图快捷键是否变化
      const currentScreenshotStr = JSON.stringify(
        currentConfig?.shortcuts?.screenshot
      );
      const lastScreenshotStr = JSON.stringify(
        lastShortcutsConfig?.shortcuts?.screenshot
      );

      if (currentScreenshotStr !== lastScreenshotStr && currentConfig) {
        await loadScreenshotShortcut();
        // 同时更新快捷键管理器中的截图快捷键缓存
        try {
          await updateScreenshotShortcut();
        } catch (error) {
          console.error("更新截图快捷键缓存失败:", error);
        }
      }
    } catch (error) {
      console.error("检查shortcuts配置变化失败:", error);
    }
  };

  // 每500ms检查一次配置变化
  const shortcutsCheckInterval = setInterval(checkShortcutsConfigChange, 500);

  // 存储定时器引用，以便在组件卸载时清除
  window.editorShortcutsCheckInterval = shortcutsCheckInterval;

  getState(EDITOR_SEND_TIPS).then(async (value) => {
    const userInfo = await getUserInfo();
    if (!value || !Array.isArray(value) || !value.includes(userInfo.id)) {
      showSendTips.value = true;
      let list = value;
      if (!list || !Array.isArray(list)) {
        list = [];
      }
      list.push(userInfo.id);
      setState(list, EDITOR_SEND_TIPS);
    }
    setTimeout(() => {
      showSendTips.value = false;
    }, 5000);
  });
});

// 组件卸载时清理资源
onBeforeUnmount(() => {
  // 清除定时器
  if (window.editorShortcutsCheckInterval) {
    clearInterval(window.editorShortcutsCheckInterval);
    delete window.editorShortcutsCheckInterval;
  }
  // 移除事件监听器
  document.removeEventListener("click", closeContextMenu);
  document.removeEventListener('keydown', handleUserListKeydown, true);
});

const handlePaste = (event) => {
  event.preventDefault();
  const items = (event.clipboardData || window.clipboardData).items;

  // 检查是否有富文本内容
  const hasHtml = event.clipboardData.getData("text/html");
  const hasText = event.clipboardData.getData("text/plain");

  if (hasHtml) {
    // 如果是 Word 内容，优先使用纯文本
    if (hasText) {
      insertTextAtCaret(hasText);
      nextTick(() => scrollToCursor());
      return;
    }
  }

  for (let item of items) {
    // 检查是否为文件类型
    if (item.type.indexOf("application") !== -1) {
      insertTextAtCaret("");
      nextTick(() => scrollToCursor());
      hasClipboardContent.value = false;
      return;
    } else if (item.type.indexOf("image") !== -1) {
      const file = item.getAsFile();
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.createElement("img");
        img.src = event.target.result;
        img.setAttribute(
          "style",
          "max-width: 30%; height: auto; display: block; margin: 4px 0;"
        );
        insertNodeAtCaret(img);
        nextTick(() => scrollToCursor());
      };
      reader.readAsDataURL(file);
    } else if (item.kind === "string") {
      if (item.type === "text/plain") {
        item.getAsString((text) => {
          insertTextAtCaret(text);
          nextTick(() => scrollToCursor());
        });
      }
    }
  }
};
const scrollToBottom = () => {
  if (editorScrollContainer.value) {
    editorScrollContainer.value.scrollTop = editorScrollContainer.value.scrollHeight;
  }
};

// 滚动到光标位置
const scrollToCursor = () => {
  if (!editor.value || !editorScrollContainer.value) return;
  
  const selection = window.getSelection();
  if (!selection.rangeCount) return;
  
  // 直接使用 Range 的 getBoundingClientRect 方法获取光标位置
  // 这种方法不会修改 DOM,因此不会影响撤销历史
  const range = selection.getRangeAt(0);
  const rangeRect = range.getBoundingClientRect();
  const containerRect = editorScrollContainer.value.getBoundingClientRect();
  
  // 计算光标在滚动容器中的绝对位置
  const cursorTopInContainer = rangeRect.top - containerRect.top + editorScrollContainer.value.scrollTop;
  const cursorBottomInContainer = cursorTopInContainer + rangeRect.height;
  
  // 获取滚动容器的可视区域
  const viewTop = editorScrollContainer.value.scrollTop;
  const viewBottom = viewTop + editorScrollContainer.value.clientHeight;
  
  // 判断是否需要滚动
  const margin = 20; // 边距
  
  if (cursorBottomInContainer > viewBottom - margin) {
    // 光标在可视区域下方，向下滚动
    const newScrollTop = cursorBottomInContainer - editorScrollContainer.value.clientHeight + margin;
    editorScrollContainer.value.scrollTop = Math.min(newScrollTop, editorScrollContainer.value.scrollHeight - editorScrollContainer.value.clientHeight);
  } else if (cursorTopInContainer < viewTop + margin) {
    // 光标在可视区域上方，向上滚动
    const newScrollTop = cursorTopInContainer - margin;
    editorScrollContainer.value.scrollTop = Math.max(newScrollTop, 0);
  }
};
const insertNodeAtCaret = (node) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    // const range = sel.getRangeAt(0);
    // range.deleteContents();
    // range.insertNode(node);
    // range.collapse(false);
    // sel.removeAllRanges();
    // sel.addRange(range);
    document.execCommand('insertHTML', false, node.outerHTML);
  }
};

const insertTextAtCaret = (text) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    // 使用 execCommand 插入文本,这样浏览器会自动保存撤销历史
    // 支持 Cmd+Z/Ctrl+Z 撤销操作
    document.execCommand('insertText', false, text);
  }
};
const sendContent = async (nowSession) => {
  let isFirend = true
  // 获取所有图片元素和文本内容
  eventBus.emit("scrollToBottom");
  const images = editor.value.getElementsByTagName("img");
  const hasImages = images.length > 0;
  const textContent = editor.value.innerText.trim();

  // 保存内容的副本
  const imageElements = Array.from(images);
  const savedTextContent = textContent;

  // 检查是否有实际内容（文本或图片）
  // 移除零宽度空格和其他不可见字符
  const cleanTextContent = savedTextContent.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  
  if (!cleanTextContent && !hasImages) {
    // 如果既没有文本内容也没有图片，不发送消息
    return false;
  }

  // 立即清空编辑器并重新获得焦点
  editor.value.innerHTML = "";
  editor.value.focus();

  // 清理状态

  chatStore.setQuoteContent({});
  chatStore.delSessionDraft({
    thirdID: nowSession.thirdID,
    thirdType: nowSession.thirdType,
  });
  chatStore.updateUnreadInfo({
    unreadNewMsg: "",
    unreadNewMsgCount: 0,
  });

  // 先处理文本消息 - 只有当有实际文字内容时才发送
  if (cleanTextContent) {
    const clientMessageId = messageIdGenerator();
    if (cleanTextContent.length > MESSAGE_MAX_LENGTH) {
      $message.error(getI18nPath("messageTooLong"));
      return false;
    }

    if (
      quoteObj.value.clientMsgID &&
      quoteObj.value.msgState != 4 &&
      quoteObj.value.msgType != 9
    ) {
      // 发送引用消息
      await sendQuoteMessage(
        nowSession,
        { type: "text", content: cleanTextContent },
        {
          callIdList: chatStore.callListArr.map((item) => item.userId),
          callNameList: chatStore.callListArr.map((item) => item.userNick),
        }
      );
      quoteObj.value = {}; // 清空引用
    } else {
      const sendData = {
        messageType: 0,
        chartType: nowSession.thirdType,
        msgContent: cleanTextContent,
        groupId: nowSession.thirdID,
        targetID: nowSession.thirdID,
        disturbSetting: nowSession.disturbSetting,
        isTop: nowSession.isTop,
        msgState: isFirend?2:3,
        messageBody: {
          clientMessageId,
          callIdList: chatStore.callListArr.map((item) => item.userId),
          callNameList: chatStore.callListArr.map((item) => item.userNick),
        },
      };
      await sendMessage(sendData);
      _stat.push(
        "sendMessage",
        `${nowSession.thirdType == 1 ? "group" : "friend"}_${nowSession.thirdID}`
      );
      
      // eventBus.emit("scrollToBottom");
    }
  }

  // 并行处理所有图片消息
  if (hasImages) {
    try {
      const imagePromises = imageElements.map(async (imageElement) => {
        const clientMessageId = messageIdGenerator();
        const imageContent = imageElement.outerHTML;

        try {
          const saveData = await saveImageByBase64(imageContent);

          if (saveData.success) {
            // 先插入本地图片
            const localSendData = {
              messageType: 1,
              chartType: nowSession.thirdType,
              targetID: nowSession.thirdID,
              disturbSetting: nowSession.disturbSetting,
              isTop: nowSession.isTop,
              messageBody: {
                clientMessageId,
                localUrl: saveData.filePath,
                isDownloadBigImage: 1,
              },
            };
            await insertImageChat(localSendData);

            // 上传图片到服务器
            const imgfile = base64ToFile(imageElement.src, "chatImage.png");
            const userUploadIOSFileObj = await uploadImge(imgfile);

            if (userUploadIOSFileObj.resultCode === "200") {
              const serverSendData = {
                messageType: 1,
                chartType: nowSession.thirdType,
                targetID: nowSession.thirdID,
                localUrl: saveData.filePath,
                messageBody: {
                  clientMessageId,
                  smallImageUrl: userUploadIOSFileObj.content.fileThumbnailUrl,
                  smallImageWide:
                    userUploadIOSFileObj.content.thumbnailFileWidth,
                  smallImageHeight:
                    userUploadIOSFileObj.content.thumbnailFileHeight,
                  imageUrl: userUploadIOSFileObj.content.fileUrl,
                  imageWide: userUploadIOSFileObj.content.fileWidth,
                  imageHeight: userUploadIOSFileObj.content.fileHeight,
                  imageSuffix: userUploadIOSFileObj.content.fileSuffix,
                  isDownloadBigImage: 1,
                },
              };
              await sendMessage(serverSendData);
            } else {
              $message.error(getI18nPath("uploadImageFailTips"));
            }
          }
        } catch (error) {
          console.error("处理图片时发生错误:", error);
          // 更新消息状态为发送失败
          const updateData = {
            messageType: 1,
            chartType: nowSession.thirdType,
            targetID: nowSession.thirdID,
            clientMsgID: clientMessageId,
            msgState: 3,
          };
          await updateFileToChatOrGroup(updateData);
          // $message.error("图片处理失败");
        }
      });

      // 等待所有图片处理完成
      await Promise.all(imagePromises);
    } catch (error) {
      console.error("批量处理图片时发生错误:", error);
      $message.error(getI18nPath("batchImageFailTips"));
    }
  }
  chatStore.clearCallListArr();

  // 重置快捷键状态，确保后续快捷键能正常工作
  try {
    resetShortcutState();
  } catch (error) {
    console.error("重置快捷键状态失败:", error);
  }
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
  // 如果用户列表显示中，Enter 键由 handleUserListKeydown 处理
  if (showSuggestions.value && event.key === "Enter") {
    return; // 不在这里处理，让 handleUserListKeydown 处理
  }
  
  // console.log(event);
  if(event.key.toLowerCase() === 'z' && (event.metaKey || event.ctrlKey)){
    setTimeout(() => {
      scrollToCursor();  
    }, 200);
    
  }
  // 只处理 Enter 键
  if (event.key !== "Enter") return;

  // 处理换行的情况
  const shouldLineBreak = event.key === "Enter" && (
    event.shiftKey || // Shift+Enter 总是换行
    (sendType.value === 0) || // 按钮发送模式，Enter 换行
    (sendType.value === 1 && (event.metaKey || event.ctrlKey)) || // Enter发送模式，Cmd/Ctrl+Enter 换行
    (sendType.value === 2 && !event.metaKey && !event.ctrlKey) // Cmd+Enter发送模式，单独Enter 换行
  );

  if (shouldLineBreak) {
    event.preventDefault();
    
    // 使用更简单可靠的方法：直接插入换行符
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    
    // 删除选中的内容（如果有）
    range.deleteContents();
    
    // 创建换行元素
    const br = document.createElement("br");
    range.insertNode(br);
    
    // 在换行符后面插入一个零宽度空格，确保光标可见
    const textNode = document.createTextNode('\u200B'); // 零宽度空格
    range.setStartAfter(br);
    range.insertNode(textNode);
    
    // 设置光标位置到零宽度空格之后
    range.setStartAfter(textNode);
    range.collapse(true);
    
    // 更新选择
    selection.removeAllRanges();
    selection.addRange(range);
    
    // 换行后滚动到光标位置
    // 使用 requestAnimationFrame 确保 DOM 更新完成后再滚动
    requestAnimationFrame(() => {
      scrollToCursor();
    });
  } else if (event.key === "Enter") {
    // 处理发送消息的情况
    const shouldSendMessage = (
      (sendType.value === 1 && !event.metaKey && !event.ctrlKey) || // Enter发送模式，单独Enter发送
      (sendType.value === 2 && (event.metaKey || event.ctrlKey)) // Cmd+Enter发送模式，Cmd/Ctrl+Enter发送
    );

    if (!shouldSendMessage) return;

    // 对于 Ctrl+Enter 或 Cmd+Enter 强制发送，即使在拼音输入状态
    const isForceShortcut =
      (isMac.value && event.metaKey) || (!isMac.value && event.ctrlKey);

    if (!isPinYin || (sendType.value === 2 && isForceShortcut)) {
      // 如果是强制快捷键，先重置拼音状态
      if (isPinYin && isForceShortcut) {
        console.log("强制发送消息，重置拼音状态");
        isPinYin = false;
      }

      // 检查是否有实际内容
      const textContent = editor.value.innerText.trim();
      // 移除零宽度空格和其他不可见字符
      const cleanTextContent = textContent.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
      const images = editor.value.getElementsByTagName("img");
      const hasImages = images.length > 0;
      
      
      if (!cleanTextContent && !hasImages) {
        // 如果既没有文本内容也没有图片，不发送消息
        return;
      }

      // 阻止默认行为
      event.preventDefault();
      sendContent(nowSession.value);
    } else {
      console.log("拼音输入中，不发送消息");
    }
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
  () => reEditChatItem.value,
  async (newValue) => {
    if (newValue) {
      chatStore.setReEditChatItem(null);

      let isJSON = false,
        jsonData = null;
      try {
        jsonData = JSON.parse(newValue.msgContent);
        isJSON = typeof jsonData === "object" && jsonData !== null;
      } catch (e) {
        isJSON = false;
      }
      if (!isJSON) {
        editor.value.innerHTML = newValue.msgContent;
      } else {
        editor.value.innerHTML = jsonData.text;
        const quoteData = await getSingleChatById({
          thirdType: nowSession.value.thirdType,
          thirdID: nowSession.value.thirdID,
          msgId: jsonData.quoteData._id,
        });
        if (quoteData && quoteData.clientMsgID) {
          chatStore.setQuoteContent(quoteData);
        }
      }
      setFocusToEnd();
      
      // 重新编辑后滚动到光标位置
      nextTick(() => {
        scrollToCursor();
      });
    }
  },
  { immediate: true } // 立即执行
);
watch(
  () => nowSession.value,
  async (newText, oldValue) => {
    // chatStore.setQuoteContent({});
    if (newText.thirdType == 1 && !chatStore.nowGroup?.id) {
      // props.groupDetail.groupType = false;
    }
    if (!editor.value) {
      return; // 退出函数，避免后续代码执行
    }
    if (newText.thirdID != oldValue.thirdID) {
      editor.value.innerHTML = "";
      
      chatStore.setQuoteContent({});
      quoteObj.value = {};
      chatStore.clearCallListArr();
      editor.value.focus();
    }
  },
  {
    flush:'post'
  }
);

// 监听发送方式变化，同步到shortcutSetting
watch(sendType, (newValue, oldValue) => {
  if (newValue !== oldValue) {
    syncSendTypeToShortcuts(newValue);
  }
});

// 发送方式显示文本
const sendTypeDisplayText = computed(() => {
  return {
    enter: isMac.value ? "↵" : "Enter",
    ctrlEnter: isMac.value ? "⌘ + ↵" : "Ctrl + Enter",
    button: getI18nPath("buttonSend"),
  };
});

// 截图快捷键显示文本
const screenshotShortcutText = ref("");

// 加载截图快捷键配置
const loadScreenshotShortcut = async () => {
  try {
    const shortcutsConfig = await getState("getDefaultShortcuts");
    if (
      shortcutsConfig &&
      shortcutsConfig.shortcuts &&
      shortcutsConfig.shortcuts.screenshot &&
      shortcutsConfig.shortcuts.screenshot.keys &&
      shortcutsConfig.shortcuts.screenshot.keys.length > 0
    ) {
      const keys = shortcutsConfig.shortcuts.screenshot.keys;
      // 转换按键显示格式
      const displayKeys = keys.map((key) => {
        switch (key) {
          case "⌘":
          case "Cmd":
            return isMac.value ? "⌘" : "Win";
          case "Ctrl":
          case "Control":
            return isMac.value ? "Control" : "Ctrl";
          case "⌥":
          case "Alt":
            return isMac.value ? "⌥" : "Alt";
          case "Shift":
            return "Shift";
          case "↵":
          case "Enter":
            return isMac.value ? "↵" : "Enter";
          default:
            return key;
        }
      });

      const shortcutDisplay = displayKeys.join(" + ");
      const baseText = isMac.value
        ? getI18nPath("screenShotMac")
        : getI18nPath("screenShotWin");
      screenshotShortcutText.value = `${baseText} (${shortcutDisplay})`;
    } else {
      // 如果没有设置快捷键，显示默认文本
      screenshotShortcutText.value = isMac.value
        ? getI18nPath("screenShotMac")
        : getI18nPath("screenShotWin");
    }
  } catch (error) {
    console.error("加载截图快捷键配置失败:", error);
    screenshotShortcutText.value = isMac.value
      ? getI18nPath("screenShotMac")
      : getI18nPath("screenShotWin");
  }
};

// 切换发送方式
const changeSendType = (type) => {
  const newType = parseInt(type);
  sendType.value = newType; // 这会触发watch，自动调用syncSendTypeToShortcuts
  setState(newType, EDITOR_SEND_TYPE);
};
// watch(
//   () => props.groupDetail.groupCurrenPersonNum,
//   (newLength) => {
//     if (newLength) {
//       fetchUserInfo();
//       // 在这里可以执行其他逻辑，比如触发某个事件或更新状态
//     }
//   }
// );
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
    // editor.value.appendChild(img);
    editor.value.focus();
    document.execCommand("insertHTML",false,img.outerHTML)
    setTimeout(() => {
      editor.value.focus();  
    }, 800);
    
    updateDraft();
  }
});


// 删除引用
const delQute = async () => {
  quoteObj.value = {};
  chatStore.setQuoteContent({});
};
const parsedData = computed(() => {
  try {
    if (quoteObj.value?.msgType === 25) {
      const data = JSON.parse(quoteObj.value?.msgContent);
      // 先替换 *\n 为 ''
      data.text = data.text.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
      return data; // 返回处理后的数据
    }
    // 如果 msgType 不是 25，返回原始对象
    return quoteObj.value;
  } catch (e) {
    return quoteObj.value; // 返回原始对象以防解析失败
  }
});

const handleDragOver = (event) => {
  // 可以在这里添加一些样式来指示可以放置文件
};
const showSuggestions = ref(false);
const userSearchKey = ref("");
const selectedUserIndex = ref(0); // 当前选中的用户索引

const handleInput = (event) => {
  // 检查当前会话是否允许提及
  if (nowSession.value.thirdType === 0) return;

  // 清空搜索关键词
  userSearchKey.value = "";

  // 获取编辑器内容
  const content = editor.value.innerText;
  const lastAtIndex = content.lastIndexOf("@");

  // 检查是否为空内容：移除所有不可见字符后是否为空
  const cleanContent = content.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  
  if (cleanContent === "") {
    chatStore.clearCallListArr();
    showSuggestions.value = false; // 隐藏建议框
    return;
  }

  // 检查是否是删除操作
  if (
    event.inputType === "deleteContentBackward" ||
    event.inputType === "deleteByCut"
  ) {
    isDeleting = true; // 设置标志位为 true
    let newCallList = [];
    for (var i = 0; i < chatStore.callListArr.length; i++) {
      const item = chatStore.callListArr[i];
      const content = editor.value.innerText; // 获取当前输入框内容
      if (content.includes(item.userNick)) {
        newCallList.push(item);
      } else {
        // 如果不包含该用户昵称，删除该用户
        chatStore.removeCallItem(item.userId); // 从 Pinia Store 中删除用户
      }
    }
    chatStore.callListArr = newCallList; // 更新 callList
    showSuggestions.value = false; // 不显示建议框
    return;
  }

  // 只在输入"@"时显示建议框
  if (event.data === "@" && !isPinYin) {
    showSuggestions.value = true; // 显示建议框
    selectedUserIndex.value = 0; // 重置选中索引
    fetchUserInfo(nowSession.value);
    // 检查是否已经有连续的@@，如果有则不再触发
    // const lastTwoChars = content.slice(-2);
    // if (lastTwoChars !== "@@") {

    //   focusShow.value = false;
    // }
  } else {
    showSuggestions.value = false; // 如果不是"@"，则隐藏建议
  }
};
const selectPerson = (item) => {
  if (item.notActive == 1) return createMessage(getI18nPath("notActive"));
  isDeleting = false; // 设置标志位为 true
  const newCallItem = {
    userNick: item.userNick,
    userId: item.userId, // 假设 senderID 是 userId
  };

  // 将选中的用户添加到 callList
  // callList.push(newCallItem);
  //
  chatStore.setAddCallItem(newCallItem);
  showSuggestions.value = false;
  selectedUserIndex.value = 0; // 重置选中索引
};

// 处理键盘上下箭头选择用户
const handleUserListKeydown = (event) => {
  if (!showSuggestions.value) return;
  
  const userList = filteredUserList.value;
  if (userList.length === 0) return;
  
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    event.stopPropagation();
    selectedUserIndex.value = (selectedUserIndex.value + 1) % userList.length;
    scrollToSelectedUser();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    event.stopPropagation();
    selectedUserIndex.value = selectedUserIndex.value === 0 
      ? userList.length - 1 
      : selectedUserIndex.value - 1;
    scrollToSelectedUser();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    event.stopPropagation();
    const selectedUser = userList[selectedUserIndex.value];
    if (selectedUser) {
      selectPerson(selectedUser);
    }
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    showSuggestions.value = false;
    selectedUserIndex.value = 0;
  }
};

// 滚动到选中的用户
const scrollToSelectedUser = () => {
  if (!virtualScrollContainer.value) return;
  
  const selectedTop = selectedUserIndex.value * itemHeight;
  const containerScrollTop = virtualScrollContainer.value.scrollTop;
  const containerHeight = virtualScrollContainer.value.clientHeight;
  
  // 如果选中项在可视区域上方
  if (selectedTop < containerScrollTop) {
    virtualScrollContainer.value.scrollTop = selectedTop;
  }
  // 如果选中项在可视区域下方
  else if (selectedTop + itemHeight > containerScrollTop + containerHeight) {
    virtualScrollContainer.value.scrollTop = selectedTop + itemHeight - containerHeight;
  }
};
const userInfo = ref({});
const groupUserList = ref([]);
const userListloading = ref(false);

// 虚拟滚动相关状态
const virtualScrollContainer = ref(null);
const itemHeight = 50; // 每个用户项的高度
const containerHeight = 300; // 容器高度
const visibleCount = Math.ceil(containerHeight / itemHeight); // 可见项目数量
const scrollTop = ref(0);
const startIndex = ref(0);
const endIndex = ref(visibleCount);
// 获取@用户列表
const fetchUserInfo = async (session) => {
  userListloading.value = true;
  groupUserList.value = [];
  userInfo.value = await getUserInfo(); // 获取用户信息
  try {
    // 首先尝试从本地数据库获取
    // console.time('获取')
    const currentGroupUserList = await ipcRenderer.invoke(
      "getGroupAllUsersByGroupId",
      session.thirdID
    );
    // console.timeEnd('获取')
    if (currentGroupUserList.length > 0) {
      // 如果本地有数据，直接使用
      groupUserList.value = currentGroupUserList;
    } else {
      // 如果本地没有数据，从服务器获取
     
      const data = await useAsyncData("getGroupInfo", {
        userId: userInfo.value.id,
        groupId: session.thirdID,
        isSort: 1,
      });
      
      if (Number(data.resultCode) === '200' && nowSession.value.thirdID === session.thirdID) {
        groupUserList.value = data.content?.groupInfo.userList || [];
      }
    }
  } catch (error) {
    console.error("Error fetching user info:", error);
    // 这里可以添加更多的错误处理逻辑
  } finally {
    userListloading.value = false; // 无论成功或失败都重置加载状态
  }
};
// fetchUserInfo(nowSession.value);
const filteredUserList = computed(() => {
  // 过滤用户列表
  const filteredList = groupUserList.value.filter((item) => {
    // 确保userInfo.value.id存在
    const currentUserId = userInfo.value?.id;
    
    // 首先过滤掉当前用户自己
    if (currentUserId === item.userId) {
      return false;
    }
    
    // 确保userMarkName和userNick存在且是字符串
    const userMarkName = item.userMarkName || '';
    const userNick = item.userNick || '';
    const userName = item.userName || '';
    const searchKey = userSearchKey.value.toLowerCase();
    
    // 如果没有搜索关键词，显示所有用户（除了自己）
    if (!searchKey) {
      return true;
    }
    
    // 如果有搜索关键词，匹配用户名、昵称或备注名
    return (
      userMarkName.toLowerCase().includes(searchKey) ||
      userNick.toLowerCase().includes(searchKey) || 
      userName.toLowerCase().includes(searchKey)
    );
  });
// 检查当前用户是否是群主或群管理员
const currentUserId = userInfo.value?.id;
const isGroupOwner = groupUserList.value.find(
  user => user.userId === currentUserId
)?.isGroupMaster == 1;
// 检查当前用户是否是群管理员（isDeputyGroupMaster === 1）
const isGroupAdmin = groupUserList.value.find(
  user => user.userId === currentUserId
)?.isDeputyGroupMaster == 1;
  // 如果是群主或群管理员，添加"所有人"选项
  if (isGroupOwner || isGroupAdmin) {
    // 如果是群主或群管理员，推入"所有人"选项到数组的第一项
    filteredList.unshift({
      userHeadUrl:
        "https://dcdn.simitalk.com/n/cnv0rhttwcqq/b/bucket-im-test/o/im-images/2024-12-06/283f9-1733471937273-1733471937266syr_thumbnail.png",
      userMarkName: getI18nPath("allUser"),
      userNick: getI18nPath("allUser"),
      userId: `isCallAll${nowSession.value.thirdID}`,
    });
  }

  // 返回排序后的列表
  return filteredList;
});

// 虚拟滚动相关计算属性
const visibleItems = computed(() => {
  const list = filteredUserList.value;
  const start = Math.max(0, startIndex.value - 2); // 预渲染前2项
  const end = Math.min(list.length, endIndex.value + 2); // 预渲染后2项
  
  return list.slice(start, end).map((item, index) => ({
    ...item,
    index: start + index,
    top: (start + index) * itemHeight
  }));
});

const totalHeight = computed(() => {
  return filteredUserList.value.length * itemHeight;
});

// 处理滚动事件
const handleScroll = (event) => {
  scrollTop.value = event.target.scrollTop;
  startIndex.value = Math.floor(scrollTop.value / itemHeight);
  endIndex.value = Math.min(
    filteredUserList.value.length,
    startIndex.value + visibleCount
  );
};

// 重置虚拟滚动位置
const resetVirtualScroll = () => {
  scrollTop.value = 0;
  startIndex.value = 0;
  endIndex.value = visibleCount;
  if (virtualScrollContainer.value) {
    virtualScrollContainer.value.scrollTop = 0;
  }
};

// 监听搜索关键词变化，重置滚动位置和选中索引
watch(userSearchKey, () => {
  resetVirtualScroll();
  selectedUserIndex.value = 0; // 重置选中索引
});

// 监听显示建议框状态变化，重置滚动位置
watch(showSuggestions, (newVal) => {
  if (newVal) {
    selectedUserIndex.value = 0; // 重置选中索引
    nextTick(() => {
      resetVirtualScroll();
      // 添加键盘事件监听，使用捕获阶段确保优先处理
      document.addEventListener('keydown', handleUserListKeydown, true);
    });
  } else {
    // 移除键盘事件监听
    document.removeEventListener('keydown', handleUserListKeydown, true);
  }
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
//窗口可拖动
const isDragging = ref(false);
const startY = ref(0);
const startHeight = ref(220); // 初始高度
const sidebarHeight = localStorage.getItem("sidebarHeight")
  ? ref(parseInt(localStorage.getItem("sidebarHeight")))
  : ref(220); // 当前高度
const minHeight = 200; // 最小高度
const maxHeight = 600; // 最大高度

const startDrag = (event) => {
  isDragging.value = true;
  startY.value = event.pageY || event.touches[0].pageY;
  startHeight.value = sidebarHeight.value;

  document.addEventListener("mousemove", doDrag);
  document.addEventListener("touchmove", doDrag);
  document.addEventListener("mouseup", stopDrag);
  document.addEventListener("touchend", stopDrag);
};

const doDrag = (event) => {
  if (isDragging.value) {
    const pageY =
      event.pageY ||
      (event.touches && event.touches[0] ? event.touches[0].pageY : 0);
    const offset = startY.value - pageY; // 计算偏移量

    // 计算新的高度，反转 offset 的影响
    const newHeight = startHeight.value + offset;

    // 限制高度在最小和最大范围内
    sidebarHeight.value = Math.min(maxHeight, Math.max(minHeight, newHeight));
    localStorage.setItem("sidebarHeight", sidebarHeight.value);
  }
};

const stopDrag = () => {
  isDragging.value = false;
  document.body.style.cursor = "default";
  document.removeEventListener("mousemove", doDrag);
  document.removeEventListener("touchmove", doDrag);
  document.removeEventListener("mouseup", stopDrag);
  document.removeEventListener("touchend", stopDrag);
};
const getFileTypeIcon = (fileName) => {
  const fileType = getFileType(fileName);
  try {
    // Use dynamic import with URL instead of require
    return new URL(
      `../assets/images/filetype/filetype_${fileType}.png`,
      import.meta.url
    ).href;
  } catch (e) {
    // If the specific icon is not found, return a default icon
    return new URL("../assets/images/filetype/filetype_5.png", import.meta.url)
      .href;
  }
};
// 点击任意地方清除消息未读数
// const clearUnreadNum = ()=>{
//   nowSession.value.unreadNum = 0;
//   updateSessionobj(nowSession.value)
//   chatStore.clearsessionCallIds(nowSession.value.thirdID);
// }
// 判断是否是Mac (已在前面声明为ref)

watch(
  () => quoteObj.value,
  (newVal, oldVal) => {
    updateDraft();
  }
);
const updateDraft = function () {
  if (!editor.value) return;
  
  // 获取编辑器的实际内容
  const innerHTML = editor.value.innerHTML.trim();
  const innerText = editor.value.innerText.trim();
  
  // 检查是否为空内容：移除所有 HTML 标签和不可见字符后是否为空
  const cleanText = innerText.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  const hasImages = editor.value.getElementsByTagName("img").length > 0;
  
  // 如果既没有文本内容也没有图片，删除草稿
  if (!cleanText && !hasImages) {
      chatStore.delSessionDraft({
      thirdID: nowSession.value.thirdID,
      thirdType: nowSession.value.thirdType,
    });  
    return;
  }
  
  // 检查是否只包含空的 div 或 br 标签
  const isEmptyDivs = innerHTML === "<div></div>" || 
                     innerHTML === "<div><br></div>" || 
                     innerHTML === "<br>" ||
                     innerHTML === "<div><br></div><div></div>" ||
                     innerHTML === "<div></div><div></div>";
  
  if (isEmptyDivs) {
    chatStore.delSessionDraft({
      thirdID: nowSession.value.thirdID,
      thirdType: nowSession.value.thirdType,
    });
    return;
  }

  // 检查引用对象是否为空
  if (!cleanText && !hasImages && isEmptyObj(quoteObj.value)) {
    chatStore.delSessionDraft({
      thirdID: nowSession.value.thirdID,
      thirdType: nowSession.value.thirdType,
    });
    return;
  }

  // 保存草稿
  chatStore.updateSessionDraft({
    thirdID: nowSession.value.thirdID,
    thirdType: nowSession.value.thirdType,
    content: innerHTML,
    quoteObj: quoteObj.value,
    callListArr: chatStore.callListArr,
    time: Date.now(),
  });
};

watch(
  () => nowSession.value.thirdID,
  (newVal, oldVal) => {
    getDraft(); 
  }
);

const getDraft = function () {
  const draftList = chatStore.draftList;
  const draft = draftList.find(
    (item) =>
      item.thirdType === nowSession.value.thirdType &&
      item.thirdID === nowSession.value.thirdID
  );
  if (draft) {
    chatStore.setQuoteContent(draft.quoteObj);
    chatStore.callListArr = draft.callListArr;

    nextTick(() => {
      if (!editor.value) return;
      editor.value.focus();
      // editor.value.innerHTML = draft.content;
      
      document.execCommand("insertHTML", false, draft.content);

      nextTick(() => {
        setCursorPosition(editor.value, draft.content.length);
      });
    });
  }
}

function startVoiceCall(){
  if(!online.value){
    return createMessage(getI18nPath("netWorkTip"));
  }
  ipcRenderer.send('voice-call-start', { thirdID: nowSession.value.thirdID  });
}

// AI 润色功能
const isPolishing = ref(false);

const handleAiPolish = async () => {
  if (!editor.value) return;
  
  // 获取编辑器的文本内容
  const textContent = editor.value.innerText.trim();
  const cleanTextContent = textContent.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  
  if (!cleanTextContent) {
    $message.warning(getI18nPath("noContentToPolish") || "没有内容可以润色");
    return;
  }
  
  // AI 润色不限制长度，但建议不要超过 50000 字符以保证性能
  // 如需限制，取消下面的注释
  // const AI_POLISH_MAX_LENGTH = 50000;
  // if (cleanTextContent.length > AI_POLISH_MAX_LENGTH) {
  //   $message.error(`内容过长，无法润色（最多 ${AI_POLISH_MAX_LENGTH} 字符）`);
  //   return;
  // }
  
  // 保存原始内容
  const originalContent = cleanTextContent;
  
  isPolishing.value = true;
  
  console.log('[AI润色] 开始润色，原始内容:', originalContent);
  
  // 标记是否已经开始接收内容
  let hasReceivedContent = false;
  
  try {
    // 使用简化版 AI 润色（自动降级到规则优化）
    const polishedContent = await polishText(originalContent, (partialText) => {
      // 第一次接收到内容时才清空编辑器
      if (!hasReceivedContent && partialText) {
        hasReceivedContent = true;
        editor.value.innerHTML = "";
      }
      
      // 实时更新编辑器内容
      if (editor.value && partialText) {
        editor.value.innerHTML = "";
        const textNode = document.createTextNode(partialText);
        editor.value.appendChild(textNode);
        
        // 将光标移到最后
        try {
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(editor.value);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (e) {
          // 忽略光标设置错误
        }
        
        // 滚动到底部
        nextTick(() => {
          scrollToBottom();
        });
      }
    });
    
    console.log('[AI润色] 润色完成，结果:', polishedContent);
    
    // 确保最终内容正确
    if (polishedContent && polishedContent.trim()) {
      editor.value.innerHTML = "";
      const textNode = document.createTextNode(polishedContent);
      editor.value.appendChild(textNode);
      
      // 将光标移到最后
      nextTick(() => {
        try {
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(editor.value);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (e) {
          // 忽略光标设置错误
        }
        
        // 滚动到底部
        scrollToBottom();
        
        // 更新草稿
        updateDraft();
        $message.success(getI18nPath("polishSuccess") || "润色成功");
      });
    } else {
      // 如果没有返回内容，恢复原始内容
      console.warn('[AI润色] 未获取到润色内容，恢复原始内容');
      if (hasReceivedContent) {
        editor.value.innerHTML = "";
        const textNode = document.createTextNode(originalContent);
        editor.value.appendChild(textNode);
      }
      $message.warning("未获取到润色结果，已恢复原始内容");
    }
  } catch (error) {
    console.error('[AI润色] 润色失败:', error);
    
    // 如果已经清空了，恢复原始内容
    if (hasReceivedContent) {
      editor.value.innerHTML = "";
      const textNode = document.createTextNode(originalContent);
      editor.value.appendChild(textNode);
    }
    
    $message.error(error.message || getI18nPath("polishError") || "润色出错，请稍后重试");
  } finally {
    isPolishing.value = false;
    editor.value.focus();
  }
};

</script>
<template>
  <div class="editor" :style="{ height: `${sidebarHeight}px` }">
    <div class="startLine">
      <div @mousedown="startDrag" @touchstart="startDrag"></div>
    </div>
    <!-- 判断是否有群详情id -->
    <div class="editGround" v-if="groupDetail?.userWordsState == 1">
      <el-icon><Warning /></el-icon>{{ getI18nPath("isMute") }}
    </div>
    <div
      v-else-if="groupDetail?.groupType"
      style="position: relative"
      @contextmenu.prevent="showMenu($event)"
    >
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
            :alt="
              isMac
                ? getI18nPath('screenShotMac')
                : getI18nPath('screenShotWin')
            "
            @click="screenshots"
            :title="screenshotShortcutText"
          />
          

        </div>
        <div class="tool-right">
          <img v-if="nowSession.thirdType == 0" src="../assets/images/svg/call.svg" alt="" @click="startVoiceCall" />
          <!-- <img
            src="../assets/images/svg/videocall.svg"
            alt="视频通话"
            @click="voiceCall('video')"
          /> -->
        </div>
      </div>
      <div
        class="constMenu"
        v-if="setContextMenu.show"
        :style="{
          position: 'absolute',
          top: `${setContextMenu.y + 40}px`,
          left: `${setContextMenu.x}px`,
          zIndex: 1000,
        }"
      >
        <div
          @click="handleContextPaste"
          :class="{ disabled: !setContextMenu.hasContent }"
          style="padding: 8px 12px"
        >
          {{ getI18nPath("paste") }}
        </div>
      </div>
      <div  
         ref="editorScrollContainer"
         :style="{
            height: sidebarHeight - 110 + 'px',
            maxHeight: sidebarHeight - 110 + 'px',
            overflow: 'auto',
            marginRight: '5px'
          }"
          @paste="handlePaste"
          @dragover.prevent="handleDragOver"
          @click="handleEditorClick"
          >
        <div
          ref="editor"
          contenteditable="true"
          @keydown="handleKeyDown"
          @compositionstart="handleCompositionStart"
          @compositionend="handleCompositionEnd"
          class="editormain"
          :style="{
            minHeight: '20px',
          }"
          @input="handleInput"
          @blur="fouceBlurNum"
          id="editorContain"
          :key="nowSession.thirdID"
        ></div>
        <div
          class="quoteClass"
          v-if="
            quoteObj.clientMsgID &&
            quoteObj.msgState != 4 &&
            quoteObj.msgType != 9
          "
        >
          <div class="quoteClassName"></div>
          <div class="quoteClassMsg">
            <div class="quoteClassMsg-text" v-if="quoteObj.msgType == 0">
              <span style="white-space: nowrap">{{
                quoteObj.userNick || quoteObj.nickName
              }}</span
              >:<span class="qutaMsgContent">{{ quoteObj.msgContent }}</span>
            </div>
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 11"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quoteAnnouncement")
              }}
              <br />{{ quoteObj.groupNotice }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 6"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quotePersonalCard")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 25"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                parsedData.text || quoteObj.msgContent
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 5"
              >{{ quoteObj.userNick || quoteObj.nickName }}：{{
                getI18nPath("quoteFile")
              }}
            </span>
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 1">
              {{ quoteObj.userNick || quoteObj.nickName }}：{{
                getI18nPath("quoteImage")
              }}
            </span>
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 2"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quoteVoice")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 13"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quoteAudio")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 69"
              >{{ quoteObj.senderUserNick || quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quoteArticles")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 30"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("quoteChatHistory")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 70"
              >{{ quoteObj.userNick || quoteObj.nickName }}:{{
                getI18nPath("outLink")
              }}</span
            >
            <span class="quoteClassMsg-text" v-if="quoteObj.msgType == 131"
              >{{ quoteObj.userNick || quoteObj.nickName }}:
                {{ getI18nPath("quoteVoiceCall") }}
              </span
            >
          </div>
          <span class="quoteClassMsg-icon" @click="delQute">
            <el-icon size="18"><CircleClose /></el-icon>
          </span>
        </div>
      </div>
      <div
        class="footerBtn"
      >
        <div class="submit">
          <el-button
            class="ai-polish-button"
            :loading="isPolishing"
            @click="handleAiPolish"
            :disabled="isPolishing"
          >
            <svg v-if="!isPolishing" viewBox="0 0 1024 1024" width="16" height="16" style="margin-right: 4px;">
              <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64z m0 820c-205.4 0-372-166.6-372-372s166.6-372 372-372 372 166.6 372 372-166.6 372-372 372z" fill="#3D8AF5"/>
              <path d="M512 140c-205.4 0-372 166.6-372 372s166.6 372 372 372 372-166.6 372-372-166.6-372-372-372z m193.4 225.7l-210.6 292c-12.7 17.7-39 17.7-51.7 0L318.6 484.9c-3.8-5.3 0-12.7 6.5-12.7h46.9c10.3 0 19.9 4.9 25.9 13.2l71.2 98.8 157.2-218c6-8.4 15.7-13.2 25.9-13.2H699c6.5 0 10.3 7.4 6.4 12.7z" fill="#3D8AF5"/>
            </svg>
            {{ isPolishing ? (getI18nPath("polishing") || "润色中...") : (getI18nPath("aiPolish") || "AI润色") }}
          </el-button>
          <el-tooltip
            :visible="showSendTips"
            :content="getI18nPath('sendTips')"
            effect="light"
            placement="top-end"
            :arrow-offset="195"
          >
            <el-dropdown
              split-button
              class="submit-button"
              type="primary"
              placement="top-end"
              trigger="click"
              @click="() => {
                // 检查是否有实际内容
                const textContent = editor.innerText.trim();
                // 移除零宽度空格和其他不可见字符
                const cleanTextContent = textContent.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
                const images = editor.getElementsByTagName('img');
                const hasImages = images.length > 0;
                
                console.log('按钮点击检查内容:', {
                  textContent,
                  cleanTextContent,
                  textContentLength: textContent.length,
                  cleanTextContentLength: cleanTextContent.length,
                  hasImages,
                  innerHTML: editor.innerHTML,
                  innerText: editor.innerText
                });
                
                if (!cleanTextContent && !hasImages) {
                  // 如果既没有文本内容也没有图片，不发送消息
                  console.log('按钮点击: 没有内容，不发送消息');
                  return;
                }
                
                sendContent(nowSession);
              }"
              @command="changeSendType"
            >
              {{ getI18nPath("send") }}
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="1">
                    <span class="send-icon-check"
                      ><el-icon v-if="sendType == 1"><Check /></el-icon
                    ></span>
                    {{ sendTypeDisplayText.enter }}
                  </el-dropdown-item>
                  <el-dropdown-item command="2">
                    <span class="send-icon-check"
                      ><el-icon v-if="sendType == 2"><Check /></el-icon
                    ></span>
                    {{ sendTypeDisplayText.ctrlEnter }}
                  </el-dropdown-item>
                  <el-dropdown-item command="0">
                    <span class="send-icon-check"
                      ><el-icon v-if="sendType == 0"><Check /></el-icon
                    ></span>
                    {{ sendTypeDisplayText.button }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-tooltip>
        </div>
       
      </div>
    </div>
    <div class="editGround" v-else-if="!groupDetail?.groupType" @click.stop>
      <el-icon><Warning /></el-icon>{{ getI18nPath("quitGroupTips") }}
    </div>

    <!-- <input
      type="file"
      class="file-input"
      ref="fileInput"
      @change="handleFileChange"
    /> -->
    <el-dialog
      v-model="sendFileVisible"
      :title="getI18nPath('sendUser')"
      :show-close="false"
      style="width: 400px; border-radius: 10px"
      :close-on-click-modal="false"
      class="send-file-dialog"
    >
      <div>
        <div class="user-info">
          <CommonAvatarImage
            :url="nowSession.sessionPic"
            :name="
              nowSession.thirdType == 1
                ? `group-${nowSession.thirdID}`
                : `user-${nowSession.thirdID}`
            "
            alt=""
            class="user-avatar"
          />
          <p class="user-nick">{{ nowSession.sessionName }}</p>
        </div>
        <ul class="file-list">
          <li v-for="(fileItem, index) in file" :key="index">
            <img
              :src="getFileTypeIcon(fileItem?.name || '')"
              alt=""
              class="file-icon"
              v-if="fileItem && fileItem.name"
            />
            <p>
              <span class="file-name">{{
                fileItem && fileItem.name
                  ? formatString(fileItem.name, 28)
                  : getI18nPath("fileOne")
              }}</span>
              <span class="file-size">{{
                fileItem && fileItem.size ? formatBytes(fileItem.size) : "1mb"
              }}</span>
            </p>
          </li>
        </ul>
        <input
          type="text"
          :placeholder="getI18nPath('giveFriendMsg')"
          class="file-send-message"
          v-model="fileMessage"
        />
        <div class="btn-group">
          <el-button
            type="primary"
            class="btn-send"
            @click="selectAndSendFile"
            >{{ getI18nPath("send") }}</el-button
          >
          <el-button class="btn-cancel" @click="cancelSendFile">{{
            getI18nPath("cancel")
          }}</el-button>
        </div>
      </div>
    </el-dialog>
    <div class="emoji-box" v-if="emojiDisabled">
      <p class="emoji-box-title">{{ getI18nPath("recentUse") }}</p>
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
      <p class="emoji-box-title">{{ getI18nPath("allEmoji") }}</p>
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
    <!-- @人的样式 -->
    <el-dialog
      v-if="showSuggestions"
      v-model="showSuggestions"
      style="width: 400px; border-radius: 10px"
      class="send-file-dialog"
    >
      <div class="searchUserkey">
        <el-input
          v-model="userSearchKey"
          class="sidebar-top-search"
          @focus="focusShow = true"
          :placeholder="getI18nPath('search')"
        >
          <template #prefix>
            <el-icon class="el-input__icon"><search /></el-icon>
          </template>
        </el-input>
      </div>
      <div 
        class="userListArr" 
        v-loading="userListloading"
        ref="virtualScrollContainer"
        @scroll="handleScroll"
      >
        <div 
          class="virtual-scroll-container"
          :style="{ height: totalHeight + 'px', position: 'relative' }"
        >
          <div
            v-for="item in visibleItems"
            :key="item.userId"
            class="userListClass"
            @click="selectPerson(item)"
            :class="{
              'border-bottom':
                item.userNick.includes(getI18nPath('allUser')) && item.index === 0,
              'selected': item.index === selectedUserIndex
            }"
            :style="{
              position: 'absolute',
              top: item.top + 'px',
              left: '0',
              right: '0',
              height: itemHeight + 'px'
            }"
          >
            <div class="headerImg">
              <CommonAvatarImage
                :url="item.userHeadUrl"
                :name="`user-${item.userId}`"
                alt=""
                class="user-avatar"
              />
            </div>
            <authBadge 
              :nickname="item.userMarkName || item.userNick"
              :user-id="item.userId"
              type="user"
            />
            <!-- 未注册 -->
            <div class="unregistered" v-if="item.notActive == 1">
              {{ getI18nPath("notActive") }}
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
    <!-- <div class="submit" v-if="groupDetail?.groupType">
      
    </div> -->
  </div>
</template>
<style scoped lang="less">

.constMenu {
  position: absolute;
  background: #fff;
  // padding: 10px;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  font-size: calc(var(--global-font-size) * 0.875);
  cursor: pointer;
  .disabled {
    color: #999;
    cursor: not-allowed;
    pointer-events: none;
  }
}
.editor {
  width: 100%;
  // height: 174px;
  background: #f3f3f3;
  // box-shadow: 0px -1px 0px 0px #e0e0e0;
  display: flex;
  flex-direction: column;
  // align-items: center;
  justify-content: flex-start;
  position: relative;
  .startLine {
    border-top: 2px solid #e0e0e0;
    padding: 4px 0;
    position: relative;
    div {
      cursor: ns-resize;
      position: absolute;
      left: 0;
      right: 0;
      top: -8px;
      height: 18px;
      z-index: 1000;
    }
  }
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
    // width: 100%;
    // height: calc(174px - 100px);
    border: none;
    outline: none;
    background: none;
    box-sizing: border-box;
    padding: 0 15px;
    font-size: var(--global-font-size);
    color: #1a1a1a;
    margin-bottom: 4px;
    margin-right: 5px;
    line-height: 24px;
    // overflow-y: scroll;
    white-space: pre-wrap; /* 保留换行符并自动换行 */
    word-wrap: break-word; /* 长单词换行 */
    position: relative; /* 使下拉列表相对于编辑器定位 */
    overflow-y: auto;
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
        width: 36px;
        height: 36px;
        border-radius: 12px;
        object-fit: cover;
      }
      .user-nick {
        font-size: calc(var(--global-font-size) * 0.9375);
        color: #191919;
        margin-left: 10px;
        white-space: nowrap; /* 不换行 */
        overflow: hidden; /* 隐藏溢出内容 */
        text-overflow: ellipsis; /* 显示省略号 */
      }
    }
    .file-list {
      width: 100%;
      height: 280px;
      overflow-y: scroll;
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
            font-size: calc(var(--global-font-size) * 0.9375);
            color: #191919;
            margin-bottom: 7px;
            overflow: hidden;
            text-overflow: ellipsis;
            padding-bottom: 2px;
          }
          .file-size {
            font-weight: 500;
            font-size: calc(var(--global-font-size) * 0.9375);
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
      font-size: calc(var(--global-font-size) * 0.9375);
      color: #191919;
      &:focus {
        outline: 1px solid#3d8af5;
      }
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
        font-size: calc(var(--global-font-size) * 0.9375);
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
    cursor: pointer;
    box-shadow: 0 0 3px 0px rgba(0, 0, 0, 0.3);
    .emoji-box-title {
      width: 100%;
      font-size: calc(var(--global-font-size) * 0.875);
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
        font-size: calc(var(--global-font-size) * 1.25);
      }
      .emoji-list-main:hover {
        background-color: rgba(0, 0, 0, 0.1);
        cursor: pointer;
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
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 12px;
  // width: 60%;
  margin-left: 15px;
  font-size: calc(var(--global-font-size) * 0.75);
  line-height: 1.5;
  color: #737373;
  background: #e8e7e7;
  border-radius: 10px;
  max-width: 320px;
  display: inline-block;
  position: relative;
  margin-bottom: 10px;
  .quoteClassMsg {
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 100%;
    .quoteClassMsg-text {
      display: -webkit-box; /* 使用 WebKit 盒子模型 */
      -webkit-box-orient: vertical; /* 设置盒子方向为垂直 */
      -webkit-line-clamp: 2; /* 限制文本显示为2行 */
      line-clamp: 2;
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
    z-index: 999;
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
  font-size: calc(var(--global-font-size) * 0.75);
  color: #737373;
}
.footerBtn {
  height: 50px;
  width: 100%;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-right: 20px;
  margin-bottom: 10px;
  flex-direction: row-reverse;
  // margin-top: 10px;
  .submit {
    margin-right: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ai-polish-button {
    height: 35px;
    font-size: calc(var(--global-font-size) * 0.9375);
    border: 1px solid #3d8af5;
    color: #3d8af5;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    &:hover {
      background: #f0f7ff;
    }
    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }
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
  height: 300px;
  overflow-y: auto;
  position: relative;
}

.virtual-scroll-container {
  width: 100%;
}
.searchUserkey {
  margin: 10px 0 20px;
}
.userListClass {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 10px;
  box-sizing: border-box;
  transition: background-color 0.2s ease;
  
  &:hover {
    background-color: #f5f5f5;
  }
  
  &.selected {
    background-color: #f5f5f5 !important;
  }
  
  .headerImg {
    width: 30px;
    height: 30px;
    margin-right: 10px;
    flex-shrink: 0;
    
    .user-avatar {
      width: 100%;
      height: 100%;
      border-radius: 12px;
    }
    
    img {
      width: 100%;
      height: 100%;
      border-radius: 12px;
    }
  }
  .userName {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    padding-bottom: 2px;
  }
  .unregistered {
    margin-left: auto;
    flex-shrink: 0;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #999;
  }
}
.border-bottom {
  border-bottom: solid 1px #e9e9e9;
}
.resize-handle {
  height: 10px; /* 拖动手柄的高度 */
  cursor: ns-resize; /* 鼠标样式 */
  background-color: #ccc; /* 手柄背景色 */
  position: absolute;
  bottom: 0; /* 手柄在底部 */
  left: 0;
  width: 100%; /* 手柄宽度 */
}
.justify-between {
  justify-content: space-between; /* Align items to both ends */
}

.justify-end {
  justify-content: flex-end; /* Align items to the right */
}
</style>

<style scoped>
.send-icon-check {
  display: inline-block;
  width: 14px;
  margin-right: 5px;
  display: flex;
}


::-webkit-scrollbar {
	width: 8px;
}
</style>
