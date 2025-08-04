import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
import { userStore } from '../ipcMain/ipcMainUserStore'
import {pushDataChat} from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import { MESSAGE_TRANSLATE_STATUS } from '../constant'
import MessageTranslateManager from '../utils/msgTranslateManager'
import ChatManager from '../SQLite/chatManager'

async function handleQuoteMessage(msgItem,isHistory) {
  // console.log('quoteMessage msgItem', JSON.stringify(msgItem))

  const global = await getState()
  const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
  const text = aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0])
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: msgItem.isSelf?global.userInfo.id:senderID,
    msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    msgContent: JSON.stringify({
      text,
      quoteData: msgItem.messageBody.quoteData ? JSON.parse(msgItem.messageBody.quoteData) : '',
    }),
  }
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgRiskInfo = msgRiskInfo

  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    try {
      const chatManager = new ChatManager(0, msgItem.clientTableId);
      chatManager.insertChatData(msgData);
      // await insertChatToTable(msgItem.clientTableId, msgData)
      if(!isHistory){
        pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData,fromServer:true })
      }
      if(msgData.msgBelong === 1){
        const listMap = await userStore.getState('','sessionListMap') ?? {}
        const autoTranslate = listMap[msgItem.clientTableId]?.autoTranslate ?? false
        if(autoTranslate){
          MessageTranslateManager.addTranslateTask({
            clientMsgID: msgItem.messageBody.clientMessageId,
            content: text,
            thirdID: msgItem.clientTableId,
            thirdType: msgItem.chartType,
          })
        }
      }
    } catch (error) {
      console.error('handleQuoteMessage insertChatToTable', error)
    }
    callback()
  } else if (msgItem.chartType === 1) {
    //chartType=1 群聊
    msgData.callIdList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
    if(msgData.msgBelong === 1){
      const listMap = await userStore.getState('','sessionListMap') ?? {}
      const autoTranslate = listMap[msgItem.groupId]?.autoTranslate ?? false
      const messageTranslateStatus = msgItem.messageBody.messageTranslateStatus
      const {contentLanguage,translationLanguage} = msgItem.messageBody
      let isSameLanguage = false
      if(contentLanguage&&translationLanguage&&contentLanguage.toLowerCase() === translationLanguage.toLowerCase()) {
        isSameLanguage = true
      }
      const messageTranslateContent = msgItem.messageBody.messageTranslateContent
      if(autoTranslate&&messageTranslateStatus != 1&&!isSameLanguage&&messageTranslateContent){
        msgData.messageTranslateContent = messageTranslateContent? aesDecrypt(msgData.clientMsgID, messageTranslateContent):''
       // 如果翻译结果和原文一样，则不翻译
       if(text.trim() === msgData.messageTranslateContent.trim()){
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE
        }else{
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.TRANSLATED 
        }
      }
    }
    try {
      await insertGroupChatToTable(msgItem.groupId, msgData)
      // notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
      if(!isHistory){
        pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData,fromServer:true })
      }
    } catch (error) {
      console.error('handleQuoteMessage insertGroupChatToTable error', error)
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

export { handleQuoteMessage }
