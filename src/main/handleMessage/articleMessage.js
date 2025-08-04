import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'

async function handArticleMessage(msgItem, isHistory) {
	const global = await getState()
	const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
	typeof msgItem.messageBody.messageContent === 'object' ? msgItem.messageBody.messageContent = JSON.stringify(msgItem.messageBody.messageContent) : null
	if (msgItem.chartType === 0) {
		//chartType=0 私聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: msgItem.isSelf?global.userInfo.id:senderID,
			msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			msgContent: msgItem.messageBody.messageContent,
		}
		//插入好友消息
		try {
			const chatManager = new ChatManager(0, msgItem.clientTableId);
			chatManager.insertChatData(msgData);
			// await insertChatToTable(msgItem.clientTableId, msgData)
			if (!isHistory) {
				pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData,fromServer:true })
			}
		} catch (error) {
			console.error('handArticleMessage insertChatToTable error', error)
		}
		callback()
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
			msgContent: msgItem.messageBody.messageContent,
			callIdList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		}
		try {
			const chatManager = new ChatManager(1, msgItem.groupId);
			chatManager.insertChatData(msgData);
			// await insertGroupChatToTable(msgItem.groupId, msgData)
			//入库成功 渲染页面
			if (!isHistory) {
				pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData,fromServer:true })
			}
		} catch (error) {
			console.error('handArticleMessage insertGroupChatToTable error', error)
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

export { handArticleMessage }
