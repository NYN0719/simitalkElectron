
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
import {batchUpdateSessionStatus,batchUpdateTopOrDisturb} from '../utils/session';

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
		// 检查WebSocket状态，包括未连接和正在连接中的状态
		if (!ws || ![WebSocket.OPEN, WebSocket.CONNECTING].includes(ws?.readyState)) {
			console.log(`Attempting to refresh token... (time: ${new Date().toLocaleString()})`);
			// 在刷新token前先检查store中的状态
			const state = await getState();
			if (!state || !state.userInfo || !state.userInfo.id) {
				console.log('No valid user state found, skipping token refresh');
				return;
			}
			const res = await sendRefreshToken({});
			if (res.type === 2) {
				console.log('Token refresh returned type 2, retrying...');
				await refreshToken(Math.min(time + 1000, 5000));
			} else {
				const headers = getHeader({});
				createWebSocket('',{ headers });
				// 重置重连计数
				reconnectAttempts = 0;
			}
		}
	} catch (error) {
		console.error('Token refresh failed:', error);
		// 如果刷新token失败，使用指数退避策略
		const nextRetryTime = Math.min(time * 1.5, 30000);
		console.log(`Will retry token refresh in ${nextRetryTime}ms`);
		// 检查错误类型，如果是认证错误则不再重试
		if (error.message && error.message.includes('401')) {
			console.log('Authentication failed, stopping retry attempts');
			return;
		}
		await refreshToken(nextRetryTime);
	}
}

let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 5000;

// 监听系统睡眠和唤醒事件
powerMonitor.on('resume', async () => {
  console.log('System resumed from sleep');
  // 系统唤醒后等待网络恢复
  await new Promise(resolve => setTimeout(resolve, 2000));
  if (!isWebSocketConnected()) {
    console.log('Reconnecting after system resume...');
    try {
      const headers = getHeader({});
      createWebSocket('',{ headers });
    } catch (error) {
      console.error('Failed to reconnect after resume:', error);
      attemptReconnect();
    }
  }
});

powerMonitor.on('suspend', () => {
  console.log('System going to sleep');
  if (ws) {
    accident = false; // 标记这是预期的断开，不需要立即重连
    ws.close();
  }
});

