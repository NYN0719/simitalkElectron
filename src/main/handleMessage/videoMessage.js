import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
import FileDownloader from '../file/fileDown'
import path from 'path';
import {pushDataChat} from '../ipcMain/ipcMainChat'



async function handleVideoMessage(msgItem) {
	const global = await getState()
	const senderID = Number(msgItem.userId || msgItem.sendUserId || msgItem.friendUserId);


	// 下载图片
	let localUrl = ''
	try {
		const parsedUrl = new URL(msgItem.messageBody.videoImageUrl);
		const fileNameWithExt = path.basename(parsedUrl.pathname);
		const fileSliceDownloader = new FileDownloader({ fileName: `${fileNameWithExt}`, fileUrl: msgItem.messageBody.videoImageUrl })
		localUrl = await fileSliceDownloader.downloadFile()
	} catch (error) {
		console.log(error)
	}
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
			msgContent: JSON.stringify({
				fileURL: msgItem.messageBody.videoUrl,
				fileName: 'video',
				fileSize: msgItem.messageBody.videoSize,
				fileType: 5,
				fileSuffix: msgItem.messageBody.videoSuffix,
				filePayPrice: '',
				filePayCurrency: '',
				//0
				fileState: 0,
				fileIsPay: 0,
				videoImageUrl: localUrl,
				//进度
				percentage: 0,
				localUrl: '',
			})
		}
		//插入好友消息
		try {
			await insertChatToTable(msgItem.clientTableId, msgData)
			//入库成功 渲染页面
			// notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
			pushDataChat({
				thirdID: msgItem.clientTableId,
				thirdType: msgItem.chartType,
				msgData
			})
			callback()
		} catch (error) {
			console.error('handleVideoMessage insertChatToTable error', error)
		}


	} else if (msgItem.chartType === 1) {
		//chartType=1 群聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,

			msgContent: JSON.stringify({
				fileURL: msgItem.messageBody.videoUrl,
				videoImageUrl: localUrl,
				fileName: 'video',
				fileSize: msgItem.messageBody.videoSize,
				fileType: 5,
				fileSuffix: msgItem.messageBody.videoSuffix,
				filePayPrice: '',
				filePayCurrency: '',
				fileState: 0,
				fileIsPay: 0,
				//进度
				percentage: 0,
				vidoeLocalUrl: '',
			}),
			callIDList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		}
		try {
			await insertGroupChatToTable(msgItem.groupId, msgData)
			//入库成功 渲染页面
			// notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
			pushDataChat({
				thirdID: msgItem.groupId,
				thirdType: msgItem.chartType,
				msgData
			})
			callback()
		} catch (error) {
			console.error('handleVideoMessage insertGroupChatToTable', error)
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

export { handleVideoMessage }
