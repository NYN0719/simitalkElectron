<script setup>
import {
  ref,
  getCurrentInstance,
  computed,
  onMounted,
  onBeforeUnmount,
  nextTick,
  watch
} from "vue";
import { useChatStore } from "@/store/pinia";
import {
  deleteChatFromTable,
  sendMessage,
  updateSessionTable,
} from "@/common/utils/ipcRendererEvents";
import { setState, getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import {getChatItemContent} from "@/common/utils/index"
const { clipboard, downloadFile } = window.api;
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
import { ElMessage, ElMessageBox } from "element-plus";
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
import useNowSession from "@/hook/useNowSeesion";
import { createMessage } from "@/common/plugins/globalMessage";
import { MESSAGE_TYPE,MESSAGE_TRANSLATE_STATUS,MESSAGE_MAX_LENGTH, PIN_MESSAGE_CONFIG, isSuccessCode } from "@/constants";
const { getNowSessionItem } = useNowSession();
import { FORWARD_MSG_TYPE } from "@/constants";  
import {dayjs} from "element-plus";
import { isMsgCanSelect } from "@/common/utils";
import { formatPinnedMessageContent } from "@/utils/pinnedMessageFormatter";
import { broadcastPinnedMessagesRefresh } from "@/utils/pinnedMessageBroadcast";
const online = useOnlineStore.getterIsOnline
const contextMenuObj = computed(() => {
  return ref(chatStore.contextMenu).value;
});
import useI18nPath from "@/hook/useI18n";
const { getI18nPath,code2Translate } = useI18nPath(__I18N_PATH__);
const menuRef = ref(null);
import useTranslate from "@/hook/useTranslate";
import { collectMessage, canCollectMessage } from "@/composables/useCollection";
// 用于计算菜单的位置，确保不超出屏幕边界
const calculateMenuPosition = (x, y) => {
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  
  // 菜单默认宽度，可根据实际情况调整
  const estimatedMenuWidth = 150;
  const estimatedMenuHeight = 200;
  
  // 调整 x 坐标，确保不超出右边界
  if (x + estimatedMenuWidth > windowWidth) {
    x = windowWidth - estimatedMenuWidth - 10;
  }
  
  // 调整 y 坐标，确保不超出底部边界
  if (y + estimatedMenuHeight > windowHeight) {
    y = windowHeight - estimatedMenuHeight - 10;
  }
  
  return { top: `${y}px`, left: `${x}px` };
};

const adjustedMenuPosition = computed(() => {
  return calculateMenuPosition(contextMenuObj.value.x, contextMenuObj.value.y);
});

// 打开菜单后，进一步调整位置
const showMenu = async () => {
  if (contextMenuObj.value.show) {
    await nextTick();
    if (menuRef.value) {
      const menuElement = menuRef.value;
      const menuWidth = menuElement.offsetWidth;
      const menuHeight = menuElement.offsetHeight;
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      
      let x = contextMenuObj.value.x;
      let y = contextMenuObj.value.y;
      
      // 调整 x 坐标，确保不超出右边界
      if (x + menuWidth > windowWidth) {
        x = windowWidth - menuWidth - 10;
      }
      
      // 调整 y 坐标，确保不超出底部边界
      if (y + menuHeight > windowHeight) {
        y = windowHeight - menuHeight - 10;
      }
      
      // 直接设置样式
      menuElement.style.left = `${x}px`;
      menuElement.style.top = `${y}px`;
    }
  }
};

// 监听菜单显示状态
onMounted(() => {
  watch(() => contextMenuObj.value.show, (newVal) => {
    if (newVal) {
      showMenu();
    }
  });
});
const translateContent = computed(() => {
  if(chatItemObj.value.messageTranslateStatus === MESSAGE_TRANSLATE_STATUS.TRANSLATED){
    return chatItemObj.value.messageTranslateContent
  }
  return ''
})
const getCopyContent = (orgContent, translateContent) => {
  // 替换所有 *\n 为 \n
  const cleanOrgContent = orgContent.replace(/\*\\n|\*\n/g, "\n");
  const cleanTranslateContent = translateContent.replace(/\*\\n|\*\n/g, "\n");
  return cleanOrgContent + '\n\n' + cleanTranslateContent;
}
const chatItemObj = computed(() => {
  return ref(chatStore.chatItem).value;
});

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});

