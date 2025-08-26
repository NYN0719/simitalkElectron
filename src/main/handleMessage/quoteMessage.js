import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { userStore } from '../ipcMain/ipcMainUserStore'
import {pushDataChat} from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import { MESSAGE_TRANSLATE_STATUS } from '../constant'
import MessageTranslateManager from '../utils/msgTranslateManager'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handleQuoteMessage(msgItem,isHistory) { 
  const text = aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0])
  let msgData = Object.assign(await genMsgData(msgItem),{
    msgContent: JSON.stringify({
      text,
      quoteData: msgItem.messageBody.quoteData ? JSON.parse(msgItem.messageBody.quoteData) : '',
    }),
  })
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgRiskInfo = msgRiskInfo

  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    try {
      ChatManager.insertChatData(msgData);
      if(!isHistory){
        pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData })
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
        msgData.messageTranslateContent = messageTranslateContent? aesDecrypt(msgItem.messageBody.clientMessageId, messageTranslateContent):''
       // 如果翻译结果和原文一样，则不翻译
       if(text.trim() === msgData.messageTranslateContent.trim()){
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE
        }else{
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.TRANSLATED 
        }
      }
    }
    try {
      await ChatManager.insertChatData(msgData)
      if(!isHistory){
        pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData })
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
