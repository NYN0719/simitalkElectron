import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { updateSessionToTableAndNotifyRenderer } from '../handleMessage/session'
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'
import { imgMsgBodyToMsgContent } from './uitls/msgBodyToMsgContent.js'
import { getI18nMainPath } from "../utils/i18n";
import FriendManager from "../SQLite/friendManager";
import GroupManager from "../SQLite/groupManager";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'

async function sendImageMsg(data) {
  const userInfo = store.get(`state.userInfo`)
  const { msgContentString,msgContent } = imgMsgBodyToMsgContent(data)
  if (data.chartType === 0) {
    //修改图片消息数据
    await ChatManager.updateChatData(data.messageBody.clientMessageId,data.targetID, { msgContent: msgContentString })
    let socketMsg = {
      objectType: 1,
      chartType: data.chartType,
      messageType: data.messageType,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.userCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      friendUserId: data.targetID,
      messageBody: {
        ...data.messageBody
      },
    };
    
      // 发送消息
      await sendMsg(socketMsg)
      // 私聊消息发送后更新状态
      await updateDataChat({
        thirdID: data.targetID,
        clientMsgID: data.messageBody.clientMessageId,
        msgContent: msgContentString, 
        msgState: 2, // 更新消息状态为发送成功
        ...msgContent
      })
    
  } else if (data.chartType === 1) {
    //修改图片消息数据
    await ChatManager.updateChatData(data.messageBody.clientMessageId,data.targetID, { msgContent: msgContentString })
    const socketMsg = {
      objectType: 1,
      chartType: data.chartType,
      messageType: data.messageType,
      sendUserId: userInfo.id,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.userCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      groupId: data.targetID,
      messageBody: {
        ...data.messageBody
      },
    }
      // 发送消息
      await sendMsg(socketMsg)
      // 群聊消息发送后更新状态
      await updateDataChat({
        thirdID: data.targetID,
        clientMsgID: data.messageBody.clientMessageId,
        msgContent: msgContentString, 
        msgState: 2, // 更新消息状态为发送成功
        ...msgContent
      })
    
  }
}

async function insertImageChat(data) {
  const userInfo = store.get(`state.userInfo`);
  const { msgContentString,msgContent } = imgMsgBodyToMsgContent(data)
  if (data.chartType === 0) {
    const timestamp = new Date().getTime()
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: data.msgState||1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContentString,
      messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
    }

    //插入好友消息
    try {
      await ChatManager.insertChatData({...msgData,sessionID:data.targetID,chatType:0})
      pushDataChat({ msgData: { ...msgData, ...msgContent }, thirdID: data.targetID, isSelf: true, isForwarding: data.isForwarding })
    } catch (error) {
      console.error('insertImageChat insertChatToTable error', error)
    }
    const friend = await FriendManager.getFriendByUserId(data.targetID)
    const localSession = await SessionManager.getSessionByThirdID(data.targetID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      sessionContent: getI18nMainPath('sendMessage.sendImageMsg.image'),
      sessionTime: timestamp,
      show: 0
    }
   await updateSessionToTableAndNotifyRenderer(sessionItem)
  } else if (data.chartType === 1) {
    const timestamp = new Date().getTime()
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: data.msgState||1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContentString,
      messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
    }

    try {
      await ChatManager.insertChatData({...msgData,sessionID:data.targetID,chatType:1})
      pushDataChat({ msgData: { ...msgData, ...msgContent }, thirdID: data.targetID, isSelf: true, isForwarding: data.isForwarding })
    } catch (error) {
      console.error('insertImageChat insertGroupChatToTable error', error)
    }
    const group = await GroupManager.getGroupById(data.targetID)
    const localSession = await SessionManager.getSessionByThirdID(data.targetID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group?.groupHeadUrl || '',
      sessionName: group?.groupName || '',
      sessionContent: getI18nMainPath('sendMessage.sendImageMsg.image'),
      sessionTime: timestamp,
      show: 0
    }
    await updateSessionToTableAndNotifyRenderer(sessionItem)
  }
}

function getImageMsg(data) {
  const userInfo = store.get(`state.userInfo`)
  let socketMsg = {
    objectType: 1,
    chartType: data.chartType,
    messageType: data.messageType,
    userBody: {
      userId: userInfo.id,
      userCode: userInfo.userCode,
      userHeadUrl: userInfo.userHeadUrl,
      userSex: userInfo.userSex,
      userNick: userInfo.userNick,
      userSign: userInfo.userSign,
      userPk: userInfo.userPk,
    },
    messageBody: {
      ...data.messageBody
    },
  };
  if (data.chartType === 0) {
    socketMsg.friendUserId = data.targetID
  } else if (data.chartType === 1) {
    socketMsg.groupId = data.targetID
  }
  console.log('socketMsg', socketMsg)
  return socketMsg
}

async function updateImageChat(data) {
  const timestamp = new Date().getTime()
  const { thirdType, thirdID, ...other } = data
  if (thirdType === 0) {
    await ChatManager.updateChatData(other.clientMsgID,thirdID, { ...other, msgTime: timestamp })
    updateDataChat({ thirdID, ...other, msgTime: timestamp })
    const friend = await FriendManager.getFriendByUserId(data.thirdID)
    const localSession = await SessionManager.getSessionByThirdID(data.thirdID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      sessionContent: getI18nMainPath('sendMessage.sendImageMsg.image'),
      sessionTime: timestamp,
    }
   await updateSessionToTableAndNotifyRenderer(sessionItem)
  } else if (thirdType === 1) {
    await ChatManager.updateChatData(other.clientMsgID,thirdID, { ...other, msgTime: timestamp })
    updateDataChat({ thirdID, ...other, msgTime: timestamp })
    const group = await GroupManager.getGroupById(data.thirdID)
    const localSession = await SessionManager.getSessionByThirdID(data.thirdID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: group?.groupHeadUrl || '',
      sessionName: group?.groupName || '',
      sessionContent: getI18nMainPath('sendMessage.sendImageMsg.image'),
      sessionTime: timestamp,
      show: 0
    }
   await updateSessionToTableAndNotifyRenderer(sessionItem)
  }
}

export { sendImageMsg, insertImageChat, getImageMsg, updateImageChat }