const hideMenu = () => {
  chatStore.setContextMenu({
    show: false,
    x: 0,
    y: 0,
  });
};
const showRevoke = computed(() => {
  if (new Date().getTime() - chatItemObj.value.msgTime < 3 * 60 * 1000) {
    return true;
  }
});
const copy = async () => {
  if (
    chatItemObj.value.msgType === 0 ||
    chatItemObj.value.msgType === 11 ||
    chatItemObj.value.msgType === 25
  ) {
    // 获取选中的文本
    const selectedText = window.getSelection().toString();

    // 根据是否有选中文本决定复制内容
    if (selectedText) {
      clipboard.writeText(selectedText.replace(/\*\\n|\*\n/g, "\n"));
    } else {
      // 统一处理所有文本型消息的换行
      if (chatItemObj.value.msgType === MESSAGE_TYPE.GROUP_ANNOUNCEMENT) {
        const content = JSON.parse(chatItemObj.value.msgContent);
        const text = (getI18nPath('announcement') + content.groupNotice).replace(/\*\\n|\*\n/g, "\n");
        clipboard.writeText(text);
      } else if (chatItemObj.value.msgType === MESSAGE_TYPE.QUOTE) {
        const content = JSON.parse(chatItemObj.value.msgContent);
        clipboard.writeText(getCopyContent(content.text, translateContent.value));
      } else {
        clipboard.writeText(getCopyContent(chatItemObj.value.msgContent, translateContent.value));
      }
    }
    createMessage(getI18nPath('copySuccess'))
    // $message.success("文字复制成功");
  } else if (chatItemObj.value.msgType === 1) {
    copyImageFromPath(chatItemObj.value.localUrl);
  } else if (chatItemObj.value.msgType === 5) {
    createMessage(getI18nPath('copyFile'))
    // $message.error("暂不支持复制文件");
  }
  hideMenu();
};
const copyImageFromPath = async (localUrl) => {
  // 确保路径是有效的
  if (!localUrl) {
    createMessage(getI18nPath('imageUrl'))
    // $message.error("无效的图片路径");
    return;
  }

  try {
    const data = await window.api.readFile(localUrl);

    // 确保 data.data 是 ArrayBuffer
    const arrayBuffer =
      data.data instanceof ArrayBuffer
        ? data.data
        : data.data.buffer.slice(
            data.data.byteOffset,
            data.data.byteOffset + data.data.byteLength
          );

    // 创建一个 Blob 对象
    const blob = new Blob([arrayBuffer], { type: "image/jpeg" });
    const img = new Image();
    img.src = URL.createObjectURL(blob);

    img.onload = () => {
      const orientation = getExifOrientation(arrayBuffer);
      console.log("Parsed EXIF Orientation:", orientation);

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      switch (orientation) {
        case 1: // 正常
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          break;
        case 6: // 旋转 90 度
          canvas.width = img.height;
          canvas.height = img.width;
          ctx.rotate((90 * Math.PI) / 180);
          ctx.drawImage(img, 0, -img.height);
          break;
        case 8: // 旋转 -90 度
          canvas.width = img.height;
          canvas.height = img.width;
          ctx.rotate((-90 * Math.PI) / 180);
          ctx.drawImage(img, -img.width, 0);
          break;
        case 3: // 旋转 180 度
          // canvas.width = img.width;
          // canvas.height = img.height;
          // ctx.rotate((180 * Math.PI) / 180);
          // ctx.drawImage(img, -img.width, -img.height);
          // break;
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          break;
        default:
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          break;
      }

      // 将 canvas 转换为 Blob
      canvas.toBlob(async (blob) => {
        const item = new ClipboardItem({ "image/png": blob });

        try {
          await navigator.clipboard.write([item]);
          createMessage(getI18nPath('copyImage'))
          // $message.success("图片复制成功");
        } catch (err) {
          createMessage(getI18nPath('copyFailed'))
          // $message.error("图片复制失败: " + err.message);
        }
      }, "image/png");
    };
  } catch (error) {
    console.log(error)
    // $message.error("读取文件失败: " + error.message);
  }
};

// 解析 EXIF 数据以获取方向
// 解析 EXIF 数据以获取方向
const getExifOrientation = (arrayBuffer) => {
  const dataView = new DataView(arrayBuffer);
  const length = dataView.byteLength;

  let offset = 0;
  // 查找 JPEG SOI (Start of Image)
  while (offset < length - 1) {
    if (dataView.getUint16(offset) === 0xffd8) {
      break; // 找到 JPEG 开头
    }
    offset++;
  }

  // 查找 EXIF 标记
  while (offset < length - 1) {
    const marker = dataView.getUint16(offset);
    if (marker === 0xffe1) {
      // APP1
      const app1Length = dataView.getUint16(offset + 2);
      // 确保不会超出边界
      if (offset + 4 + app1Length > length) {
        break; // 防止超出边界
      }
      const exifData = new Uint8Array(arrayBuffer, offset + 4, app1Length - 2);
      return parseExifOrientation(exifData);
    }
    offset += 2; // 跳过标记
  }
  return 1; // 默认方向
};

// 解析 EXIF 数据以获取方向
const parseExifOrientation = (exifData) => {
  const dataView = new DataView(exifData.buffer);
  const length = dataView.byteLength;

  // 查找 Orientation 标签
  for (let i = 0; i < length - 1; i++) {
    if (dataView.getUint16(i) === 0x0112) {
      // 0x0112 是 Orientation 标签的 ID
      return dataView.getUint16(i + 2); // 返回方向值
    }
  }

  return 1; // 默认方向
};
// 检查转发消息长度
const checkMessageLength = () => {
  if(chatItemObj.value.msgType===MESSAGE_TYPE.TEXT){
    const content = chatItemObj.value.msgContent
    if(content.length+translateContent.value.length>MESSAGE_MAX_LENGTH){
      return false
    }
  }
  if(chatItemObj.value.msgType===MESSAGE_TYPE.QUOTE){
    const content = JSON.parse(chatItemObj.value.msgContent);
    if(content.text.length+translateContent.value.length>MESSAGE_MAX_LENGTH){
      return false
    }
  }
  return true
}
const forward = () => {
  if(!checkMessageLength()){
    createMessage(getI18nPath('forwardMessageTooLong'))
    hideMenu()
    return
  }
  if ((chatItemObj.value.msgType == MESSAGE_TYPE.FILE || chatItemObj.value.msgType == MESSAGE_TYPE.VIDEO) && chatItemObj.value.fileState !== 1) {
    createMessage(getI18nPath('forwardTips'))
    // $message.error("请下载后在转发");
  } else {
    chatStore.setForwardMsgList([chatItemObj.value],'single');
    chatStore.setForwardMsgType(FORWARD_MSG_TYPE.SINGLE)
  }
  hideMenu();
};

