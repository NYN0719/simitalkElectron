import { handleReadCallback } from '../socket/readCallback'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handArticleMessage(msgItem, isHistory) {
	const msgData = await genMsgData(msgItem)
	await ChatManager.insertChatData(msgData);

	if (!isHistory) {
		pushDataChat({ thirdID: msgData.sessionID, thirdType: msgItem.chartType, msgData })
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

export { handArticleMessage }
