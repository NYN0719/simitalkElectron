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
				thirdID: msgItem.groupId,
				thirdType: msgItem.chartType,
				msgData,
			})
		}
	} catch (error) {
		console.error(`handleVoiceMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
	}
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
		// 			voiceURL: msgItem.messageBody.voiceUrl,
		// 			voiceTime: msgItem.messageBody.voiceTimeL,
		// 			voiceName: '语音消息',
		// 			voiceSize: msgItem.messageBody.voiceSize,
		// 			voiceSuffix: msgItem.messageBody.voiceSuffix,
		// 			localUrl: res
		// 		})
		// 	}
		// 	//插入好友消息
		// 	try {
		// 		const chatManager = new ChatManager(0, msgItem.clientTableId);
      	// 		chatManager.insertChatData(msgData);
		// 		// await insertChatToTable(msgItem.clientTableId, msgData)
		// 		if (!isHistory) {
		// 			pushDataChat({
		// 				thirdID: msgItem.clientTableId,
		// 				thirdType: msgItem.chartType,
		// 				msgData,
		// 				fromServer:true
		// 			})
		// 		}
	
		// 	} catch (error) {
		// 		console.error(`handleVoiceMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
		// 	}
			
	
		// } else if (msgItem.chartType === 1) {
		// 	//chartType=1 群聊
		// 	const msgData = {
		// 		clientMsgID: msgItem.messageBody.clientMessageId,
		// 		serverMsgID: msgItem.messageBody.messageId,
		// 		senderID: senderID,
		// 		msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
		// 		msgType: msgItem.messageType,
		// 		msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
		// 		msgTime: msgItem.msgTime,
		// 		msgContent: JSON.stringify({
		// 			voiceURL: msgItem.messageBody.voiceUrl,
		// 			voiceTime: msgItem.messageBody.voiceTimeL,
		// 			voiceName: '语音消息',
		// 			voiceSize: msgItem.messageBody.voiceSize,
		// 			voiceSuffix: msgItem.messageBody.voiceSuffix,
		// 			localUrl: res
		// 		}),
		// 		callIdList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		// 	}
	
		// 	try {
		// 		const chatManager = new ChatManager(1, msgItem.groupId);
      	// 		chatManager.insertChatData(msgData);
		// 		// await insertGroupChatToTable(msgItem.groupId, msgData)
		// 		//入库成功 渲染页面
		// 		// notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
		// 		if (!isHistory) {
		// 			pushDataChat({
		// 				thirdID: msgItem.groupId,
		// 				thirdType: msgItem.chartType,
		// 				msgData,
		// 				fromServer:true
		// 			})
		// 		}
		// 	} catch (error) {
		// 		console.error(`handleVoiceMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID} `, error)
		// 	}
			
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

export { handleVoiceMessage }