const quote = () => {
  chatStore.setQuoteContent(chatItemObj.value);
  // $message.success('引用成功');
  hideMenu();
};

const showRevokeDialog = ref(false);
const showPinDialog = ref(false);
const showUnpinDialog = ref(false);
const revokeReason = ref("");

// ========== 置顶消息相关 ==========

// Loading 状态
const isPinning = ref(false);

// 判断当前消息是否已置顶
const isPinnedMessage = computed(() => {
  if (!chatItemObj.value?.clientMsgID || !chatStore.pinnedMessages?.length) {
    return false;
  }
  return chatStore.pinnedMessages.some(
    item => item.messageId === chatItemObj.value.clientMsgID
  );
});

/**
 * 统一的错误处理函数
 * @param {Error} error - 错误对象
 * @param {string} userMessage - 显示给用户的错误信息
 */
const handlePinError = (error, userMessage) => {
  console.error('置顶操作失败:', error);
  createMessage(userMessage || '操作失败');
};

const revoke = async () => {
  if (chatItemObj.value.msgBelong === 0 && new Date().getTime() - chatItemObj.value.msgTime < 3 * 60 * 1000) {
    createMessage(getI18nPath('recallSuccess'))
    // $message.success("撤回成功");
    const msgItem = {
      messageType: 9,
      targetID: nowSession.value.thirdID,
      chartType: nowSession.value.thirdType,
      chatData: {
        ...chatItemObj.value,
      },
    };
    sendMessage(msgItem);
    if(chatItemObj.value.clientMsgID === chatStore.quoteContent.clientMsgID){
      chatStore.setQuoteContent({});
    }
    
    // 检查该消息是否已置顶，如果是则自动移除置顶
    await checkAndRemovePinnedMessage();
  } else if(chatStore.hasRevokePermission){
    showRevokeDialog.value = true;
  } else {
    createMessage(getI18nPath('recallTimeout'))
    // $message.error("超过撤回时间");
  }
  hideMenu();
};
const managerRevoke = async ()=>{
  
  const res = await useAsyncData("revokeGroupMessage",{
    revokeUserId: chatItemObj.value.senderID,
    groupId: nowSession.value.thirdID,
    messageId: chatItemObj.value.clientMsgID,
    reason: revokeReason.value
  })
  showRevokeDialog.value = false;
  revokeReason.value = '';
  if(res.resultCode != 200){
    createMessage(res.resultDesc.toString())
  }else{
    createMessage(getI18nPath('recallSuccess'))
    if(chatItemObj.value.clientMsgID === chatStore.quoteContent.clientMsgID){
      chatStore.setQuoteContent({});
    }
    
    // 检查该消息是否已置顶，如果是则自动移除置顶
    await checkAndRemovePinnedMessage();
  }
  
}

// 检查并移除置顶消息（撤回时调用）
const checkAndRemovePinnedMessage = async () => {
  // 只在群聊中处理
  if (nowSession.value.thirdType !== 1) {
    return;
  }
  
  // 检查该消息是否在置顶列表中
  const pinnedMsg = chatStore.pinnedMessages.find(item => {
    const messageId = String(item.messageId);
    const pinId = String(item.pinId || '');
    const targetId = String(chatItemObj.value.clientMsgID);
    return messageId === targetId || pinId === targetId;
  });
  
  if (pinnedMsg) {
    try {
      // 调用移除置顶接口
      const res = await useAsyncData("unpinGroupMsg", {
        groupId: nowSession.value.thirdID,
        messageId: chatItemObj.value.clientMsgID
      });
      
      if (isSuccessCode(res?.resultCode)) {
        // 本地先移除，避免接口延迟导致列表回写错误
        chatStore.removePinnedMessage(chatItemObj.value.clientMsgID);
        // 延迟刷新置顶列表
        setTimeout(async () => {
          await chatStore.refreshPinnedMessages(nowSession.value.thirdID);
        }, PIN_MESSAGE_CONFIG.REFRESH_DELAY);
      }
    } catch (error) {
      handlePinError(error, '自动移除置顶消息失败');
    }
  }
};

// 置顶消息入口函数
const pinMessage = async () => {
  hideMenu();
  
  // 如果已经置顶，显示移除置顶确认对话框
  if (isPinnedMessage.value) {
    showUnpinDialog.value = true;
  } else {
    // 检查是否已达到最大置顶消息限制
    if (chatStore.pinnedMessages.length >= PIN_MESSAGE_CONFIG.MAX_COUNT) {
      // 找到最早置顶的消息（数组第一条）
      const oldestPinned = chatStore.pinnedMessages[0];
      const oldestContent = formatPinnedMessageContent(oldestPinned.messageContent);
      
      // 显示替换确认对话框
      showReplaceConfirmDialog(oldestContent);
    } else {
      // 显示置顶确认对话框
      showPinDialog.value = true;
    }
  }
};

// 获取置顶消息内容（用于确认对话框显示）
const getPinMessageContent = (chatItem) => {
  if (!chatItem) return '';
  
  // 引用消息 (msgType: 25)
  if (chatItem.msgType === MESSAGE_TYPE.QUOTE) {
    try {
      const parsed = JSON.parse(chatItem.msgContent);
      return parsed.text || chatItem.msgContent;
    } catch (e) {
      return chatItem.msgContent;
    }
  }
  
  // 其他消息类型使用原有的 getChatItemContent 函数
  return getChatItemContent(chatItem);
};

