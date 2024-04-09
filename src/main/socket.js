import { store } from './ele-store'
import { getRequestString } from './utils'
const WebSocket = require('ws')

// 指定主机和端口
// const host = '111.193.48.174'
// const port = 18998

const host = '192.168.1.21'
const port = 18998
let ws = null
let socketIsOpen = false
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
		console.log('WebSocket open.')
		//链接成功 发送上线和保持心跳
		let data = {
			objectType: 100,
			userId: store.get(`state.userInfo.id`),
		}
		const requestString = getRequestString(data)
		ws.send(requestString)
	})

	// 当接收到消息时触发
	ws.on('message', function incoming(message) {
		const messageString = message.toString()
		console.log('get message :', messageString)
	})

	// 当发生错误时触发
	ws.on('error', function error(error) {
		console.error('WebSocket error :', error)
	})

	// 当连接关闭时触发
	ws.on('close', function close() {
		console.log('WebSocket close.')
	})

	// 当连接断开时触发
	ws.on('disconnect', function disconnect() {
		console.log('WebSocket disconnect.')
	})
}

function snedMessage(event, msg) {
	if (socketIsOpen) {
		ws.send(msg)
	}
}

export { createWebSocket }
