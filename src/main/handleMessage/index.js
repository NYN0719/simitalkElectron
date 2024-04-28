import { handleTextMessage } from './textMsg'
import { createChatTable } from '../SQLite/chatSQLiteManager'
import { createGroupChatTable } from '../SQLite/groupChatSQLiteManager'

const MESSAGETYPE = {
	TEXT: 0, //文本消息
	IMAGE: 1, //图片
	VOICE: 2, //语音
	RED_PACKET: 4, //红包
	FILE: 5, //文件
	CARD: 6, //个人名片
	ADDGROUP: 12, //加入群的消息
	VIDEO: 13, //视频
}

/**
 * 并行处理好友消息的函数。
 * 该函数首先检查未读消息列表是否为空，然后使用 Promise.all 并行处理列表中的每个好友的消息。
 * 对于每个好友，首先创建一个聊天表，然后处理好友的聊天消息列表，将每条消息分类。
 *
 * @param {Array} unreadList 一个包含好友未读消息信息的数组。每个元素都包含一个 friendUserId 和一个 chartList。
 *                           friendUserId 用于标识好友的用户ID，chartList 是该好友的未读消息列表。
 */
async function handleFirendMessage(unreadList) {
	if (!unreadList && unreadList.length == 0) {
		return
	}
	try {
		// 使用 Promise.all 来并行处理 unreadList 中的好友消息
		await Promise.all(
			unreadList.map(async element => {
				// 创建好友消息表
				await createChatTable(element.friendUserId)
				// 将 chartList 处理转换为 Promise 数组
				const promises = element.chartList.map(item => {
					item.chartType = 0
					item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
					return identifyMessageType(item)
				})
				await Promise.all(promises)
			})
		)
	} catch (error) {
		// 错误处理逻辑
		console.error('An error occurred while handling friend messages:', error)
		// 根据业务需求，这里可以添加更多的错误处理逻辑，例如回滚操作、重试机制等
	}
}

/**
 * 并行处理未读群组消息的函数。
 * @param {Array} unreadList 一个包含群组未读消息对象的数组。每个对象包含群组ID和消息列表。
 * 不返回任何内容，即没有返回值。
 */
async function handleGroupMessage(unreadList) {
	if (!unreadList && unreadList.length == 0) {
		return
	}
	try {
		// 使用 Promise.all 来并行处理 unreadList 中的好友消息
		await Promise.all(
			unreadList.map(async element => {
				// 创建群组消息表
				await createGroupChatTable(element.groupId)
				// 将 chartList 处理转换为 Promise 数组
				const promises = element.chartList.map(item => {
					item.chartType = 1
					item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
					return identifyMessageType(item)
				})
				await Promise.all(promises)
			})
		)
	} catch (error) {
		// 错误处理逻辑
		console.error('An error occurred while handling group messages:', error)
	}
}

/**
 * 处理聊天消息的异步函数。
 * @param {Object} chatObj 聊天对象，必须包含chartType, sendUserId和groupId属性。
 *                          chartType定义消息类型（0：好友消息，1：群组消息）。
 *                          sendUserId是发送消息的用户ID，groupId是群组ID（仅当chartType为1时需要）。
 * @throws {Error} 如果chatObj不是对象或其属性不符合要求，则抛出错误。
 */
async function handleChatMessage(chatObj) {
	if (!chatObj || typeof chatObj !== 'object') {
		throw new Error('Invalid chat object')
	}
	chatObj.chartType = Number(chatObj.chartType) //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
	const { chartType, sendUserId, groupId } = chatObj
	if (typeof chartType !== 'number' || (!sendUserId && chartType === 0) || (!groupId && chartType !== 0)) {
		throw new Error('Invalid chat object properties')
	}

	if (chatObj.chartType === 0) {
		// 创建好友消息表
		await createChatTable(chatObj.sendUserId)
	} else if (chatObj.chartType === 1) {
		// 创建群组消息表
		await createGroupChatTable(chatObj.groupId)
	}

	await identifyMessageType(chatObj)
}

/**
 * 根据消息类型识别并处理消息。
 * @param {Object} item - 消息对象，包含消息类型和消息内容。
 * @returns {Promise<void>} 不返回任何内容。
 */
async function identifyMessageType(item) {
	switch (item.messageType) {
		case MESSAGETYPE.TEXT:
			await handleTextMessage(item)
		case MESSAGETYPE.IMAGE:
			break
		case MESSAGETYPE.VOICE:
			break
		case MESSAGETYPE.RED_PACKET:
			break
		case MESSAGETYPE.FILE:
			break
		case MESSAGETYPE.ADDGROUP:
			break
		case MESSAGETYPE.CARD:
		default:
			console.log(`switch default:${item.messageType}`)
	}
}
export { handleFirendMessage, handleGroupMessage, handleChatMessage }