// 显示替换确认对话框
const showReplaceConfirmDialog = (oldestContent) => {
  ElMessageBox.confirm(
    `<div class="pin-replace-title">将替换最早置顶的消息：</div><div class="pin-replace-content">${oldestContent}</div>`,
    '确认置顶',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      center: true,
      customClass: 'pin-replace-message-box',
      lockScroll: false,
      modal: true,
      distinguishCancelAndClose: true,
      dangerouslyUseHTMLString: true,
      showClose: false,
    }
  ).then(() => {
    // 用户确认，执行置顶操作（会自动替换最早的）
    confirmPinMessage();
  }).catch(() => {
    // 用户取消，不做任何操作
  });
};

// 确认置顶
const confirmPinMessage = async () => {
  if (isPinning.value) return; // 防止重复点击
  
  showPinDialog.value = false;
  isPinning.value = true;
  
  try {
    const userInfo = await getUserInfo();
    
    // 如果已有最大数量的置顶消息，先移除最早的一条
    if (chatStore.pinnedMessages.length >= PIN_MESSAGE_CONFIG.MAX_COUNT) {
      const oldestPinned = chatStore.pinnedMessages[0];

      // 本地移除最早的置顶消息（后端自动替换）
      if (oldestPinned?.messageId) {
        chatStore.removePinnedMessage(oldestPinned.messageId);
      }
    }
    
    // 调用置顶接口
    const res = await useAsyncData("pinGroupMsg", {
      groupId: nowSession.value.thirdID,
      messageId: chatItemObj.value.clientMsgID,
      messageContent: (chatItemObj.value.msgContent || chatItemObj.value.text || '').replace(/\r?\n/g, ' '),
      targetUserId: chatItemObj.value.senderID
    });
    
    if (isSuccessCode(res?.resultCode)) {
      createMessage('置顶成功');

      // 本地添加置顶消息
      const newPinnedMsg = {
        groupId: nowSession.value.thirdID,
        messageId: chatItemObj.value.clientMsgID,
        messageContent: (chatItemObj.value.msgContent || chatItemObj.value.text || '').replace(/\r?\n/g, ' '),
        operatorId: userInfo.id,
        targetUserId: chatItemObj.value.senderID,
        operationTime: Date.now(),
        pinId: res?.content?.pinId || ''
      };
      const exists = chatStore.pinnedMessages.some(item => item.messageId === newPinnedMsg.messageId);
      if (!exists) {
        chatStore.pinnedMessages.push(newPinnedMsg);
      }
      chatStore.restorePinnedMessage?.(nowSession.value.thirdID, newPinnedMsg.messageId, newPinnedMsg.pinId);
      await chatStore.savePinnedToLocal?.(nowSession.value.thirdID, chatStore.pinnedMessages);
      
      // 添加提示消息到聊天列表
      chatStore.addPinTipMessage(
        'pin',
        userInfo,
        nowSession.value.thirdID,
        nowSession.value.thirdType
      );
      
      // 广播置顶消息刷新事件到所有窗口
      await broadcastPinnedMessagesRefresh(nowSession.value.thirdID);
    } else {
      handlePinError(null, res.resultDesc || '置顶失败');
    }
  } catch (error) {
    handlePinError(error, '置顶失败');
  } finally {
    isPinning.value = false;
  }
};

// 确认移除置顶
const confirmUnpinMessage = async () => {
  if (isPinning.value) return; // 防止重复点击
  
  showUnpinDialog.value = false;
  isPinning.value = true;
  
  try {
    const userInfo = await getUserInfo();
    
    // 找到当前消息的置顶信息
    const pinnedMsg = chatStore.pinnedMessages.find(item => {
      const messageId = String(item.messageId);
      const pinId = String(item.pinId || '');
      const targetId = String(chatItemObj.value.clientMsgID);
      return messageId === targetId || pinId === targetId;
    });
    
    if (!pinnedMsg) {
      handlePinError(null, '未找到置顶消息');
      return;
    }
    
    // 调用移除置顶接口
    const res = await useAsyncData("unpinGroupMsg", {
      groupId: nowSession.value.thirdID,
      messageId: chatItemObj.value.clientMsgID
    });
    
    if (!res) {
      handlePinError(null, '移除置顶失败：接口无响应');
      return;
    }
    
    if (isSuccessCode(res?.resultCode)) {
      createMessage('已移除置顶');

      // 本地先移除，避免接口延迟导致列表回写错误
      chatStore.removePinnedMessage(chatItemObj.value.clientMsgID);
      
      // 添加提示消息到聊天列表
      chatStore.addPinTipMessage(
        'unpin',
        userInfo,
        nowSession.value.thirdID,
        nowSession.value.thirdType
      );
      
      // 广播置顶消息刷新事件到所有窗口
      await broadcastPinnedMessagesRefresh(nowSession.value.thirdID);
      
      // 延迟刷新，给服务端一点时间更新数据
      setTimeout(async () => {
        await chatStore.refreshPinnedMessages(nowSession.value.thirdID);
      }, PIN_MESSAGE_CONFIG.REFRESH_DELAY);
    } else {
      handlePinError(null, res.resultDesc || '移除置顶失败');
    }
  } catch (error) {
    handlePinError(error, '移除置顶失败');
  } finally {
    isPinning.value = false;
  }
};


