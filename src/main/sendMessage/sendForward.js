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
import FriendManager from "../SQLite/friendManager";
import GroupUserManager from "../SQLite/groupUserManager";

function pickExistingOriginAuthor(rawMsg) {
  return (
    rawMsg?.messageBody?.messageOriginAuthor ??
    rawMsg?.messageOriginAuthor ??
    rawMsg?.messageBody?.messageOriginAuthorJson
  );
}

function pickFirstNonEmptyString(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return "";
}

function buildOriginAuthorFromRaw(rawMsg) {
  const userInfo = store.get(`state.userInfo`) || {};

  const nestedUser = rawMsg?.user ?? rawMsg?.fromUser ?? rawMsg?.senderUser ?? rawMsg?.sender ?? null;

  const rawSenderId =
    rawMsg?.userBody?.userId ??
    nestedUser?._id ??
    nestedUser?.id ??
    nestedUser?.userId ??
    rawMsg?.userId ??
    rawMsg?.senderID ??
    rawMsg?.sendUserId ??
    rawMsg?.senderId;

  const isSelf =
    rawMsg?.msgBelong === 0 ||
    rawMsg?.isSelf === true ||
    (userInfo?.id && rawSenderId && Number(rawSenderId) === Number(userInfo.id));

  if (isSelf) {
    if (!userInfo?.id) return null;
    return {
      avatar: userInfo.userHeadUrl,
      name: pickFirstNonEmptyString(userInfo.userNick, userInfo.userName),
      userId: userInfo.id,
    };
  }

  const userId = rawSenderId;
  const avatar =
    rawMsg?.userHeadUrl ??
    rawMsg?.avatar ??
    rawMsg?.userBody?.userHeadUrl ??
    rawMsg?.userBody?.avatar ??
    nestedUser?.userHeadUrl ??
    nestedUser?.avatar;
  const name = pickFirstNonEmptyString(
    rawMsg?.userNick,
    rawMsg?.senderUserNick,
    rawMsg?.nickName,
    rawMsg?.markName,
    rawMsg?.userName,
    rawMsg?.senderUserName,
    rawMsg?.userBody?.userNick,
    rawMsg?.userBody?.userName,
    rawMsg?.userBody?.name,
    nestedUser?.userNick,
    nestedUser?.userName,
    nestedUser?.name
  );

  if (!userId && !name && !avatar) return null;
  return {
    avatar,
    name,
    userId,
  };
}

async function buildOriginAuthorFromDbFallback(rawMsg) {
  const senderIdRaw =
    rawMsg?.senderID ??
    rawMsg?.senderId ??
    rawMsg?.sendUserId ??
    rawMsg?.userId ??
    rawMsg?.userBody?.userId;

  const senderId = senderIdRaw != null ? Number(senderIdRaw) : null;
  if (!senderId || Number.isNaN(senderId)) return null;

  const userInfo = store.get(`state.userInfo`) || {};
  if (userInfo?.id && Number(userInfo.id) === senderId) {
    return {
      avatar: userInfo.userHeadUrl,
      name: pickFirstNonEmptyString(userInfo.userNick, userInfo.userName),
      userId: userInfo.id,
    };
  }

  const chartType = rawMsg?.chartType;
  const groupIdRaw = rawMsg?.groupId ?? rawMsg?.targetID ?? rawMsg?.sessionID;
  const groupId = groupIdRaw != null ? Number(groupIdRaw) : null;

  // 群聊：优先用群成员表补齐昵称/头像
  if (chartType === 1 && groupId && !Number.isNaN(groupId)) {
    try {
      const rows = await GroupUserManager.getUserByGroupIdAndUserIds(groupId, [senderId]);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (row) {
        const name = pickFirstNonEmptyString(
          row.userMarkName,
          row.userGroupNick,
          row.userNick,
          row.userName
        );
        const avatar = row.userHeadUrl || row.userGroupHead || "";
        return { avatar, name, userId: senderId };
      }
    } catch (e) {
      // ignore and fall through
    }
  }

  // 单聊：用好友表补齐
  try {
    const friend = await FriendManager.getFriendByUserId(senderId);
    if (friend) {
      const name = pickFirstNonEmptyString(
        friend.markName,
        friend.userNick,
        friend.userName
      );
      const avatar = friend.userHeadUrl || "";
      return { avatar, name, userId: senderId };
    }
  } catch (e) {
    // ignore
  }

  // 兜底：至少带上 userId
  return { avatar: "", name: "", userId: senderId };
}

