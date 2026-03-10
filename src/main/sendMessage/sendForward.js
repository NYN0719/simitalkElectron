/*
 * @Author: your name
 * @Date: 2024-10-15 15:43:41
 * @LastEditTime: 2025-02-20 16:37:46
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendForward.js
 */
import { sendMsg } from "../socket/index.js";
import { getTextMsg, insertChart, updateChartSession } from "./sendTextMsg.js";
import { getImageMsg, insertImageChat } from "./sendImageMsg.js";
import { insertFileChat } from "./sendFileMsg.js";
import { fileMsgToSocketMsg } from "./uitls/msgToSocketMsg.js";
import { MESSAGETYPE } from "../constant.js";
import { sendVideoMsg } from "./sendVideoMsg.js";
import { getOutLinkMsg, insertOutLinkChart, updateOutLinkSession } from "./sendOutLink.js";
import { getArticleMsg, insertArticleChart, updateArticleSession } from "./sendArticleMsg.js";
import { store } from "../ele-store";
import sendHeBingMessage from "./sendHeBingMessage.js";
import { msgRiskInfoToEarlywarningKeyword } from "../sensitiveWordsManager";
import { getCardMsg } from "./sendCardMsg";
import { getSystemForwardMsg, insertSystemForwardMsg } from "./sendSystemForwardMsg.js";
import { messageIdGenerator } from "../utils/index.js";

// 逐条转发 单条转发
async function sendForward(data) {
  const { forwardMsgType } = data;
  if (forwardMsgType && forwardMsgType == "merged") {
    sendMergedForward(data);
  } else {
    sendForwardOneByOne(data);
  }
}

