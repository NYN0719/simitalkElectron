/*
 * @Author: your name
 * @Date: 2024-11-01 11:52:54
 * @LastEditTime: 2024-12-24 17:59:07
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/handleMessage/telMessage.js
 */
import { getState } from '../ele-store'
import { insertChatToTable } from '../SQLite/chatSQLiteManager'
// import { notifyRenderer } from '../ipcMainEvents'
import { handleReadCallback } from '../socket/readCallback'
import {pushDataChat} from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'



async function handleTelMessage(msgItem) {
  const global = await getState()
  const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    const msgData = {
      clientMsgID: msgItem.messageBody.recordID,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: msgItem.isSelf?global.userInfo.id:senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.messageBody.msgTime,
      msgContent: JSON.stringify(msgItem.messageBody)
    }
    //插入好友消息
    try {
      const chatManager = new ChatManager(0, msgItem.clientTableId);
      chatManager.insertChatData(msgData);
      // await insertChatToTable(msgItem.clientTableId, msgData)
      await insertChatToTable(msgItem.clientTableId, msgData)
      function callback() {
        const reData = {
          objectType: 3,
          chartType: msgItem.chartType,
          messageId: msgItem.messageBody.messageId,
        }
        handleReadCallback(reData)
      }
      //入库成功 渲染页面
      pushDataChat({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData,
        fromServer:true
      })
      // notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
      callback()
    } catch (error) {
      console.error('handleTelMessage insertChatToTable error', error)

    }
  }
}


export default handleTelMessage