function toOriginAuthorJsonString(value) {
  if (value == null) return null;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch (e) {
    try {
      return String(value);
    } catch (e2) {
      return null;
    }
  }
}

function ensureOriginAuthorOnSocketMsg(socketMsg, originAuthor) {
  if (!socketMsg || typeof socketMsg !== "object") return;
  if (!socketMsg.messageBody || typeof socketMsg.messageBody !== "object") {
    socketMsg.messageBody = {};
  }

  const existing = socketMsg.messageBody.messageOriginAuthor;
  if (existing != null) {
    if (typeof existing === "string") return;
    const existingJson = toOriginAuthorJsonString(existing);
    if (existingJson != null) {
      socketMsg.messageBody.messageOriginAuthor = existingJson;
    }
    return;
  }

  const originAuthorJson = toOriginAuthorJsonString(originAuthor);
  if (originAuthorJson == null) return;
  socketMsg.messageBody.messageOriginAuthor = originAuthorJson;
}

function normalizeOriginAuthorToObject(raw) {
  if (raw == null) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    return null;
  }
}

function normalizeOriginAuthorInForwardList(messageList) {
  if (!Array.isArray(messageList)) return;
  messageList.forEach((group) => {
    if (!Array.isArray(group)) return;
    group.forEach((msg) => {
      if (!msg || typeof msg !== "object") return;
      const body = msg.messageBody;
      if (!body || typeof body !== "object") return;
      const normalized = normalizeOriginAuthorToObject(body.messageOriginAuthor);
      if (normalized) {
        body.messageOriginAuthor = normalized;
      }
    });
  });
}

function normalizeMergedOriginAuthors(msgList) {
  if (!Array.isArray(msgList)) return;
  msgList.forEach((msg) => {
    if (!msg || typeof msg !== "object") return;
    const raw = msg.messageOrigin;
    const normalized = normalizeOriginAuthorToObject(raw);
    if (normalized) {
      msg.messageOrigin = normalized;
    }
  });
}

