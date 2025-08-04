import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { userStore } from '../ipcMain/ipcMainUserStore'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import { MESSAGE_TRANSLATE_STATUS } from '../constant'
import MessageTranslateManager from '../utils/msgTranslateManager'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handleTextMessage(msgItem, isHistory) {
  let msgContent = '';
  let data = aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0]);
  msgContent = data;
  let msgData = Object.assign(await genMsgData(msgItem),{
    msgContent: msgContent
  })
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgRiskInfo = msgRiskInfo
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    try {
      await ChatManager.insertChatData(msgData);
      if (!isHistory) {
        pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData,fromServer:true })
      }
    //  只翻译好友消息
     if(msgData.msgBelong === 1){
      const listMap = await userStore.getState('','sessionListMap') ?? {}
      const autoTranslate = listMap[msgItem.clientTableId]?.autoTranslate ?? false
      if(autoTranslate){
        MessageTranslateManager.addTranslateTask({
          clientMsgID: msgItem.messageBody.clientMessageId,
          content: msgContent,
          thirdID: msgItem.clientTableId,
          thirdType: msgItem.chartType,
        })
        }
      }
    } catch (error) {
      console.error(`handleTextMessage insertOrReplaceChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
    }
    callback()
  } else if (msgItem.chartType === 1) {
    if(msgData.msgBelong === 1){
      // messageTranslateStatus 等于1 表示无须翻译
      const messageTranslateStatus = msgItem.messageBody.messageTranslateStatus
      const {contentLanguage,translationLanguage} = msgItem.messageBody
      let isSameLanguage = false
      if(translationLanguage&&contentLanguage&&contentLanguage.toLowerCase() === translationLanguage.toLowerCase()) {
        isSameLanguage = true
      }
      const listMap = await userStore.getState('','sessionListMap') ?? {}
      const autoTranslate = listMap[msgItem.groupId]?.autoTranslate ?? false
      const messageTranslateContent = msgItem.messageBody.messageTranslateContent
      if(autoTranslate&&messageTranslateStatus != 1&&!isSameLanguage&&messageTranslateContent){
        msgData.messageTranslateContent = messageTranslateContent? aesDecrypt(msgData.clientMsgID, messageTranslateContent):''
        // 如果翻译结果和原文一样，则不翻译
        if(msgContent.trim() === msgData.messageTranslateContent.trim()){
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE
        }else{
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.TRANSLATED 
        }
      }
    }
    try {
      ChatManager.insertChatData(msgData);
      if (!isHistory) {
        pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData,fromServer:true })
      }

    } catch (error) {
      console.error(`handleTextMessage  insertOrReplaceGroupChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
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

export { handleTextMessage }
