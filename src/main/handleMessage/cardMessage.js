
import { handleReadCallback } from '../socket/readCallback'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'

async function handCardMessage(msgItem, isHistory) {
	const visitingCard = JSON.parse(msgItem.messageBody.visitingCard)
	let msgData = Object.assign(await genMsgData(msgItem),{
		msgContent: JSON.stringify({
			cardNick: visitingCard.userNick,
			cardName: visitingCard.userName,
			cardAvatarURL: visitingCard.userHeadUrl,
			cardID: visitingCard.userId,
			cardAccount: visitingCard.userAccount,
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

export { handCardMessage }
