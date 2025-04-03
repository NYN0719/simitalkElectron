
import { store, getState } from '../ele-store'
import { getRequestString, getHeader } from '../utils'
import { handleFirendMessage, handleGroupMessage, handleChatMessage, handleChatRevokeMessage, telMessage } from '../handleMessage'
import { OBJECTTYPE } from '../constant'
import {
	getHistoryChatResult,
	getAllHistoryChatResult
} from "../ipcMain/ipcMainChat"
import { sendRefreshToken, notifyRenderer } from '../ipcMain/ipcMainEvents'
import changeMsgState from '../handleMessage/changeMsgState'
import MessageQueue from './messageQueue'
const WebSocket = require('ws')
const { powerMonitor } = require('electron');
import { fileSliceUploaderMap, fileSliceDownloaderMap } from '../ipcMain/ipcMainFile'

const url = import.meta.env.VITE_SOCKET_URL
const wsUrl = url;
let ws = null
let timer = null
let accident = true
let isConnnecting = false;
// 发送的消息队列
let messageQueue = new MessageQueue()
// 检查连接状态的函数
const histroyListCount = 20; // 拉取历史消息条数
function isWebSocketConnected() {
	return ws && ws.readyState === ws.OPEN
}

async function refreshToken(time) {
	try {
		await new Promise(resolve => setTimeout(resolve, time));
		if (!ws || (ws?.readyState !== 1 && ws?.readyState !== 0)) {
			const res = await sendRefreshToken({});
			if (res.type === 2) {
				await refreshToken(1000);
			} else {
				const headers = getHeader({});
				createWebSocket('', { headers });
				// 重置重连计数
				reconnectAttempts = 0;
			}
		}
	} catch (error) {
		console.error('Token refresh failed:', error);
		// 如果刷新token失败，增加重试间隔
		await refreshToken(Math.min(time * 2, 30000));
	}
}

let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 5000;

// 监听系统睡眠和唤醒事件
powerMonitor.on('resume', () => {
  console.log('System resumed from sleep');
  if (!isWebSocketConnected()) {
    console.log('Reconnecting after system resume...');
    const headers = getHeader({});
    createWebSocket('', { headers });
  }
});

powerMonitor.on('suspend', () => {
  console.log('System going to sleep');
  if (ws) {
    accident = false; // 标记这是预期的断开，不需要立即重连
    ws.close();
  }
});

function createWebSocket(event, config) {
	accident = true;
	reconnectAttempts = 0;
	// 创建一个WebSocket实例
	let socketIp = getState('', 'socketIp');
	if (socketIp) {
		socketIp = socketIp.replace('https', 'wss');
	}
	const url = socketIp ? socketIp : wsUrl;
	ws = new WebSocket(url, config);
	console.log('createWebSocket');

	ws.on('open', function open() {
		console.log(`WebSocket open. (time: ${new Date().toLocaleString()}) `);
		reconnectAttempts = 0;
		getOnlineHistroyMessageList({ sortType: 'all', listCount: histroyListCount });
		heartbeat();
	});

	ws.on('message', function incoming(message) {
		const messageString = JSON.parse(message.toString());
		handleMessage(messageString);
	});

	ws.on('error', function error(error) {
		console.error(`WebSocket error (time: ${new Date().toLocaleString()}) :`, error);
		if (error.message.includes('401')) {
			console.error('Unauthorized access: 401 error');
			// 立即尝试刷新token
			refreshToken(0);
		} else {
			attemptReconnect();
		}
	});

	ws.on('close', function close(error) {
		console.log(`WebSocket close.(time: ${new Date().toLocaleString()})`, error);
		if (accident) {
			attemptReconnect();
		}
	});

	ws.on('disconnect', function disconnect() {
		console.log(`WebSocket disconnect. (time: ${new Date().toLocaleString()}) `);
		attemptReconnect();
	});
}

function attemptReconnect() {
	if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
		reconnectAttempts++;
		console.log(`Attempting to reconnect... (Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
		setTimeout(() => {
			if (!isWebSocketConnected()) {
				const headers = getHeader({});
				createWebSocket('', { headers });
			}
		}, RECONNECT_INTERVAL);
	} else {
		console.log('Max reconnection attempts reached. Please check your connection.');
		refreshToken(10000);
	}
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

function getOnlineHistroyMessageList({ listCount = histroyListCount }) {
	const data = {
		objectType: 5,
		userId: store.get(`state.userInfo.id`),
		deviceType: 2, //0-Android 1-IOS 2-PC
		deviceToken: '',
		listCount,
		friendList: [],
		groupList: [],
		messageBody: {},
		sortType: 'all', //desc-降序，asc-升序,all-全部
		requestVersion: 2
	}
	sendMsg(data)

}

// 获取 历史消息列表, 参数默认值
function getHistoryMessageList({ sortType = 'desc', listCount = histroyListCount, msgTime = new Date().getTime(),
	thirdType, thirdID
}) {
	const data = {
		objectType: 21,
		userId: store.get(`state.userInfo.id`),
		deviceType: 2, //0-Android 1-IOS 2-PC
		listCount,
		msgTime,
		messageBody: "{}",
		sortType, //desc-降序，asc-升序,all-全部
		requestVersion: 2,
		relationType: String(thirdType),
		thirdId: thirdID
	}
	sendMsg(data)
}



//下线
function Offline() {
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
	// 遍历map并停止所有上传任务
	fileSliceUploaderMap.forEach((value, key) => {
		value.cancelOrPause();
	});
	fileSliceUploaderMap.clear();
	
	// 遍历map并停止所有下载任务
	fileSliceDownloaderMap.forEach((value, key) => {
		value.cancelOrPause()
	});
	fileSliceDownloaderMap.clear();
}

//处理返回message
async function handleMessage(messageString) {
	switch (Number(messageString.objectType)) {
		case OBJECTTYPE.HEART:
			// 100代表心跳
			break
		case OBJECTTYPE.ONLINE:
			// 5代表上线
			//可以在这里运行初始化代码
			break
		case OBJECTTYPE.OFFLINE:
			// console.log(`get messageString (time: ${new Date().toLocaleString()}) :xia xian le`)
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
				await handleGroupMessage(messageString.unreadGroupList, true)
			}
			// 处理私聊未读消息
			if (messageString.unreadFriendList && messageString.unreadFriendList.length > 0) {
				await handleFirendMessage(messageString.unreadFriendList, true)
			}
			if (messageString.sortType === 'all') {
				console.log('getAllHistoryChatResult')
				getAllHistoryChatResult()

			} else if (messageString.sortType === 'desc') {
				console.log('getHistoryChatResult')
				getHistoryChatResult()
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
			telMessage(messageString)
			break
		default:
			// console.log('get message :', messageString)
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
		console.log('心跳' +'-'+ new Date().toLocaleString())
		ws.send(requestString)
	} else {
		console.log('WebSocket is not connected.')
	}
}

export { createWebSocket, sendMsg, Offline, getHistoryMessageList }
