import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { insertChatToTable, updateChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable, updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableAndNotifyRenderer } from '../handleMessage/session'
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'

async function sendImageMsg(data) {
  const userInfo = store.get(`state.userInfo`)

  const msgContent = {
    thumbURL: data.messageBody.smallImageUrl,
    thumbWidth: data.messageBody.smallImageWide,
    thumbHeight: data.messageBody.smallImageHeight,
    picWidth: data.messageBody.imageWide,
    picHeight: data.messageBody.imageHeight,
    picSuffix: data.messageBody.imageSuffix,
    picOriginalURL: data.messageBody.imageUrl,
    localUrl: data.localUrl
  }
  const msgContentString = JSON.stringify(msgContent)
  if (data.chartType === 0) {
    //修改图片消息数据
    await updateChatToTable(data.targetID, { clientMsgID: data.messageBody.clientMessageId, msgContent: msgContentString })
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
    sendMsg(socketMsg)
  } else if (data.chartType === 1) {
    //修改图片消息数据
    await updateGroupChatToTable(data.targetID, { clientMsgID: data.messageBody.clientMessageId, msgContent: msgContentString })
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

    sendMsg(socketMsg)
  }
  updateDataChat({
    thirdID: data.targetID,
    clientMsgID: data.messageBody.clientMessageId,
    msgContent: msgContentString, ...msgContent
  })
}

async function insertImageChat(data) {
  const userInfo = store.get(`state.userInfo`)
  if (data.chartType === 0) {
    const msgContent = {
      localUrl: data.messageBody.localUrl || data.localUrl,
      thumbURL: data.messageBody.smallImageUrl,
      thumbWidth: data.messageBody.smallImageWide,
      thumbHeight: data.messageBody.smallImageHeight,
      picWidth: data.messageBody.imageWide,
      picHeight: data.messageBody.imageHeight,
      picSuffix: data.messageBody.imageSuffix,
      picOriginalURL: data.messageBody.imageUrl,
    }
    const msgContentString = JSON.stringify(msgContent)
    const timestamp = new Date().getTime()
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContentString
    }

    //插入好友消息
    try {
      await insertChatToTable(data.targetID, msgData)
      pushDataChat({ msgData: { ...msgData, ...msgContent }, thirdID: data.targetID, isSelf: true })
    } catch (error) {
      console.error('insertImageChat insertChatToTable error', error)
    }
    const friendList = store.get(`fiendList`)
    const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: 0,
      sessionContent: '[图片]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableAndNotifyRenderer(sessionItem)
  } else if (data.chartType === 1) {
    const timestamp = new Date().getTime()
    const msgContent = {
      localUrl: data.messageBody.localUrl || data.localUrl,
      thumbURL: data.messageBody.smallImageUrl,
      thumbWidth: data.messageBody.smallImageWide,
      thumbHeight: data.messageBody.smallImageHeight,
      picWidth: data.messageBody.imageWide,
      picHeight: data.messageBody.imageHeight,
      picSuffix: data.messageBody.imageSuffix,
      picOriginalURL: data.messageBody.imageUrl,
    }
    const msgContentString = JSON.stringify(msgContent)
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContentString
    }

    try {
      await insertGroupChatToTable(data.targetID, msgData)
      pushDataChat({ msgData: { ...msgData, ...msgContent }, thirdID: data.targetID, isSelf: true })
    } catch (error) {
      console.error('insertImageChat insertGroupChatToTable error', error)
    }
    const groupList = store.get(`groupList`)
    const group = groupList.flatMap(group => group.data).find(group => group.id === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: 0,
      sessionContent: '[图片]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableAndNotifyRenderer(sessionItem)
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
    // friendUserId: data.targetID,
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
    await updateChatToTable(thirdID, { ...other, msgTime: timestamp })
    updateDataChat({ thirdID, ...other, msgTime: timestamp })
    const friendList = store.get(`fiendList`)
    const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.thirdID) || null;
    const sessionItem = {
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: 0,
      sessionContent: '[图片]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableAndNotifyRenderer(sessionItem)
  } else if (thirdType === 1) {
    await updateGroupChatToTable(thirdID, { ...other, msgTime: timestamp })
    updateDataChat({ thirdID, ...other, msgTime: timestamp })
    const groupList = store.get(`groupList`)
    const group = groupList.flatMap(group => group.data).find(group => group.id === data.thirdID) || null;
    const sessionItem = {
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: 0,
      sessionContent: '[图片]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableAndNotifyRenderer(sessionItem)
  }
}

export { sendImageMsg, insertImageChat, getImageMsg, updateImageChat }