async function sendForwardOneByOne(data) {
  const { messageList } = data;
  store.set('oneForwarding', true)
  try {
    for (let y = 0; y < messageList.length; y++) {
      const value = messageList[y];
      for (let i = 0; i < value.length; i++) {
        ensureForwardClientMessageId(value[i]);
        if (value[i].messageType === MESSAGETYPE.TEXT) {
          // 标记该消息为转发产生，便于渲染端在插入时避免滚动到底部
          value[i].isForwarding = true;
          await insertChart(value[i]);
          await updateChartSession(value[i]);
          value[i] = getTextMsg(value[i]);
          normalizeForwardClientMessageId(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.IMAGE) {
          const data = JSON.parse(JSON.stringify(value[i]));
          // data.messageBody.imageUrl = data.localUrl
          data.isForwarding = true;
          await insertImageChat(data);
          value[i] = getImageMsg(value[i]);
          normalizeForwardClientMessageId(value[i], data);
        } else if (value[i].messageType === MESSAGETYPE.FILE) {
          // 插入的是远端的了
          value[i].isForwarding = true;
          await insertFileChat(value[i]);
          value[i] = fileMsgToSocketMsg(value[i], true);
          normalizeForwardClientMessageId(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.VIDEO) {
          value[i].isForwarding = true;
          await insertFileChat(value[i]);
          sendVideoMsg(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.OUTLINK) {
          value[i].isForwarding = true;
          await insertOutLinkChart(value[i]);
          await updateOutLinkSession(value[i]);
          value[i] = getOutLinkMsg(value[i]);
          normalizeForwardClientMessageId(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.ARTICLE) {
          value[i].isForwarding = true;
          await insertArticleChart(value[i]);
          await updateArticleSession(value[i]);
          value[i] = getArticleMsg(value[i]);
          normalizeForwardClientMessageId(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.CARD) {
          const visitingCard = JSON.parse(value[i].msgContent);
          const localData = { ...value[i] };
          localData.msgContent = JSON.stringify({
            cardNick: visitingCard.userNick,
            cardName: visitingCard.userName,
            cardAvatarURL: visitingCard.userHeadUrl,
            cardID: visitingCard.userId,
            cardAccount: visitingCard.userAccount,
          })
          localData.isForwarding = true;
          await insertChart(localData);
          await updateChartSession(localData);
          console.log('value[i]', getCardMsg(value[i]))
          value[i] = getCardMsg(value[i]);
          normalizeForwardClientMessageId(value[i], localData);
        } else if (value[i].messageType === MESSAGETYPE.SYSTEM_FORWARD) {
          await insertSystemForwardMsg(value[i]);
          value[i] = getSystemForwardMsg(value[i]);
          normalizeForwardClientMessageId(value[i]);
        }
      }
    }

    const socketMsg = getSendForwardMessage(messageList);
    sendMsg(socketMsg);
  } catch (error) {
    console.error('sendForwardOneByOne error', error)
    store.set('oneForwarding', false)
  } finally {
    store.set('oneForwarding', false)
  }
}

function normalizeForwardClientMessageId(message, fallbackSource) {
  if (!message) return;
  const fallbackMsgId = fallbackSource?.messageBody?.clientMessageId || fallbackSource?.msgID || fallbackSource?.clientMessageId;
  if (!message.messageBody) {
    message.messageBody = {};
  }
  if (!message.messageBody.clientMessageId) {
    message.messageBody.clientMessageId = message.msgID || message.clientMessageId || fallbackMsgId || messageIdGenerator();
  }
}

function ensureForwardClientMessageId(rawMsg) {
  if (!rawMsg) return;
  if (!rawMsg.messageBody) {
    rawMsg.messageBody = {};
  }
  if (!rawMsg.messageBody.clientMessageId) {
    const newId = rawMsg.msgID || rawMsg.clientMessageId || messageIdGenerator();
    rawMsg.messageBody.clientMessageId = newId;
    rawMsg.msgID = newId;
  }
}

// 合并转发
async function sendMergedForward(data) {
  const userInfo = store.get(`state.userInfo`);
  const { userList, messageList } = data;
  const msgList = messageList.map((item) => {
    let user = {};
    // 自己发的
    if (item.msgBelong === 0) {
      user = {
        _id: userInfo.id,
        name: userInfo.userName,
        avatar: userInfo.userHeadUrl,
        userGroupNick: "",
        userNick: userInfo.userNick,
      };
    } else {
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: item.userName ?? item.nickName,
        avatar: item.userHeadUrl ?? item.avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: item.userNick ?? "",
      };
    }
    // 
    let quoteData = item.quoteData ?? ''
    if (quoteData && typeof quoteData === 'string') {
      try {
        quoteData = JSON.parse(quoteData)
        // 确保解析后是对象，而不是字符串或其他类型
        if (typeof quoteData !== 'object' || quoteData === null) {
          quoteData = {}
        }
        if (quoteData.text && Array.isArray(quoteData.text) && item.quotedMsgInfo) {
          quoteData.text = item.quotedMsgInfo.msgContent
        }
        quoteData.revoked = item?.revoked ?? false
      } catch (e) {
        // 如果解析失败，使用空对象
        quoteData = {}
        quoteData.revoked = item?.revoked ?? false
      }
    } else if (quoteData && typeof quoteData === 'object' && quoteData !== null) {
      // 如果 quoteData 已经是对象，直接设置 revoked
      quoteData.revoked = item?.revoked ?? false
      // 兼容移动端
      if (quoteData.text && Array.isArray(quoteData.text) && item.quotedMsgInfo) {
        quoteData.text = item.quotedMsgInfo.msgContent
      }
    } else {
      // 如果 quoteData 为空或无效，初始化为空对象
      quoteData = {}
      quoteData.revoked = item?.revoked ?? false
    }

    const target = {
      _id: item.clientMsgID,
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      createdAt: item.msgTime || item.createdAt,
      msgTime: item.msgTime,
      user,
      earlywarningKeyword: msgRiskInfoToEarlywarningKeyword(item.msgRiskInfo),
      quoteData: JSON.stringify(quoteData)
    };
    // 图片
    if (item.msgContent) {
      if (item.msgType === MESSAGETYPE.IMAGE) {
        const parseMsgContent = JSON.parse(item.msgContent);
        const imageMsg = {
          ...item,
          image: parseMsgContent.thumbURL,
          imageHeight: parseMsgContent.picHeight,
          imageWidth: parseMsgContent.picWidth,
          originalURL: parseMsgContent.picOriginalURL,
          thumbWidth: parseMsgContent.thumbWidth,
          thumbHeight: parseMsgContent.thumbHeight,
          picSuffix: parseMsgContent.picSuffix,
          // pc没有这两个字段, 不加的话，移动端点击大图不显示，暂时使用picOriginalURL
          fileReduceUrl: parseMsgContent.picOriginalURL,
          // picName:parseMsgContent.picName,
          localUrl: parseMsgContent.localUrl
        };
        Object.assign(target, imageMsg);
      } else if (item.msgType === MESSAGETYPE.VIDEO) {
        const fileSuffix = item.fileSuffix
        let videoName = item.fileName
        if (!videoName.includes(fileSuffix)) {
          videoName = videoName + '.' + fileSuffix
        }
        const videoMsg = {
          ...item,
          video: item.fileURL,
          videoImage: item.videoImageUrl,
          fileSize: item.fileSize,
          videoImageHeight: 1920,
          videoImageWidth: 1080,
          videoName: videoName,
          isState: item.msgState,
        };
        Object.assign(target, videoMsg);
      } else if (item.msgType === MESSAGETYPE.FILE) {
        const fileMsg = {
          ...item,
          File: {
            ...item.File,
            fileName: item.fileName,
            fileSize: item.fileSize,
            fileSuffix: item.fileSuffix,
            type: item.fileType,
            uri: item.fileURL,
          },
        };
        Object.assign(target, fileMsg);
      } else if (item.msgType === MESSAGETYPE.OUTLINK) {
        const outLinkMsg = {
          messageType: item.msgType,
          linkContent: item.msgContent,
        };
        Object.assign(target, outLinkMsg);
      } else if (item.msgType === MESSAGETYPE.SYSTEM_FORWARD) {
        const systemForwardMsg = {
          messageType: item.msgType,
          msgContent: item.msgContent,
          simiOfficialContent: item.msgContent
        };
        Object.assign(target, systemForwardMsg);
      }
    }
    return target;
  });
  let msgTime = Date.now();
  for (let i = 0; i < userList.length; i++) {
    const item = userList[i]
    const socketMsg = {
      objectType: "1",
      messageType: 30,
      chartType: item.chartType,
      sendUserId: userInfo.id,
      clientTableId: item.targetID,
      msgTime: msgTime,
      mergedForward: true,//前端使用
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.countryCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      messageBody: {
        clientMessageId: item.clientMessageId,
        messageContent: JSON.stringify(msgList),
        messageId: item.messageId,
      },
    };
    // 用户
    if (item.chartType === 0) {
      socketMsg.friendUserId = item.targetID;
    } else {
      // 群聊
      socketMsg.groupId = item.targetID;
    }
    sendMsg(socketMsg);
    // 接受消息，和发送一样处理
    await sendHeBingMessage(socketMsg);
  };
}

function getSendForwardMessage(messageList) {
  return {
    objectType: "7",
    messageList,
  };
}

export { sendForward, sendMergedForward };
