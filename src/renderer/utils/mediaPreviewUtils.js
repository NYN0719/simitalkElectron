/**
 * 媒体预览相关工具方法
 */

import { collectMessage,createImageMessage,createVideoMessage } from "@/composables/useCollection";
import { MESSAGE_TYPE, MESSAGE_MAX_LENGTH, FORWARD_MSG_TYPE, PREVIEW_MODULE } from "@/constants";
import { getUserInfo } from "@/store";

const { ipcRenderer } = window.electron;
// 处理媒体数据，解析msgContent字段
const handleMediaData = (mediaData) => {
  if (!mediaData) return null;
  if(mediaData.msgContent && typeof mediaData.msgContent === 'string'){
      const msgContent = JSON.parse(mediaData.msgContent);
      Object.assign(mediaData, msgContent);
    }
  return mediaData;
}
/**
 * 使用系统默认方式打开文件
 * @param {Object} mediaData - 媒体数据对象
 * @param {Function} getI18nPath - 国际化方法
 * @param {Function} createMessage - 消息提示方法
 * @returns {Promise<void>}
 */
export async function openFileInSystem(mediaData, getI18nPath, createMessage) {
  try {
    const localUrl = mediaData.localUrl || mediaData.src?.replace('file://', '');
    if (!localUrl) {
      createMessage(getI18nPath('fileNotFound'));
      return;
    }
    await ipcRenderer.invoke('open-file', localUrl);
  } catch (error) {
    console.error('Open in system error:', error);
    createMessage(getI18nPath('openFailed'));
  }
}

/**
 * 复制媒体文件到剪贴板
 * 支持本地路径和网络URL
 * 图片会复制为图片格式，其他文件复制文件路径文本
 * @param {Object} mediaData - 媒体数据对象
 * @param {Function} getI18nPath - 国际化方法
 * @param {Function} createMessage - 消息提示方法
 * @returns {Promise<void>}
 */
export async function copyFileToClipboard(mediaData, getI18nPath, createMessage) {
  try {
    // 优先使用本地路径，如果没有则使用线上路径
    let mediaPath = mediaData.localUrl || mediaData.src?.replace('file://', '');
    
    // 如果本地路径不存在，尝试使用线上路径
    if (!mediaPath && mediaData.oriFileUrl) {
      mediaPath = mediaData.oriFileUrl;
    }
    
    if (!mediaPath) {
      createMessage(getI18nPath('fileNotFound'));
      return;
    }
    
    const result = await ipcRenderer.invoke('copy-media-to-clipboard', mediaPath);
    
    if (result.success) {
      createMessage(getI18nPath('copySuccess'));
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('Copy file error:', error);
    createMessage(getI18nPath('copyFailed'));
  }
}

/**
 * 定位到聊天位置
 * @param {Object} mediaData - 媒体数据对象
 * @param {Function} getI18nPath - 国际化方法
 * @param {Function} createMessage - 消息提示方法
 * @param {Object} options - 可选配置
 * @param {boolean} options.closeWindow - 是否关闭当前窗口，默认true
 */
export function locateToChatPosition(mediaData, getI18nPath, createMessage, options = {}) {
  const { closeWindow = true } = options;
  
  if (!mediaData.clientMsgID || !mediaData.sessionID) {
    createMessage(getI18nPath('locateFailed'));
    return;
  }
  
  ipcRenderer.send('notifyMainWindow', {
    method: 'changeNowSession',
    focus: true,
    data: {
      thirdID: mediaData.sessionID,
      chartType: mediaData.chatType,
      locateMsgId: mediaData.clientMsgID,
      isFirst: true
    }
  });
  
  // 关闭预览窗口
  if (closeWindow) {
    window.close();
  }
}

/**
 * 转发消息
 * 只支持图片和视频类型
 * @param {Object} mediaData - 媒体数据对象
 * @param {Function} getI18nPath - 国际化方法
 * @param {Function} createMessage - 消息提示方法
 * @returns {Object} 返回转发配置数据，供父组件打开转发弹窗
 */
export async function forwardMediaMessage(mediaData, getI18nPath, createMessage,{module=PREVIEW_MODULE.CHAT}) {
  if (!mediaData) return null;
  let forwardMsgList = []
  if(module == PREVIEW_MODULE.CHAT){
    const msgType = mediaData.msgType || mediaData.messageType;
    Object.assign(mediaData, {msgType: msgType});
    forwardMsgList = [mediaData];
   // todo: hebing消息不支持转发 若需要，需要重新构建数据结构 
  } else if(module == PREVIEW_MODULE.COLLECT){
    // 收藏的转发
    const type = mediaData.type;
    const userInfo = await getUserInfo();
    if(type === 'image'){
      forwardMsgList = createImageMessage(mediaData,userInfo);
    }else if(type === 'video'){
      forwardMsgList = createVideoMessage(mediaData,userInfo);
    }
  }
  
  // 返回转发配置数据
  return {
    forwardMsgList: forwardMsgList,
    forwardType: FORWARD_MSG_TYPE.SINGLE
  };
}

/**
 * 收藏消息
 * @param {Object} mediaData - 媒体数据对象
 * @param {Function} getI18nPath - 国际化方法
 * @param {Function} createMessage - 消息提示方法
 * @returns {Promise<void>}
 */
export async function collectMediaMessage(mediaData, getI18nPath, createMessage) {
    if (!mediaData) return;
    console.log("mediaData in collectMediaMessage:", mediaData);
    const chatItem = handleMediaData(mediaData);
    const nowSession = {
        thirdID: mediaData.sessionID,
        thirdType: mediaData.chatType
    }
  try {
    await collectMessage(chatItem, nowSession);
    createMessage(getI18nPath('collectSuccess'));
  } catch (error) {
    console.error('Collect message error:', error);
    const errorMsg = error.message || getI18nPath('collectFailed');
    createMessage(errorMsg);
  }
}

/**
 * 获取本地文件路径
 * @param {Object} mediaData - 媒体数据对象
 * @returns {string|null} 本地文件路径
 */
export function getLocalFilePath(mediaData) {
  return mediaData?.localUrl || mediaData?.src?.replace('file://', '') || null;
}

/**
 * 判断是否为图片类型
 * @param {Object} mediaData - 媒体数据对象
 * @returns {boolean}
 */
export function isImageType(mediaData) {
  return mediaData?.type === 'image';
}

/**
 * 判断是否为视频类型
 * @param {Object} mediaData - 媒体数据对象
 * @returns {boolean}
 */
export function isVideoType(mediaData) {
  return mediaData?.type === 'video';
}