let connectionTimeout = null;
async function createWebSocket(event, config) {
	accident = true;
	// 创建一个WebSocket实例
	let socketIp = getState('','socketIp');
	// 环境切换时，确保清理旧连接和状态
	if (ws) {
		console.log(`Cleaning up existing WebSocket connection...`);
		ws.close();
		ws = null;
		clearInterval(timer);
		// 等待一段时间确保连接完全关闭
		await new Promise(resolve => setTimeout(resolve, 1000));
	}

	// 确保在创建新连接前已经获取有效token
	try {
		const state = await getState();
		if (!state || !state.userInfo || !state.userInfo.id) {
			console.log('No valid user state found, cannot create WebSocket');
			return;
		}
		// 刷新token以确保有效性
		await sendRefreshToken({});
	} catch (error) {
		console.error('Failed to refresh token before creating WebSocket:', error);
		return;
	}

	if (socketIp) {
		socketIp = socketIp.replace('https', 'wss');
	}
	const url = socketIp ? socketIp : wsUrl;
	console.log('创建socketUrl:', url);
	// 如果已存在连接，先关闭它
	if (ws) {
		console.log(`Closing existing WebSocket connection. Current state: ${ws.readyState}`);
		ws.close();
	}
	
	try {
		console.log(`Attempting to create WebSocket connection to: ${url}`);
		console.log('Connection config:', JSON.stringify(config));
		ws = new WebSocket(url, config);

		// 添加连接超时处理
		 connectionTimeout = setTimeout(() => {
			try {
				if (ws&&ws.readyState !== WebSocket.OPEN) {
					console.log('WebSocket connection timeout : ws连接超时');
					ws.close();
					attemptReconnect()
				}
			} catch (error) {
				console.log('error',error)
			}
		}, RECONNECT_INTERVAL);

	} catch (error) {
		console.error('Failed to create WebSocket:', error);
		return;
	}

	ws.on('open', function open() {
		console.log(`WebSocket连接成功! 连接时间: ${new Date().toLocaleString()}`);
		console.log(`WebSocket URL: ${url}`);
		console.log('WebSocket状态: ' + ws.readyState);
		reconnectAttempts = 0;
		getOnlineHistroyMessageList({ sortType: 'all', listCount: histroyListCount });
		heartbeat();
		clearTimeout(connectionTimeout);
	});

	ws.on('message', function incoming(message) {
		const messageString = JSON.parse(message.toString());
		handleMessage(messageString);
	});

	ws.on('error', function error(error) {
		console.error(`WebSocket error (time: ${new Date().toLocaleString()}) :`, error);
		// 安全地记录WebSocket状态
		if (ws) {
			console.error('WebSocket state:', ws.readyState);
		} else {
			console.error('WebSocket instance is null');
		}
		console.error('Connection URL:', url);
		console.error('Connection config:', config);
		
		if (error.message?.includes('401')) {
			console.error('Unauthorized access: 401 error - Attempting token refresh');
			// 立即尝试刷新token
			refreshToken(0);
		} else if (error.code === 'ECONNREFUSED') {
			console.error('Connection refused - Server may not be ready');
			attemptReconnect();
		} else {
			console.error('Unexpected WebSocket error:', error.message || 'Unknown error');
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
	// 避免重复重连
	if (isConnnecting) {
		console.log('Already attempting to reconnect...');
		return;
	}

	// 检查用户状态
	const state = store.get('state');
	if (!state || !state.userInfo || !state.userInfo.id) {
		console.log('No valid user state found, skipping reconnection');
		return;
	}

	if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
		isConnnecting = true;
		reconnectAttempts++;
		const currentTime = new Date().toLocaleString();
		const backoffTime = RECONNECT_INTERVAL * Math.pow(1.5, reconnectAttempts - 1);
		console.log(`Attempting to reconnect... (Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}) at ${currentTime}`);
		console.log(`Using backoff time: ${backoffTime}ms`);

		setTimeout(async () => {
			try {
				if (!isWebSocketConnected()) {
					console.log('Getting new headers for reconnection...');
					const headers = getHeader({});
					console.log('Attempting to create new WebSocket connection...');
					createWebSocket('',{ headers });
				}
			} catch (error) {
				console.error('Error during reconnection attempt:', error);
				// 如果重连过程中出错，递归尝试下一次重连
				attemptReconnect();
			} finally {
				isConnnecting = false;
			}
		}, backoffTime);
	} else {
		console.log('Max reconnection attempts reached. Attempting to refresh token...');
		isConnnecting = false;
		refreshToken(1000);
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
async function handleMessage(message) {
	if(Number(message.objectType) !== 100){
		console.log("ws message objectType:",message.objectType)
	}
	switch (Number(message.objectType)) {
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
			console.log("ws message.chat:",`sendUserId:${message.sendUserId},groupId:${message.groupId},time:${message.msgTime}`)
			// 1代表聊天
			handleChatMessage(message)
			break
		case OBJECTTYPE.REVOKE:
			console.log("ws message.revoke",`sendUserId:${message.sendUserId},groupId:${message.groupId}`)
			// 2代表撤回
			handleChatRevokeMessage(message)
			break
		case OBJECTTYPE.SENDMSGCALLBACK:
			// 3代表发送消息回执
			//根据好友ID确认修改的表名，消息Id修改消息发送状态 msgState  //消息状态  0原生  1  发送中  2 成功  3 失败
			changeMsgState(message)
			break
		case OBJECTTYPE.UNREADMSG:
			// 0代表未读消息
			//处理群聊未读消息
			if (message.unreadGroupList && message.unreadGroupList.length > 0) {
				await handleGroupMessage(message.unreadGroupList, true)
			}
			// 处理私聊未读消息
			if (message.unreadFriendList && message.unreadFriendList.length > 0) {
				await handleFirendMessage(message.unreadFriendList, true)
			}
			if (message.sortType === 'all') {
				console.log('getAllHistoryChatResult')
				getAllHistoryChatResult()

			} else if (message.sortType === 'desc') {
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
			sendRefreshToken(message.msg).then((res) => {
				sendMsg(JSON.parse(res))
			})
			break
		case OBJECTTYPE.TELSERVICE:
			//处理电话业务
			console.log('ws message.TELSERVICE :', message)
			telMessage(message)
			break
		case OBJECTTYPE.UPDATARISKUSERORGROUP:
			//更新风险用户或群  安全推到后端，后端再推到前端
			notifyRenderer('refresh-risk-info', messageString)
			break
		case OBJECTTYPE.SESSION_SETTING_ALL:
			console.log('ws message.SESSION_SETTING_ALL')
			if(!message.userSettings) return;
			batchUpdateSessionStatus(message.userSettings)
			break;
		case OBJECTTYPE.SESSION_SETTING_SINGLE:
			console.log('ws message.SESSION_SETTING_SINGLE')
			if(!message.changes || message.changes.length === 0) return;
			batchUpdateTopOrDisturb(message.changes);
			break;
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
		ws.send(requestString)
	} else {
		console.log('WebSocket is not connected.')
	}
}

export { createWebSocket, sendMsg, Offline, getHistoryMessageList }