const deleteChatDialogVisible = ref(false);
const deleteChat = () => {
  deleteChatDialogVisible.value = false;
  deleteChatFromTable(chatItemObj.value);
  // 如果删除的是当前会话最后一条消息，更新左侧会话内容
  const list = chatStore.chatList || [];
  const lastMsg = list[list.length - 1];
  if (lastMsg && lastMsg.clientMsgID === chatItemObj.value.clientMsgID) {
    const prevMsg = list[list.length - 2];
    const nextContent = prevMsg ? getChatItemContent(prevMsg) : "";
    const nextTime = prevMsg?.msgTime || 0;
    updateSessionTable({
      thirdID: chatStore.nowSession.thirdID,
      thirdType: chatStore.nowSession.thirdType,
      sessionContent: nextContent,
      sessionTime: nextTime,
    });
    const target = chatStore.sessionList.find(
      (s) => String(s.thirdID) === String(chatStore.nowSession.thirdID) && Number(s.thirdType) === Number(chatStore.nowSession.thirdType)
    );
    if (target) {
      target.sessionContent = nextContent;
      target.sessionTime = nextTime;
    }
  }
  createMessage(getI18nPath('deleteSuccess'))
  // $message.success("删除");
  hideMenu();
};
const deleteChatCancel = () => {
  deleteChatDialogVisible.value = false;
  hideMenu();
};
const isMenuShow = computed(() => {
  const msg = chatItemObj.value;
  // 纯文本或自定义文本类型
  if (msg.msgType === 0 || msg.msgType === 25) return true;

  // 支持 msgType = 131
  if (msg.msgType === 131) return true;

  // 过滤掉不支持的类型
  const unsupportedTypes = [6, 2, 11];
  if (unsupportedTypes.includes(msg.msgType)) return false;

  // 图片消息有本地路径
  if (msg.msgType === 1 && msg.localUrl) return true;

  // 文件消息未下载且为发送中状态
  if (
    msg.msgType === 5 &&
    msg.fileState != 1 &&
    msg.msgState == 1
  ) return false;

  // 需要有文件URL或本地路径，且消息状态为已发送
  if ((msg.fileURL || msg.localUrl) && msg.msgState == 2) return true;

  return false;
});
const showForward = computed(() => {
  const msg = chatItemObj.value;
  // 纯文本或自定义文本类型
  if (msg.msgType === 0 || msg.msgType === 25||msg.msgType === 70||msg.msgType === 2) return true;

  // 支持 msgType = 131
  if (msg.msgType === 131) return true;

  // 支持文章消息 msgType = 69 待揭开，社区文章支持被转发
  if (msg.msgType === 69) return true;
  
  if (msg.msgType === 71) return true;

  // 过滤掉不支持的类型
  const unsupportedTypes = [6, 2, 11];
  if (unsupportedTypes.includes(msg.msgType)) return false;

  // 图片消息有本地路径
  if (msg.msgType === 1 && msg.localUrl) return true;

  // 文件消息未下载且为发送中状态
  if (
    msg.msgType === 5 &&
    msg.fileState != 1 &&
    msg.msgState == 1
  ) return false;

  // 需要有文件URL或本地路径，且消息状态为已发送
  if ((msg.fileURL || msg.localUrl) && msg.msgState == 2) return true;

  return false;
})

const fileURL = ref("");
const saveFile = async () => {
  ipcRenderer.on("save-file-response", handleSaveFileResponse);
  const {
    msgType,
    fileState,
    msgBelong,
    clientMsgID,
    localUrl,
    fileURL: originalFileURL,
  } = chatItemObj.value;

  // 检查文件状态
  if ((msgType === 5 || msgType === 13) && fileState !== 1) {
    createMessage(getI18nPath('downloadSaveTips'))
    // $message.error("请下载后在另存");
    hideMenu();
    ipcRenderer.removeListener("save-file-response", handleSaveFileResponse);
    return; // 早期返回
  }

  // 确定文件 URL
  const getFileURL = () => {
    return localUrl; // 其他情况
  };

  fileURL.value = getFileURL();
  isResponseHandled = false;
  let fileName = "";
  if (msgType == 1 || msgType == 13) {
    fileName = localUrl.substring(localUrl.lastIndexOf("/") + 1);
  }
  ipcRenderer.send(
    "save-file",
    fileURL.value,
    fileName || chatItemObj.value.fileName
  );

  hideMenu();
};

