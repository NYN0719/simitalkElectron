import { store } from '../ele-store'
import { aesEncrypt } from '../utils'
import { sendMsg } from '../socket/index.js'
import { createChatTable, insertChatToTable, insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { createGroupChatTable, insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableMain } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'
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
  const insertGroupChatToTableResult = await insertGroupChatToTable(data.targetID, msgData)
  if (insertGroupChatToTableResult.type === 1) {
    //入库成功 渲染页面
    notifyRenderer('renderChatPage', { targetID: data.targetID })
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
  const sessionItem = {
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
  updateSessionToTableMain(sessionItem)
}









