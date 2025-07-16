import { insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import { MESSAGE_TRANSLATE_STATUS } from '../constant'
import MessageTranslateManager from '../utils/msgTranslateManager'
async function handleTextMessage(msgItem, isHistory) {
  const global = await getState()
  const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
  let msgContent = '';
  let data = aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0]);
  msgContent = data;
 
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: msgItem.isSelf?global.userInfo.id:senderID,
    msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    //文本消息内容
    msgContent: msgContent,
    // callIdList:[]
  }
  // console.log('11111 msgData:', msgData)
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgRiskInfo = msgRiskInfo
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    try {
      await insertOrReplaceChatToTable(msgItem.clientTableId, msgData)
      if (!isHistory) {
        pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData,fromServer:true })
      }
    //  只翻译好友消息
     if(msgData.msgBelong === 1){
      const listMap = await getState('','sessionListMap') ?? {}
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
    console.log('msgItem.chartType === 1',msgItem)
    if(msgData.msgBelong === 1){
      // messageTranslateStatus 等于1 表示无须翻译
      const messageTranslateStatus = msgItem.messageBody.messageTranslateStatus
      const {contentLanguage,translationLanguage} = msgItem.messageBody
      let isSameLanguage = false
      if(contentLanguage.toLowerCase() === translationLanguage.toLowerCase()) {
        isSameLanguage = true
      }
      const listMap = await getState('','sessionListMap') ?? {}
      const autoTranslate = listMap[msgItem.groupId]?.autoTranslate ?? true
      if(autoTranslate&&messageTranslateStatus != 1&&!isSameLanguage){
        const messageTranslateContent = msgItem.messageBody.messageTranslateContent
        msgData.messageTranslateContent = messageTranslateContent? aesDecrypt(msgData.clientMsgID, msgItem.messageBody.messageTranslateContent):''
        // 如果翻译结果和原文一样，则不翻译
        if(msgContent.trim() === msgData.messageTranslateContent.trim()){
          msgData.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE
        }else{
          msgData.messageTranslateStatus = msgData.messageTranslateContent ? MESSAGE_TRANSLATE_STATUS.TRANSLATED : MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED
        }
      }
    }
      //chartType=1 群聊
    msgData.callIdList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
    try {
      await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData)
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
