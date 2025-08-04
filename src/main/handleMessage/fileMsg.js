import { handleReadCallback } from '../socket/readCallback'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handleFileMessage(msgItem, isHistory) {
	let fileName = msgItem.messageBody.fileName
	if(msgItem.chartType === 1){
		let fileName = msgItem.messageBody.fileName
		if (fileName.includes('+filePath:')) {
			const fileNameArr = fileName.split('+filePath:')
			fileName = fileNameArr[0]
		}
	}
	let msgData = Object.assign(await genMsgData(msgItem),{
		msgContent: JSON.stringify({
				fileURL: msgItem.messageBody.fileUrl,
				fileName: fileName,
				fileSize: msgItem.messageBody.fileSize,
				fileType: msgItem.messageBody.fileType,
				fileSuffix: msgItem.messageBody.fileSuffix,
				filePayPrice: '',
				filePayCurrency: '',
				fileState: 0,
				fileIsPay: 0,
		})
	})
	
	await ChatManager.insertChatData(msgData)
	if (!isHistory) {
		pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData})
	}
	callback()
	// if (msgItem.chartType === 0) {
	// 	//chartType=0 私聊
	// 	const msgData = {
	// 		clientMsgID: msgItem.messageBody.clientMessageId,
	// 		serverMsgID: msgItem.messageBody.messageId,
	// 		senderID: msgItem.isSelf?global.userInfo.id:senderID,
	// 		msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
	// 		msgType: msgItem.messageType,
	// 		msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
	// 		msgTime: msgItem.msgTime,
	// 		msgContent: JSON.stringify({
	// 			fileURL: msgItem.messageBody.fileUrl,
	// 			fileName: msgItem.messageBody.fileName,
	// 			fileSize: msgItem.messageBody.fileSize,
	// 			fileType: msgItem.messageBody.fileType,
	// 			fileSuffix: msgItem.messageBody.fileSuffix,
	// 			filePayPrice: '',
	// 			filePayCurrency: '',
	// 			fileState: 0,
	// 			fileIsPay: 0,
	// 		})
	// 	}
	// 	//插入好友消息
	// 	try {
	// 		const chatManager = new ChatManager(0, msgItem.clientTableId);
	// 		chatManager.insertChatData(msgData);
	// 		// await insertChatToTable(msgItem.clientTableId, msgData)
	// 		if (!isHistory) {
	// 			pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData })
	// 		}
	// 	} catch (error) {
	// 		console.error(`handleFileMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`, error)

	// 	}
	// 	callback()
	// } else if (msgItem.chartType === 1) {
	// 	//chartType=1 群聊
	// 	let fileName = msgItem.messageBody.fileName
	// 	if (fileName.includes('+filePath:')) {
	// 		const fileNameArr = fileName.split('+filePath:')
	// 		fileName = fileNameArr[0]
	// 	}
	// 	const msgData = {
	// 		clientMsgID: msgItem.messageBody.clientMessageId,
	// 		serverMsgID: msgItem.messageBody.messageId,
	// 		senderID: senderID,
	// 		msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
	// 		msgType: msgItem.messageType,
	// 		msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
	// 		msgTime: msgItem.msgTime,
	// 		// fileType: msgItem.messageBody.fileType,
	// 		msgContent: JSON.stringify({
	// 			fileURL: msgItem.messageBody.fileUrl,
	// 			fileName: fileName,
	// 			fileSize: msgItem.messageBody.fileSize,
	// 			fileType: msgItem.messageBody.fileType,
	// 			fileSuffix: msgItem.messageBody.fileSuffix,
	// 			filePayPrice: '',
	// 			filePayCurrency: '',
	// 			fileState: 0,
	// 			fileIsPay: 0,
	// 		}),
	// 		callIdList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
	// 	}
	// 	try {
	// 		const chatManager = new ChatManager(1, msgItem.groupId);
	// 		chatManager.insertChatData(msgData);
	// 		// await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData)
	// 		//入库成功 渲染页面
	// 		if (!isHistory) {
	// 			pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData })
	// 		}

	// 	} catch (error) {
	// 		console.error(`handleFileMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
	// 	}
	// 	callback()
	// }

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
