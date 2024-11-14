import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { insertChatToTable, updateChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable, updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableMain } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'


function getFileMsg(data) {
  const userInfo = store.get(`state.userInfo`)

  let socketMsg = {
    objectType: 1,
    messageType: data.messageType,
    chartType: data.chartType,
    fileType: data.messageBody.fileType,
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
      ...data.messageBody,
      fileName: data.messageBody.fileName,
    },
  }
  socketMsg.messageBody.fileUrl = data.messageBody.fileUrlCdn;
  if (socketMsg.messageBody.fileUrlCdn) {
    delete socketMsg.messageBody.fileUrlCdn
  }
  if (data.chartType === 0) {
    socketMsg.friendUserId = data.targetID
  } else if (data.chartType === 1) {
    const typeArray = data.messageBody.fileUrl.split('.')
    const type = typeArray[typeArray.length - 1]
    const fileUrlArray = data.messageBody.fileUrl.split('/')
    const fileNameArray = fileUrlArray[fileUrlArray.length - 1]
    const fileNameArray1 = fileNameArray.split('-')
    const fileName = fileNameArray1[fileNameArray1.length - 1]
    const newFileName = `${fileName}+filePath:${data.messageBody.clientMessageId}.${type}`
    socketMsg.groupId = data.targetID
    socketMsg.messageBody.fileName = newFileName
  }
  return socketMsg
}

async function sendFileMsg(data) {
  //修改图片消息数据
  const msgContent = JSON.stringify({
    fileURL: data.messageBody.fileUrl,
    fileName: data.messageBody.fileName,
    fileSize: data.messageBody.fileSize,
    fileType: data.messageBody.fileType,
    fileSuffix: data.messageBody.fileSuffix,
    fileState: 1,
    fileIsPay: 0,
    filePayPrice: '',
    filePayCurrency: '',
    fileUrlCdn: data.messageBody.fileUrlCdn
  })
  if (data.chartType === 0) {
    await updateChatToTable(data.targetID, { clientMsgID: data.messageBody.clientMessageId, msgContent })
  } else if (data.chartType === 1) {
    await updateGroupChatToTable(data.targetID, { clientMsgID: data.messageBody.clientMessageId, msgContent })
  }

  notifyRenderer('renderChatPage', { targetID: data.targetID })
  const socketMsg = getFileMsg(data)
  sendMsg(socketMsg)
}

async function insertFileChat(data) {
  const userInfo = store.get(`state.userInfo`)
  const msgContent = JSON.stringify({
    fileURL: data.messageBody.fileUrl,
    fileName: data.messageBody.fileName,
    fileSize: data.messageBody.fileSize,
    fileType: data.messageBody.fileType,
    fileSuffix: data.messageBody.fileSuffix,
    fileState: 1,
    fileIsPay: 0,
    filePayPrice: '',
    filePayCurrency: '',
    fileUrlCdn: data.messageBody.fileUrlCdn
  })
  if (data.chartType === 0) {
    const timestamp = new Date().getTime()
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContent
    }
    //插入好友消息
    const insertChatToTableResult = await insertChatToTable(data.targetID, msgData)
    if (insertChatToTableResult.type === 1) {
      //入库成功 渲染页面
      notifyRenderer('renderChatPage', { targetID: data.targetID })
    }
    const friendList = store.get(`fiendList`)
    const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: 0,
      sessionContent: '[文件]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableMain(sessionItem)
  } else if (data.chartType === 1) {
    const timestamp = new Date().getTime()
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: '',
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContent
    }
    const insertGroupChatToTableResult = await insertGroupChatToTable(data.targetID, msgData)
    if (insertGroupChatToTableResult.type === 1) {
      //入库成功 渲染页面
      notifyRenderer('renderChatPage', { targetID: data.targetID })
    }
    const groupList = store.get(`groupList`)
    const group = groupList.flatMap(group => group.data).find(group => group.id === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: 0,
      sessionContent: '[文件]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableMain(sessionItem)
  }
}


export { sendFileMsg, insertFileChat, getFileMsg }