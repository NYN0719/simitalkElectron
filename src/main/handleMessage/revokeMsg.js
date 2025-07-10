//根据消息id修改消息为撤回消息，通知渲染进程，刷新聊天记录
import { insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
import { updateDataChat } from '../ipcMain/ipcMainChat'


async function handleRevokeMessage(msgItem, isHistory) {
  const global = await getState()
  if (msgItem.chartType === 0) {
    //获取到的消息体单聊
    // {
    //   clientTableId: 2580,
    //   messageType: 9,
    //   messageBody: {
    //     msgTime: 1732244741161,
    //     messageId: '9b6dbb9529ec4855bac8b7d48982dd0b',
    //     withdrawMessageId: '915a0211807d4394a62898e8e6780a81',//撤回消息的id
    //     withdrawTime: 1732244738057, //撤回消息的时间
    //     messageDatetime: '2024-11-22 11:05:41'
    //   },
    //   chartType: 0,
    //   friendUserId: 2580,
    // 自己是2584
    //   userId: 2584,
    //   objectType: '2',
    //   timestamp: '1732244741176'
    // }
    // 国内版pc撤回的id是 friendUserId，如果后面有问题修改时需注意
    const senderID =Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
    const targetId = Number(msgItem.clientTableId)
    const clientMessageId = msgItem.messageBody.withdrawMessageId;
    // let msgData = null
    // if (data && data.length > 0) {
    //   msgData = {
    //     ...data[0],
    //     msgType: msgItem.messageType
    //   }
    // } else {

    // }

    const msgData = {
      clientMsgID: clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.messageBody.withdrawTime,
      //文本消息内容
      msgContent: '',
    }
    try {
      await insertOrReplaceChatToTable(targetId, msgData)
      if (!isHistory) {
        updateDataChat({
          thirdID: msgItem.clientTableId,
          thirdType: msgItem.chartType,
          ...msgData
        })
      }
    } catch (error) {
      console.error(`handleRevokeMessage error clientMsgID:${msgData.clientMsgID}`, error)
    }
    callback()
  } else if (msgItem.chartType === 1) {
    //群聊撤回的消息体群聊
    // {
    //   sendUserId: 2580,
    //   messageType: 9,
    //   messageBody: {
    //     msgTime: 1732245031744,
    //     messageId: '4babb1263ccb4b5cb9ca1131f0044225',
    //     withdrawMessageId: '3b07764dab8149828497b854251fe0ac',//撤回消息的id 
    //     withdrawTime: 1732245025806,// 撤回消息的时间戳
    //     messageDatetime: '1732245031'
    //   },
    //   groupId: 686,
    //   chartType: 1,
    //   msgTime: 1732245031744,
    //   objectType: '2',
    //   timestamp: '1732245031782'
    // }
    //chartType=1 群聊
    const senderID = Number(msgItem.sendUserId);
    const targetId = Number(msgItem.groupId);
    const clientMessageId = msgItem.messageBody.withdrawMessageId;
    // let msgData = null

    // if (data && data.length > 0) {
    //   msgData = {
    //     ...data[0],
    //     msgType: msgItem.messageType
    //   }
    // } else {

    // }
    const msgData = {
      clientMsgID: clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: msgItem.isSelf?global.userInfo.id:senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.messageBody.withdrawTime,
      //文本消息内容
      msgContent: '',
    }
    try {
      await insertOrReplaceGroupChatToTable(targetId, msgData)
      if (!isHistory) {
        updateDataChat({
          thirdID: targetId,
          thirdType: msgItem.chartType,
          ...msgData
        })
      }

    } catch (error) {
      console.error('insertOrReplaceGroupChatToTable error', error)
    }
    callback()
  }
  function callback() {
    const reData = {
      objectType: 3,
      chartType: msgItem.chartType,
      messageId: msgItem.messageBody.messageId,
    }
    handleReadCallback(reData)
  }
}

export {
  handleRevokeMessage
} 