let isResponseHandled = false; // 标志位
const handleSaveFileResponse = (event, response) => {
  if (isResponseHandled) return;
  isResponseHandled = true; // 设置标志位为已处理
  if (response.success) {
    // 使用适合 Vue 3 的消息提示方式
    createMessage(getI18nPath('saveSuccess'))
    // $message.success("保存成功");
  } else {
    createMessage(response.error)
    console.log(response)
    // $message.error(response.error);
    // 如果是源文件不存在的错误，重置文件状态并触发重新下载
    if (response.noFileUrl) {
      chatItemObj.value.fileState = 0; // 重置为未下载状态
      const msgContentObj = JSON.parse(chatItemObj.value.msgContent);
      msgContentObj.fileState = 0;
      (msgContentObj.isUpload = false),
        (msgContentObj.percentage = 0),
        (msgContentObj.fileUrl = chatItemObj.value.fileUrlCdn),
        updateFileToChatOrGroup({
          thirdID: nowSession.value.thirdID,
          thirdType: nowSession.value.thirdType,
          clientMsgID: chatItemObj.value.clientMsgID,
          msgContent: JSON.stringify(msgContentObj),
        });
      // sendMessage(msgItem);
    }
  }
  ipcRenderer.removeListener("save-file-response", handleSaveFileResponse);
};
const openFile = ref("");
const openFileLocation = async () => {
  ipcRenderer.on("save-file-response", handleSaveFileResponse);
  const { msgType, fileState, msgBelong, clientMsgID, localUrl } =
    chatItemObj.value;
  // 检查文件状态
  if (msgType === 5 && fileState !== 1) {
    createMessage(getI18nPath('downloadOpen'))
    // $message.error("请下载后在打开");
    hideMenu();
    ipcRenderer.removeListener("save-file-response", handleSaveFileResponse);
    return; // 早期返回
  }
  // 确定打开的文件路径
  const getOpenFilePath = () => {
    if (msgBelong === 0) {
      return clientMsgID.includes("forword") ? localUrl : localUrl;
    }
    return localUrl; // 其他情况
  };

  openFile.value = getOpenFilePath();
  ipcRenderer.send("open-file-location", openFile.value);
  hideMenu();
  ipcRenderer.removeListener("save-file-response", handleSaveFileResponse);
};

ipcRenderer.on("file-location-response", (event, response) => {
  if (response.success === false) {
    createMessage(response.message)
    // $message.error(response.message); // 提示用户文件已移除
    // 重置文件状态为未下载
    chatItemObj.value.fileState = 0;
    chatItemObj.value.isUpload = false;
    chatItemObj.value.percentage = 0;
    const msgContentObj = JSON.parse(chatItemObj.value.msgContent);
    msgContentObj.fileState = 0;
    msgContentObj.isUpload = false;
    msgContentObj.percentage = 0;

    updateFileToChatOrGroup({
      thirdID: nowSession.value.thirdID,
      thirdType: nowSession.value.thirdType,
      clientMsgID: chatItemObj.value.clientMsgID,
      msgContent: JSON.stringify(msgContentObj),
    });
  }
});
const setCallListClick = (item) => {
  console.log(item);
  const newCallItem = {
    userNick: "@" + item.userNick,
    userId: item.userId || item.senderID, // 假设 senderID 是 userId
  };
  chatStore.setAddCallItem(newCallItem);
  hideMenu();
};
const sendMsg = async (chartType, item) => {
  hideMenu();
  const thirdID = item.userId || item.senderID;
  const data = await getNowSessionItem(thirdID);
  let sessionItem = {};
  console.log(item,data);
  if (data && data.length > 0) {
    // 如果checkThirdIDExists 为true 则不更新sessionName
    const exists = data[0].thirdID == thirdID;
    sessionItem = {
      ...data[0],
      sessionName: item.userMarkName || data[0].sessionName || item.userNick,
      sessionTime: exists ? data[0].sessionTime : new Date().getTime(),
      unreadNum: 0,
    };
  } else {
    //从本地好友列表获取用户昵称
    const friend = await window.api.getFriendByUserId(thirdID)
    let userNickname = item.markName || item.userNick;
    if(friend){
      userNickname = friend.markName || friend.userNick;
    }
    sessionItem = {
      thirdID: thirdID,
      thirdType: chartType,
      sessionPic: item.userHeadUrl,
      sessionName: userNickname,
      sessionContent: "",
      sessionTime: new Date().getTime(),
      unreadNum: 0,
      show: 0,
    };
  }
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.setLastSelectedThirdID(sessionItem.thirdID);
  if (chartType === 0) {
    chatStore.chatList = [];
    chatStore.getChaList({ thirdID: sessionItem.thirdID, isFirst: true });
  }
};
// 添加好友
const sendMoudleType =ref(false);
const greetWord = ref("");
const notesWord = ref("");
const addFriendSend = async () => {
  hideMenu();
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: chatItemObj.value.userId,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    createMessage(getI18nPath('sendSuccess'))
    sendMessage({
      messageType: 21,
      targetID: chatItemObj.value.userId,
      chartType: 0,
    });
    sendMoudleType.value = false;
  } else {
    createMessage(code2Translate(userAddFriendObj.resultCode,userAddFriendObj.resultDesc,userAddFriendObj.content.data))
  }
};
const multiSelect = () => {
  chatStore.setContextMenu({
    show: false,
  });
  chatStore.setMultiSelect(true);
  chatStore.setMultiSelectMessages([chatItemObj.value]);
}
// 显示多选功能
const showMultiSelect = computed(() => {
  return isMsgCanSelect(chatItemObj.value)
});

const locateMsg = ()=>{
  const chatList = chatStore.chatList;
  const loadedMsg = chatList.find((item) => item.clientMsgID === chatItemObj.value._id);
  if(loadedMsg){
    chatStore.locateClientMsgId = loadedMsg.clientMsgID;
  }else{
    chatStore.changeNowSession({
      thirdID: chatStore.nowSession.thirdID,
      chartType: chatStore.nowSession.thirdType,
      sessionPic: chatStore.nowSession.sessionPic,
      sessionName: chatStore.nowSession.sessionName,
      locateMsgId: chatItemObj.value._id,
      isFirst: true
    })
  }
  chatStore.setContextMenu({
    show:false
  })
}
// 支持文章、合并转发、语音、名片消息类型引用
const canQuoteMessage = computed(() => {
  return chatItemObj.value.msgType === 30 || 
         chatItemObj.value.msgType === 69 || 
         chatItemObj.value.msgType === 2 || 
         chatItemObj.value.msgType === 6||
         chatItemObj.value.msgType === 70 ||
         chatItemObj.value.msgType === 71 ||
         chatItemObj.value.msgType === 131;
});

