/*
 * @Author: your name
 * @Date: 2024-11-01 11:52:54
 * @LastEditTime: 2024-11-01 14:34:59
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/handleMessage/telMessage.js
 */
import { getState } from '../ele-store'
async function handleTelMessage(msgItem) {
  console.log('handleTelMessage', msgItem)
  const global = await getState()
  const senderID = msgItem.sendUserId || msgItem.friendUserId;
  if(msgItem.chartType === 0){
    //chartType=0 私聊
    const msgData = {
      clientMsgID: msgItem.messageBody.clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: senderID,
      msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.msgTime,
      msgContent: JSON.stringify({
        fileURL: msgItem.messageBody.telUrl,
        fileName: 'tel',
        fileSize: msgItem.messageBody.telSize,
        fileType: 6,
        fileSuffix: msgItem.messageBody.telSuffix,
        filePayPrice: '',
        filePayCurrency: '',
        fileState: 0,
        fileIsPay: 0,
      })
    }
    //插入好友消息
    const insertChatToTableResult = await insertChatToTable(senderID, msgData)
    if(insertChatToTableResult.type === 1){
      //入库成功 渲染页面
      notifyRenderer('renderChatPage',{targetID:senderID})
      callback()
    }
}