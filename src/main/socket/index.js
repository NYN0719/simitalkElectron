
import { store } from '../ele-store'
import { getRequestString, getHeader } from '../utils'
import { handleFirendMessage, handleGroupMessage, handleChatMessage, handleChatRevokeMessage, handleTelMessage } from '../handleMessage'
import { sendSessionData } from '../handleMessage/session'
import { OBJECTTYPE } from '../constant'
import { sendRefreshToken, notifyRenderer } from '../ipcMainEvents'
import changeMsgState from '../handleMessage/changeMsgState'
const WebSocket = require('ws')


// const host = '111.193.48.174'
// const port = 8198

const url = import.meta.env.VITE_SOCKET_URL
// const wsUrl = `ws://${host}:${port}`
// const wsUrl = `wss://imsk2.dw20.net`
const wsUrl = url;
let ws = null
let timer = null
let accident = true
// 检查连接状态的函数
function isWebSocketConnected() {
	return ws && ws.readyState === ws.OPEN
}


function refreshToken() {
	setTimeout(() => {
		sendRefreshToken({}).then((res) => {
			console.log('---res--', res)
			if (res.type == 2) {
				refreshToken()
			} else {
				const headers = getHeader({})
				createWebSocket({ headers })
			}

		})
	}, 3000)
}

function createWebSocket(config) {
	// 创建一个WebSocket实例
	ws = new WebSocket(wsUrl, config)
	console.log('createWebSocket')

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
		if (error.message.includes('401')) {
			console.error('Unauthorized access: 401 error');
			// setTimeout(() => {
			// 	ws = null
			// 	sendRefreshToken({}).then((res) => {
			// 		const headers = getHeader({})
			// 		createWebSocket({ headers })
			// 	}).catch((error) => {
			// 		console.log('---error---', error)
			// 	})
			// }, 5000)
			refreshToken()
		}
	})

	// 当连接关闭时触发
	ws.on('close', function close() {
		console.log(`WebSocket close.(time: ${new Date().toLocaleString()})`)
		if (accident) {
			// setTimeout(() => {
			// 	ws = null
			// 	sendRefreshToken({}).then((res) => {
			// 		const headers = getHeader({})
			// 		createWebSocket(event, { headers })
			// 	}).catch((error) => {
			// 		console.log('---error---', error)
			// 	})
			// }, 10000)
			refreshToken()
		}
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
		sendMsg(data)
	}, 10000)
}

//上线
function online() {
	const data = {
		objectType: 5,
		userId: store.get(`state.userInfo.id`),
		deviceType: 2, //0-Android 1-IOS 2-PC
		deviceToken: '',
		listCount: 100,
		friendList: [],
		groupList: [],
		messageBody: {},
		sortType: 'all', //desc-降序，asc-升序,all-全部
		requestVersion: 1
	}
	sendMsg(data)
}

//下线
function Offline() {
	console.log(`xia xian le `)
	const data = {
		objectType: 6,
		userId: store.get(`state.userInfo.id`),
	}
	sendMsg(data)
	accident = false
	clearInterval(timer)
	store.delete(`state`)
	store.delete(`selectedfriend`)
	store.delete(`groupList`)
	store.delete(`fiendList`)
}

//处理返回message
function handleMessage(messageString) {
	console.log('messageString', messageString)
	switch (Number(messageString.objectType)) {
		case OBJECTTYPE.HEART:
			// 100代表心跳
			break
		case OBJECTTYPE.ONLINE:
			// 5代表上线
			//可以在这里运行初始化代码
			sendSessionData()
			break
		case OBJECTTYPE.OFFLINE:
			console.log(`get messageString (time: ${new Date().toLocaleString()}) :xia xian le`)
			break
		case OBJECTTYPE.CHAT:
			// 1代表聊天
			handleChatMessage(messageString)
			break
		case OBJECTTYPE.REVOKE:
			// 2代表撤回
			handleChatRevokeMessage(messageString)
			break
		case OBJECTTYPE.SENDMSGCALLBACK:
			// 3代表发送消息回执
			//根据好友ID确认修改的表名，消息Id修改消息发送状态 msgState  //消息状态  0原生  1  发送中  2 成功  3 失败
			changeMsgState(messageString)
			break
		case OBJECTTYPE.UNREADMSG:
			// 0代表未读消息
			//处理群聊未读消息
			if (messageString.unreadGroupList && messageString.unreadGroupList.length > 0) {
				handleGroupMessage(messageString.unreadGroupList)
			}
			//处理私聊未读消息
			if (messageString.unreadFriendList && messageString.unreadFriendList.length > 0) {
				handleFirendMessage(messageString.unreadFriendList)
			}
			break
		case OBJECTTYPE.OTHERDEVICELOGIN:
			//通知渲染进程登录状态
			notifyRenderer('other-device-login', {})
			break
		case OBJECTTYPE.REFRESHTOKEN:
			//调用刷新token后再次发送消息
			sendRefreshToken(messageString.msg).then((res) => {
				sendMsg(JSON.parse(res))
			})
			break
		case OBJECTTYPE.TELSERVICE:
			//处理电话业务
			console.log('get TELSERVICE :', messageString)
			handleTelMessage(messageString)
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
	if (isWebSocketConnected()) {
		const requestString = getRequestString(data)
		// console.log(`---send message加密---: ${requestString}`)
		ws.send(requestString)
	} else {
		console.log('WebSocket is not connected.')
	}
}

export { createWebSocket, sendMsg, Offline }