const showTranslate = computed(()=>{
  const messageTranslateStatus = chatItemObj.value?.messageTranslateStatus
  return [MESSAGE_TYPE.TEXT,MESSAGE_TYPE.QUOTE].includes(chatItemObj.value.msgType) &&
   ![MESSAGE_TRANSLATE_STATUS.TRANSLATING,MESSAGE_TRANSLATE_STATUS.TRANSLATED,MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED].includes(messageTranslateStatus)
})
const showCancelTranslate = computed(()=>{
  const messageTranslateStatus = chatItemObj.value?.messageTranslateStatus
  return [MESSAGE_TYPE.TEXT,MESSAGE_TYPE.QUOTE].includes(chatItemObj.value.msgType) && 
  [MESSAGE_TRANSLATE_STATUS.TRANSLATING,MESSAGE_TRANSLATE_STATUS.TRANSLATED,MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED].includes(messageTranslateStatus)
})
const handleTranslate = () => {
  const { translate } = useTranslate();
  translate({
    messageId: chatItemObj.value.clientMsgID,
    nowSession: chatStore.nowSession,
    chatItem: chatItemObj.value
  })
  hideMenu()
}
const handleCancelTranslate = () => {
  const { cancelTranslate } = useTranslate();
  cancelTranslate({
    messageId: chatItemObj.value.clientMsgID,
    nowSession: chatStore.nowSession,
    chatItem: chatItemObj.value
  })
  hideMenu()
}
const handleTranslateFeeback = async () => {
  const { translateFeeback } = useTranslate();
  const userInfo = await getUserInfo();
  await translateFeeback({
    chartType:nowSession.value.thirdType,
    sendUserId:userInfo.id,
    messageId: chatItemObj.value.clientMsgID,
    messageBody: chatItemObj.value.msgContent.replace(/\n/g, ''),
    sendTime: dayjs(chatItemObj.value.msgTime).format('YYYY-MM-DD HH:mm:ss'),
    translateMessageBody:chatItemObj.value.messageTranslateContent.replace(/\n/g, ''),
    groupId:nowSession.value.thirdType==1?chatStore.nowSession.thirdID:'',
    translationLanguage:localStorage.getItem('language')
  })
  createMessage(getI18nPath('translateFeebackSuccess'))
  hideMenu()
}
// 清除当前会话的翻译状态
const clearTranslate = async()=>{
 await chatStore.clearTableMsgTranslateStatus(true)
 hideMenu()
}

// 收藏消息
const collectCurrentMessage = async () => {
  try {
    await collectMessage(chatItemObj.value, nowSession.value)
    createMessage(getI18nPath('collectSuccess'))
  } catch (error) {
    createMessage(error.message || getI18nPath('collectFailed'))
  }
  hideMenu()
}