function redactForwardPayload(payload) {
  const seen = new WeakSet();
  const redactKey = (key) => /authorization|signature/i.test(String(key));

  const walk = (value) => {
    if (value && typeof value === "object") {
      if (seen.has(value)) return "[Circular]";
      seen.add(value);

      if (Array.isArray(value)) {
        return value.map(walk);
      }

      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (redactKey(k)) {
          out[k] = "[REDACTED]";
        } else {
          out[k] = walk(v);
        }
      }
      return out;
    }
    return value;
  };

  return walk(payload);
}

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
  const totalCount = Array.isArray(messageList)
    ? messageList.reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
    : 0;
  let debugOriginAuthor = null;
  store.set('oneForwarding', true)
  try {
    for (let y = 0; y < messageList.length; y++) {
      const value = messageList[y];
      for (let i = 0; i < value.length; i++) {
        const rawMsg = value[i];
        const existingOriginAuthor = pickExistingOriginAuthor(rawMsg);
        let originAuthor = existingOriginAuthor ?? buildOriginAuthorFromRaw(rawMsg);
        if (originAuthor == null) {
          originAuthor = await buildOriginAuthorFromDbFallback(rawMsg);
        }
        if (totalCount === 1 && y === 0 && i === 0) {
          debugOriginAuthor = originAuthor;
        }

        if (value[i].messageType === MESSAGETYPE.TEXT) {
          // 标记该消息为转发产生，便于渲染端在插入时避免滚动到底部
          value[i].isForwarding = true;
          await insertChart(value[i]);
          await updateChartSession(value[i]);
          value[i] = getTextMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        } else if (value[i].messageType === MESSAGETYPE.IMAGE) {
          const data = JSON.parse(JSON.stringify(value[i]));
          // data.messageBody.imageUrl = data.localUrl
          data.isForwarding = true;
          await insertImageChat(data);
          value[i] = getImageMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        } else if (value[i].messageType === MESSAGETYPE.FILE) {
          // 插入的是远端的了
          value[i].isForwarding = true;
          await insertFileChat(value[i]);
          value[i] = fileMsgToSocketMsg(value[i], true);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        } else if (value[i].messageType === MESSAGETYPE.VIDEO) {
          value[i].isForwarding = true;
          await insertFileChat(value[i]);
          // video 转 socket 时会重新组装 messageBody，需要提前写入并由 videoMsgToSocketMsg 透传
          if (!value[i].messageBody || typeof value[i].messageBody !== "object") {
            value[i].messageBody = {};
          }
          // 统一要求 messageOriginAuthor 为 JSON 字符串
          const existingVideoOriginAuthor = value[i].messageBody.messageOriginAuthor;
          if (existingVideoOriginAuthor != null) {
            if (typeof existingVideoOriginAuthor !== "string") {
              const existingJson = toOriginAuthorJsonString(existingVideoOriginAuthor);
              if (existingJson != null) {
                value[i].messageBody.messageOriginAuthor = existingJson;
              }
            }
          } else {
            const originAuthorJson = toOriginAuthorJsonString(originAuthor);
            if (originAuthorJson != null) {
              value[i].messageBody.messageOriginAuthor = originAuthorJson;
            }
          }
          sendVideoMsg(value[i]);
        } else if (value[i].messageType === MESSAGETYPE.OUTLINK) {
          value[i].isForwarding = true;
          await insertOutLinkChart(value[i]);
          await updateOutLinkSession(value[i]);
          value[i] = getOutLinkMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        } else if (value[i].messageType === MESSAGETYPE.ARTICLE) {
          value[i].isForwarding = true;
          await insertArticleChart(value[i]);
          await updateArticleSession(value[i]);
          value[i] = getArticleMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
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
          value[i] = getCardMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        } else if (value[i].messageType === MESSAGETYPE.SYSTEM_FORWARD) {
          await insertSystemForwardMsg(value[i]);
          value[i] = getSystemForwardMsg(value[i]);
          ensureOriginAuthorOnSocketMsg(value[i], originAuthor);
        }
      }
    }
    normalizeOriginAuthorInForwardList(messageList);
    const socketMsg = getSendForwardMessage(messageList);
    // 仅在“转发 1 条消息”时打印完整消息体（带脱敏），避免刷屏/泄露敏感信息
    try {
    
      if (totalCount === 1) {
        const first = Array.isArray(messageList) ? messageList?.[0]?.[0] : null;
      }
    } catch (e) {
      // ignore debug print errors
    }
    sendMsg(socketMsg);
  } catch (error) {
    console.error('sendForwardOneByOne error', error)
    store.set('oneForwarding', false)
  } finally {
    store.set('oneForwarding', false)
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
    const originAuthorRaw = item.messageOrigin || item.messageOriginAuthor;
    const originAuthorObj = normalizeOriginAuthorToObject(originAuthorRaw);
    if (originAuthorObj) {
      target.messageOrigin = originAuthorObj;
    } else if (originAuthorRaw != null) {
      if (typeof originAuthorRaw === "string") {
        target.messageOrigin = originAuthorRaw;
      } else {
        try {
          target.messageOrigin = JSON.stringify(originAuthorRaw);
        } catch (e) {
          // ignore invalid origin payload
        }
      }
    }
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
  normalizeMergedOriginAuthors(msgList);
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
        messageId: item.messageId,
        clientMessageId: item.clientMessageId,
        msgContent: JSON.stringify(msgList),
        msgTime: msgTime,
        messageType: 30,
        chartType: item.chartType,
        sendUserId: userInfo.id,
        userIdList: [],
        msgRiskInfo: item.msgRiskInfo,
      },
    };
    if (item.chartType === 0) {
      socketMsg.friendUserId = item.targetID
    } else if (item.chartType === 1) {
      socketMsg.groupId = item.targetID
    }
      try {
        const first = Array.isArray(msgList) ? msgList[0] : null;
        if (first && first.messageOrigin != null) {
          console.log('合并转发messageOrigin类型:', typeof first.messageOrigin, first.messageOrigin);
        }
      } catch (e) {
        // ignore debug errors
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
