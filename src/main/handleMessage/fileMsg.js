import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
async function handleFileMessage(msgItem) {
  const global = await getState()
	const senderID = msgItem.sendUserId || msgItem.friendUserId
	if (msgItem.chartType === 0) {
		//chartType=0 私聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			// fileType: msgItem.messageBody.fileType,
      msgContent:JSON.stringify({
        fileURL: msgItem.messageBody.fileUrl,
        fileName: msgItem.messageBody.fileName,
        fileSize: msgItem.messageBody.fileSize,
        fileType: msgItem.messageBody.fileType,
        fileSuffix: msgItem.messageBody.fileSuffix,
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
		
	} else if (msgItem.chartType === 1) {
		//chartType=1 群聊
    let fileName = msgItem.messageBody.fileName
    if(fileName.includes('+filePath:')){
      const fileNameArr = fileName.split('+filePath:')
      fileName = fileNameArr[0]
    }
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			fileType: msgItem.messageBody.fileType,
			msgContent:JSON.stringify({
        fileURL: msgItem.messageBody.fileUrl,
        fileName: fileName,
        fileSize: msgItem.messageBody.fileSize,
        fileType: msgItem.messageBody.fileType,
        fileSuffix: msgItem.messageBody.fileSuffix,
        filePayPrice: '',
        filePayCurrency: '',
        fileState: 0,
        fileIsPay: 0,
      }),
			callIDList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		}
		const insertGroupChatToTableResult = await insertGroupChatToTable(msgItem.groupId, msgData)
		if(insertGroupChatToTableResult.type === 1){
      //入库成功 渲染页面
      notifyRenderer('renderChatPage',{targetID:msgItem.groupId})
      callback()
    }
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

export { handleFileMessage }