// 检查是否可以收藏
const canCollect = computed(() => {
  return canCollectMessage(chatItemObj.value)
})
</script>
<template>
  <div class="context-menu-box" v-if="contextMenuObj.show">
    <div class="context-menu-shadow" @click="hideMenu"></div>
    <div
      ref="menuRef"
      :style="adjustedMenuPosition"
      class="context-menu"
    >
      <ul>
        <li
          @click="copy"
          v-if="
            isMenuShow &&
            chatItemObj.msgType !== 5 &&
            chatItemObj.msgType !== 13 && 
            chatItemObj.msgType !== 131
          "
        >
          {{ getI18nPath('copy') }}
        </li>
        <li @click="handleTranslate" v-if="showTranslate">{{ getI18nPath('translate') }}</li>
        <li @click="handleCancelTranslate" v-if="showCancelTranslate">{{ getI18nPath('originalText') }}</li>
        
        <li
          @click="forward"
          v-if="showForward && online"
        >
          {{ getI18nPath('forward') }}
        </li>
        <li @click="pinMessage" v-if="nowSession.thirdType === 1 && chatStore.hasRevokePermission && !chatItemObj.isQuoteMessage">
          {{ isPinnedMessage ? getI18nPath('removeStick') : getI18nPath('stick') }}
        </li>
        <!-- 多选 -->
        <li @click="multiSelect" v-if="showMultiSelect">{{ getI18nPath('multiSelect') }}</li>
        <li @click="quote" v-if="isMenuShow || canQuoteMessage">
          {{ getI18nPath('quote') }}
        </li>
        <li @click="collectCurrentMessage" v-if="canCollect">
          {{ getI18nPath('collect') }}
        </li>
        <li
          @click="saveFile"
          v-if="
            isMenuShow &&
            ((chatItemObj.msgType == 5 && chatItemObj.fileState == 1) ||
              chatItemObj.msgType == 1 ||
              chatItemObj.msgType == 13)
          "
        >
          {{ getI18nPath('saveAs') }}
        </li>
        <li
          @click="revoke"
          v-if="
            (chatItemObj.msgType !== 131 && chatItemObj.msgBelong === 0 &&
            showRevoke &&
            chatItemObj.msgState == 2) ||
            (!chatItemObj.isQuoteMessage && chatStore.hasRevokePermission)
          "
        >
          {{ getI18nPath('reCall') }}
        </li>
        <li
          @click="openFileLocation"
          v-if="
            (chatItemObj.msgType == 5 && chatItemObj.fileState == 1) ||
            chatItemObj.msgType == 1 ||
            (chatItemObj.msgType == 13 && chatItemObj.fileState == 1)
          "
        >
          {{ getI18nPath('showInFolder') }}
        </li>
        <li v-if="!chatItemObj.isQuoteMessage" @click="deleteChatDialogVisible = true">{{ getI18nPath('delete') }}</li>
        <li v-if="chatItemObj.isQuoteMessage" @click="locateMsg">{{ getI18nPath('locateMsg') }}</li>
        <li @click="handleTranslateFeeback" v-if="showCancelTranslate">{{ getI18nPath('translateFeeback') }}</li>
        <li v-if="showCancelTranslate" @click="clearTranslate">{{ getI18nPath('cancelAll') }}</li>
      </ul>

      <canvas ref="canvas" style="display: none"></canvas>
      <el-dialog
        v-model="deleteChatDialogVisible"
        :title="getI18nPath('warning')"
        width="300"
        center
      >
        <span> {{ getI18nPath('deleteTips') }} </span>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="deleteChatCancel">{{ getI18nPath('cancel') }}</el-button>
            <el-button type="primary" @click="deleteChat">{{ getI18nPath('confirm') }}</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
  <div v-if="contextMenuObj.avatarRightShow" class="context-menu-box">
    <div class="context-menu-shadow" @click="hideMenu"></div>
    <div
      :style="{ top: `${contextMenuObj.y}px`, left: `${contextMenuObj.x}px` }"
      class="context-menu"
    >
      <ul>
        <li v-if="chatItemObj.isFriend" @click="sendMsg(0, chatItemObj)">
          {{ getI18nPath('sendMsg') }}
        </li>
        <li v-else @click="sendMoudleType = true">{{ getI18nPath('addFriend') }}</li>
        <li @click="setCallListClick(chatItemObj)">
          @{{
            chatItemObj.markName || chatItemObj.nickName || chatItemObj.userNick
          }}
        </li>
      </ul>
    </div>
    <el-dialog
      v-model="sendMoudleType"
      :title="getI18nPath('sendFriendInfo')"
      align-top
      style="width: 30%; border-radius: 10px"
      @close="cancle"
    >
      <el-space direction="vertical" alignment="start">
        <el-input
          v-model="greetWord"
          :placeholder="getI18nPath('sendGreet')"
          maxlength="32"
        >
          <template #prepend>{{ getI18nPath('greeting') }}</template>
        </el-input>
        <el-input v-model="notesWord" :placeholder="getI18nPath('setFriendNotes')" maxlength="15">
          <template #prepend>{{ getI18nPath('friendNotes') }}</template>
        </el-input>
      </el-space>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="sendMoudleType = false">{{ getI18nPath('cancel') }}</el-button>
          <el-button type="primary" @click="addFriendSend">{{ getI18nPath('send') }}</el-button>
        </div>
      </template>
    </el-dialog>
    
  </div>
  <el-dialog
    v-model="showRevokeDialog"
    :title="getI18nPath('confirmRevoke')"
    align-center
    width="300"
    destroy-on-close
    @close="showRevokeDialog = false;revokeReason=''"
  >
    <div>{{getI18nPath('messageContent')}}:</div>
    <div class="revokeContentContain">{{ getChatItemContent(chatItemObj) }}</div>
    <el-input v-model="revokeReason" style="width: 100%" :placeholder="getI18nPath('inputRevokeReason')" />

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="showRevokeDialog = false">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" @click="managerRevoke">{{ getI18nPath('confirm') }}</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 置顶确认对话框 -->
  <el-dialog
    v-model="showPinDialog"
    title="确认置顶"
    align-center
    width="300"
    destroy-on-close
    @close="showPinDialog = false"
  >
    <div>确定要置顶这条消息吗？</div>
    <div class="revokeContentContain">{{ getPinMessageContent(chatItemObj) }}</div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="showPinDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmPinMessage">确认</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 移除置顶确认对话框 -->
  <el-dialog
    v-model="showUnpinDialog"
    title="确认移除置顶"
    align-center
    width="300"
    destroy-on-close
    @close="showUnpinDialog = false"
  >
    <div>确定要移除这条消息的置顶吗？</div>
    <div class="revokeContentContain">{{ getPinMessageContent(chatItemObj) }}</div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="showUnpinDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmUnpinMessage">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped lang="less">
.context-menu-box {
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
}
.context-menu {
  position: absolute;
  background-color: #f7f7f7;
  border: 0.6px solid #cccbcb;
  z-index: 1000;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
  padding: 6px 0;
}

.context-menu ul {
  list-style-type: none;
  margin: 0;
  padding: 0;
}

.context-menu li {
  padding: 8px 14px;
  cursor: pointer;
  color: #1a1a1a;
  font-size: calc(var(--global-font-size) * 0.875);
  margin: 0 6px;
  border-radius: 4px;
}

.context-menu li:hover {
  background-color: #054ea8d0;
  color: #fff;
}
.context-menu-shadow {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 999;
}
.revokeContentContain{
  margin:10px 0 ;
  line-height: 1.5;
  -webkit-line-clamp: 2; 
  overflow: hidden; 
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-box-orient: vertical;
}
</style>
