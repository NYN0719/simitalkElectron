import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
function handleTextMessage(msgItem) {
	const msgData = {
		clientMsgID: msgItem.messageBody.clientMessageId,
		serverMsgID: msgItem.messageBody.messageId,
		senderID: msgItem.friendUserId,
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
	insertChatToTable(msgItem.friendUserId, msgData, callback)
	function callback() {
		const reData = {
			objectType: 3,
			chartType: 0,
			messageId: msgItem.messageBody.messageId,
		}
		handleReadCallback(reData)
	}
}

export { handleTextMessage }
