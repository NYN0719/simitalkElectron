import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { createGroupChatTable, insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableAndNotifyRenderer } from '../handleMessage/session'
// import { notifyRenderer } from '../ipcMainEvents'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";


export default async function sendChangeGroupNameMsg(data) {
  const userInfo = store.get(`state.userInfo`)

  await createGroupChatTable(data.targetID)
  const timestamp = new Date().getTime()
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: '',
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: 15,
    msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: timestamp,
    //文本消息内容
    msgContent: data.msgContent,
    callIDList: '',
  }
  try {
    await insertGroupChatToTable(data.targetID, msgData)
    //入库成功 渲染页面
    // notifyRenderer('renderChatPage', { targetID: data.targetID })
    pushDataChat({ targetID: data.targetID, msgData, isSelf: true })
  } catch (error) {
    console.error('sendChangeGroupNameMsg  insertGroupChatToTable error', error)
  }
  const socketMsg = {
    sendUserId: userInfo.id,
    objectType: 1,
    chartType: 1,//聊天类型：1-群聊   0 单聊    2 转发消息
    messageType: 15,
    groupId: data.targetID,
    messageBody: {
      cryptoVersion: 1,
      clientMessageId: data.msgID,
      // clientMessageContent: '', // 加密后的文本
      // callNameList: '',
      // callIdList: '',
      groupName: data.messageBody.groupName,
      message: data.messageBody.message,
    }
  }
  sendMsg(socketMsg)
  const groupList = store.get(`groupList`)
  const group = groupList.flatMap(group => group.data).find(group => group.id === data.targetID) || null;
  const localSession = await getSessionByThirIdFromTable(data.targetID) || {};
  const sessionItem = {
    ...localSession,
    thirdID: data.targetID,
    thirdType: data.chartType,
    sessionPic: group.groupHeadUrl,
    sessionName: data.messageBody.groupName,
    isTop: data.isTop,
    sessionContent: data.messageBody.message,
    sessionTime: timestamp,
    unreadNum: 0,
    show: 0,
    disturbSetting: data.disturbSetting
  }
 await updateSessionToTableAndNotifyRenderer(sessionItem)
}









