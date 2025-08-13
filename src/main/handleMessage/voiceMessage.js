import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import FileDownloader from '../file/fileDown'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'

async function handleVoiceMessage(msgItem, isHistory) {
	const fileSliceDownloader = new FileDownloader({ fileName: `${msgItem.messageBody.clientMessageId}.${msgItem.messageBody.voiceSuffix}`, fileUrl: msgItem.messageBody.voiceUrl })
	const res = await fileSliceDownloader.downloadFile()

	const msgData = Object.assign(await genMsgData(msgItem),{
		msgContent: JSON.stringify({
			voiceURL: msgItem.messageBody.voiceUrl,
			voiceTime: msgItem.messageBody.voiceTimeL,
			voiceName: '语音消息',
			voiceSize: msgItem.messageBody.voiceSize,
			voiceSuffix: msgItem.messageBody.voiceSuffix,
			localUrl: res
		}),
		callIdList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
	})

	try {
		  ChatManager.insertChatData(msgData);
		if (!isHistory) {
			pushDataChat({
				thirdID: msgData.sessionID,
				thirdType: msgItem.chartType,
				msgData,
			})
		}
	} catch (error) {
		console.error(`handleVoiceMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
	}
	callback();
	function callback() {
		const reData = {
			objectType: 3,
			chartType: msgItem.chartType,
			messageId: msgItem.messageBody.messageId,
		}
		handleReadCallback(reData)
	}
}

export { handleVoiceMessage }
