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
		pushDataChat({ thirdID: msgData.sessionID, thirdType: msgItem.chartType, msgData})
	}
	callback()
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
