import { store } from '../ele-store'
import { getRequestString } from '../utils'
import { handleFirendMessage, handleGroupMessage, handleChatMessage } from '../handleMessage'
const WebSocket = require('ws')

// 指定主机和端口
// const host = '111.193.48.174'
// const port = 18998

const host = '192.168.1.21'
const port = 18765
let ws = null
let socketIsOpen = false
let timer = null
// 检查连接状态的函数
function isWebSocketConnected() {
	return ws.readyState === WebSocket.OPEN
}
function createWebSocket(event, config) {
	if (socketIsOpen) {
		return
	}
	socketIsOpen = true
	// 创建一个WebSocket实例
	ws = new WebSocket(`ws://${host}:${port}`, config)

	// 当连接建立时触发
	ws.on('open', function open() {
		console.log(`WebSocket open. (time: ${new Date().toLocaleString()}) `)
		//链接成功 发送上线和保持心跳
		online()
		heartbeat()
	})

	// 当接收到消息时触发
	ws.on('message', function incoming(message) {
		const messageString = JSON.parse(message.toString())
		handleMessage(messageString)
	})

	// 当发生错误时触发
	ws.on('error', function error(error) {
		console.error(`WebSocket error (time: ${new Date().toLocaleString()}) :`, error)
	})

	// 当连接关闭时触发
	ws.on('close', function close() {
		console.log(`WebSocket close.(time: ${new Date().toLocaleString()})`)
	})

	// 当连接断开时触发
	ws.on('disconnect', function disconnect() {
		console.log(`WebSocket disconnect. (time: ${new Date().toLocaleString()}) `)
	})
}

//保持心跳
function heartbeat() {
	const data = {
		objectType: 100,
		userId: store.get(`state.userInfo.id`),
	}
	timer && clearInterval(timer)
	timer = setInterval(() => {
		const requestString = getRequestString(data)
		ws.send(requestString)
	}, 10000)
}

//上线
function online() {
	const data = {
		objectType: 5,
		userId: store.get(`state.userInfo.id`),
		deviceType: 2, //0-Android 1-IOS 2-PC
		deviceToken: '',
		listCount: 10,
		friendList: [],
		groupList: [],
		messageBody: {},
		sortType: 'all', //desc-降序，asc-升序,all-全部
	}
	const requestString = getRequestString(data)
	ws.send(requestString)
}

//下线
function Offline() {
	const data = {
		objectType: 6,
		userId: store.get(`state.userInfo.id`),
	}
	const requestString = getRequestString(data)
	ws.send(requestString)
}

//处理返回message
function handleMessage(messageString) {
	console.log(`get messageString (time: ${new Date().toLocaleString()}) :`, JSON.stringify(messageString))
	switch (Number(messageString.objectType)) {
		case 100:
			// 100代表心跳
			break
		case 5:
			// 5代表上线
			break
		case 1:
			// 1代表聊天
			handleChatMessage(messageString)
			break
		case 0:
			// 0代表未读消息
			//处理群聊未读消息
			if (messageString.unreadGroupList && messageString.unreadGroupList.length > 0) {
				handleGroupMessage(messageString.unreadGroupList)
			}
			if (messageString.unreadFriendList && messageString.unreadFriendList.length > 0) {
				handleFirendMessage(messageString.unreadFriendList)
			}
			//处理私聊未读消息
			break
		default:
			console.log('get message :', messageString)
			break
	}
}
/**
 * 发送消息到WebSocket服务器。
 * @param {Object} data - 要发送的数据对象，将被转换成请求字符串。
 */
function sendMsg(data) {
	const requestString = getRequestString(data)
	ws.send(requestString)
}

export { createWebSocket, sendMsg }
