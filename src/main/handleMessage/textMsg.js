import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { notifyRenderer } from '../ipcMainEvents'
async function handleTextMessage(msgItem) {
	const senderID = msgItem.sendUserId || msgItem.friendUserId
	if (msgItem.chartType === 0) {
		//chartType=0 私聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			//文本消息内容
			msgContent: aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0]),
			withdrawText: '', //撤回的消息文本内容
			//图片消息内容
			picOriginalURL: '',
			picWidth: '',
			picHeight: '',
			picSuffix: '',
			thumbURL: '',
			thumbName: '',
			thumbWidth: '',
			thumbHeight: '',
			picName: '',
			//语音消息内容
			voiceURL: '',
			voiceTime: '',
			voiceName: '',
			voiceSize: '',
			voiceSuffix: '',
			//文件消息内容
			fileURL: '',
			fileName: '',
			fileSize: '',
			fileType: '',
			fileSuffix: '',
			filePayPrice: '',
			filePayCurrency: '',
			fileState: '',
			fileIsPay: '',
			//名片消息内容
			cardNick: '',
			cardName: '',
			cardAvatarURL: '',
			cardID: '',
			cardAccount: '',
			//红包消息内容
			redPacketPrice: '',
			redPacketCurrency: '',
			redPacketDesc: '',
			redPacketState: '',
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
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			userPic: '',
			userName: '',
			//文本消息内容
			msgContent: aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0]),
			withdrawText: '', //撤回的消息文本内容
			//图片消息内容
			picOriginalURL: '',
			picWidth: '',
			picHeight: '',
			picSuffix: '',
			thumbURL: '',
			thumbName: '',
			thumbWidth: '',
			thumbHeight: '',
			picName: '',
			//语音消息内容
			voiceURL: '',
			voiceTime: '',
			voiceName: '',
			voiceSize: '',
			voiceSuffix: '',
			//文件消息内容
			fileURL: '',
			fileName: '',
			fileSize: '',
			fileType: '',
			fileSuffix: '',
			filePayPrice: '',
			filePayCurrency: '',
			fileState: '',
			fileIsPay: '',
			//红包消息内容
			redPacketPrice: '',
			redPacketCurrency: '',
			redPacketDesc: '',
			redPacketState: '',

			//群组消息内容
			groupID: msgItem.groupId,
			groupAvatarURL: '',
			groupName: '',
			groupDes: '',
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

export { handleTextMessage }
