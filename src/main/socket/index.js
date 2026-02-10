
import { store, getState } from '../ele-store'
import { getRequestString, getHeader } from '../utils'

import { OBJECTTYPE } from '../constant'

import { sendRefreshToken } from '../ipcMain/ipcMainEvents'
import { checkSocket } from '../network-check'
import MessageQueue from './messageQueue'
const WebSocket = require('ws')
const { powerMonitor } = require('electron');
import { fileSliceUploaderMap, fileSliceDownloaderMap } from '../ipcMain/ipcMainFile'
import { messageStatusManager } from "../index";
import statistics from '../statistics'
import { stopTaskbarFlash } from '../index'
const url = import.meta.env.VITE_SOCKET_URL
const wsUrl = url;
let ws = null
let timer = null
let accident = true
let isConnnecting = false;
const REFRESH_TOKEN_COOLDOWN = 60 * 1000; // 最小刷token间隔，避免在断网时高频调用
const MAX_REFRESH_RETRY = 3;
let lastRefreshTokenAt = 0;
let refreshTokenRunning = false;
const FORCE_REFRESH_401_COOLDOWN = 10 * 1000; // 401 强制刷新最小间隔
const MAX_FORCE_REFRESH_401 = 3; // 401 强制刷新最大次数
let lastForce401RefreshAt = 0;
let force401RefreshCount = 0;
// 发送的消息队列
let messageQueue = new MessageQueue()

// 检查连接状态的函数
const histroyListCount = 20; // 拉取历史消息条数
function isWebSocketConnected() {
	return ws && ws.readyState === ws.OPEN
}

function clearHeartbeatTimer() {
	if (timer) {
		clearInterval(timer)
		timer = null
	}
}

function clearConnectionTimeout() {
	if (connectionTimeout) {
		clearTimeout(connectionTimeout)
		connectionTimeout = null
	}
}

function normalizeSocketUrl(candidateUrl, fallbackUrl) {
	const normalizeProtocol = (u) => {
		if (!u) return u;
		return String(u)
			.trim()
			.replace(/^https:/i, 'wss:')
			.replace(/^http:/i, 'ws:');
	};

	const tryValidate = (u) => {
		if (!u) return null;
		try {
			const parsed = new URL(u);
			if (!['ws:', 'wss:'].includes(parsed.protocol)) return null;
			if (!parsed.hostname) return null;
			return parsed.toString();
		} catch (_) {
			return null;
		}
	};

	const primary = tryValidate(normalizeProtocol(candidateUrl));
	if (primary) return primary;
	return tryValidate(normalizeProtocol(fallbackUrl));
}

async function refreshToken(time, { force = false } = {}) {
	// 防止在网络异常时高频刷新 token
	const now = Date.now();
	if (!force) {
		if (refreshTokenRunning) {
			console.log('Token refresh already running, skip.');
			return;
		}
		if (now - lastRefreshTokenAt < REFRESH_TOKEN_COOLDOWN) {
			console.log(`Skip token refresh, in cooldown ${(now - lastRefreshTokenAt)}ms < ${REFRESH_TOKEN_COOLDOWN}ms`);
			return;
		}
	}

	refreshTokenRunning = true;
	let retryDelay = time || 0;
	let retryCount = 0;

	try {
		while (retryCount <= MAX_REFRESH_RETRY) {
			if (retryDelay) {
				await new Promise(resolve => setTimeout(resolve, retryDelay));
			}

			// 检查WebSocket状态，包括未连接和正在连接中的状态
			if (!ws || ![WebSocket.OPEN, WebSocket.CONNECTING].includes(ws?.readyState)) {
				console.log(`Attempting to refresh token... (time: ${new Date().toLocaleString()}, retry: ${retryCount})`);
				const state = await getState();
				if (!state || !state.userInfo || !state.userInfo.id) {
					console.log('No valid user state found, skipping token refresh');
					return;
				}
				const startTime = Date.now();
				const res = await sendRefreshToken({});
				const endTime = Date.now();
				lastRefreshTokenAt = Date.now();
				statistics.push({eventName:"refresh_token",value:{start:startTime,end:endTime,time:endTime-startTime}})

				if (res.type === 2) {
					retryCount++;
					retryDelay = Math.min((retryDelay || 0) + 1000, 5000);
					console.log(`Token refresh returned type 2, will retry after ${retryDelay}ms`);
					continue;
				}

				const headers = getHeader({});
				createWebSocket('',{ headers });
				reconnectAttempts = 0;
			}
			break;
		}
	} catch (error) {
		console.error('Token refresh failed:', error);
		const nextRetryTime = Math.min((retryDelay || 1000) * 1.5, 30000);
		console.log(`Will retry token refresh in ${nextRetryTime}ms`);
		if (error.message && error.message.includes('401')) {
			console.log('Authentication failed, stopping retry attempts');
			return;
		}
		// 仅当未达到最大次数时重试
		if (retryCount < MAX_REFRESH_RETRY) {
			retryCount++;
			retryDelay = nextRetryTime;
			await refreshToken(retryDelay, { force: true });
		}
	} finally {
		refreshTokenRunning = false;
		if (!lastRefreshTokenAt) {
			lastRefreshTokenAt = Date.now();
		}
	}
}

let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 5000;
const SOCKET_SWITCH_COOLDOWN = 60 * 1000;
const FAILURE_WINDOW = 30 * 1000;
const SWITCH_FAILURE_THRESHOLD = 3;
const MAX_FAILURES_BEFORE_PAUSE = 8;
const RECONNECT_PAUSE_WINDOW = 60 * 1000;
let lastSocketSwitchAt = 0;
let isSwitchingSocket = false;
let consecutiveFailures = 0;
let lastFailureAt = 0;
let reconnectPausedUntil = 0;

// 监听系统睡眠和唤醒事件
powerMonitor.on('resume', async () => {
  console.log('System resumed from sleep');
  // 系统唤醒后等待网络恢复
  await new Promise(resolve => setTimeout(resolve, 2000));

	// 唤醒场景：不要让“暂停重连窗口/失败计数/连接中状态”把恢复流程卡死
	reconnectPausedUntil = 0;
	consecutiveFailures = 0;
	lastFailureAt = 0;
	reconnectAttempts = 0;
	isConnnecting = false;

	// 如果有半开/异常状态的 ws，先清理掉
	try {
		if (ws && ws.readyState !== WebSocket.OPEN) {
			ws.close();
			ws = null;
		}
	} catch (_) {
		ws = null;
	}

	if (!isWebSocketConnected()) {
		console.log('Reconnecting after system resume...');
		try {
			// 先尝试刷新一下 socket 端点（不强依赖成功）
			try {
				await checkSocket();
			} catch (e) {
				console.warn('checkSocket after resume failed:', e?.message || e);
			}

			attemptReconnect();
		} catch (error) {
			console.error('Failed to reconnect after resume:', error);
			attemptReconnect();
		}
	}
});

powerMonitor.on('suspend', () => {
  console.log('System going to sleep');
	clearHeartbeatTimer();
	clearConnectionTimeout();
  if (ws) {
    accident = false; // 标记这是预期的断开，不需要立即重连
    ws.close();
	ws = null
  }
});

let connectionTimeout = null;
async function createWebSocket(event, config) {
	let startTime = Date.now();
	accident = true;
	// 创建一个WebSocket实例
	let socketIp = getState('','socketIp');
	// 环境切换时，确保清理旧连接和状态
	if (ws) {
		console.log(`Cleaning up existing WebSocket connection...`);
		ws.close();
		ws = null;
		clearHeartbeatTimer();
		clearConnectionTimeout();
		// 等待一段时间确保连接完全关闭
		await new Promise(resolve => setTimeout(resolve, 1000));
	}

	// 确保在创建新连接前已经获取有效token，且避免高频刷新
	try {
		const state = await getState();
		if (!state || !state.userInfo || !state.userInfo.id) {
			console.log('No valid user state found, cannot create WebSocket');
			return;
		}
		if (!refreshTokenRunning && (Date.now() - lastRefreshTokenAt >= REFRESH_TOKEN_COOLDOWN)) {
			refreshTokenRunning = true;
			const startTime = Date.now();
			const res = await sendRefreshToken({});
			const endTime = Date.now();
			lastRefreshTokenAt = Date.now();
			statistics.push({eventName:"refresh_token",value:{start:startTime,end:endTime,time:endTime-startTime}})
			if (res.type === 2) {
				console.log('Pre-connect token refresh returned type 2, delaying socket creation');
				refreshTokenRunning = false;
				await refreshToken(1000);
				return;
			}
			refreshTokenRunning = false;
		} else {
			console.log('Skip pre-connect token refresh due to cooldown or ongoing refresh');
		}
	} catch (error) {
		refreshTokenRunning = false;
		console.error('Failed to refresh token before creating WebSocket:', error);
		return;
	}

	const normalizedUrl = normalizeSocketUrl(socketIp, wsUrl);
	if (!normalizedUrl) {
		console.error('Invalid domain name or IP address (socket url). candidate:', socketIp, 'fallback:', wsUrl);
		recordFailure('invalid_url');
		attemptReconnect();
		return;
	}
	const url = normalizedUrl;
	console.log('创建socketUrl:', url);
	// 如果已存在连接，先关闭它
	if (ws) {
		console.log(`Closing existing WebSocket connection. Current state: ${ws.readyState}`);
		ws.close();
	}
	
	try {
		console.log(`Attempting to create WebSocket connection to: ${url}`);
		console.log('Connection config:', JSON.stringify(config));
		config.rejectUnauthorized = false;
		ws = new WebSocket(url, config);

		// 添加连接超时处理
		clearConnectionTimeout();
		connectionTimeout = setTimeout(() => {
			try {
				if (ws&&ws.readyState !== WebSocket.OPEN) {
					console.log('WebSocket connection timeout : ws连接超时');
					recordFailure('timeout');
					ws.close();
					attemptReconnect()
				}
			} catch (error) {
				console.log('error',error)
			}
		}, RECONNECT_INTERVAL);

	} catch (error) {
		console.error('Failed to create WebSocket:', error);
		recordFailure('create_failed');
		attemptReconnect();
		return;
	}

	ws.on('open', function open() {
		console.log(`WebSocket连接成功! 连接时间: ${new Date().toLocaleString()}`);
		console.log(`WebSocket URL: ${url}`);
		console.log('WebSocket状态: ' + ws.readyState);
		let endTime = Date.now();
		statistics.push({eventName:"socket_connect",value:{start:startTime,end:endTime,time:endTime-startTime}})
		force401RefreshCount = 0;
		lastForce401RefreshAt = 0;
		consecutiveFailures = 0;
		lastFailureAt = 0;
		reconnectPausedUntil = 0;

		reconnectAttempts = 0;
		messageQueue.reset(); // 重置消息队列
		getOnlineHistroyMessageList({ sortType: 'all', listCount: histroyListCount });
		heartbeat();
		clearConnectionTimeout();
	});

	ws.on('message', function incoming(message) {
		try {
			const rawText = message?.toString?.() ?? '';
			messageQueue.push(JSON.parse(rawText));
		} catch (error) {
			console.error('WebSocket message parse error:', error);
		}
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
		recordFailure('error');
		
		if (error.message?.includes('401')) {
			console.error('Unauthorized access: 401 error - Attempting token refresh');
			// 401 时的强制刷新需要节流，防止循环刷
			const now = Date.now();
			if (force401RefreshCount >= MAX_FORCE_REFRESH_401) {
				console.log('401 refresh limit reached, skip further token refresh attempts');
				return;
			}
			if (now - lastForce401RefreshAt < FORCE_REFRESH_401_COOLDOWN) {
				console.log('Skip force token refresh due to 401 cooldown');
				attemptReconnect();
				return;
			}
			force401RefreshCount++;
			lastForce401RefreshAt = now;
			refreshToken(0, { force: true });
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
		messageQueue.reset(); // 重置消息队列
		clearHeartbeatTimer();
		clearConnectionTimeout();
		recordFailure('close');
		if (accident) {
			attemptReconnect();
		}
	});

	ws.on('disconnect', function disconnect() {
		console.log(`WebSocket disconnect. (time: ${new Date().toLocaleString()}) `);
		clearHeartbeatTimer();
		clearConnectionTimeout();
		recordFailure('disconnect');
		attemptReconnect();
	});
}

function attemptReconnect() {
	if (reconnectPausedUntil && Date.now() < reconnectPausedUntil) {
		console.log(`Reconnect paused until ${new Date(reconnectPausedUntil).toLocaleString()}`);
		return;
	}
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
		const switched = trySwitchSocketAndReconnect('max_reconnect_attempts');
		if (switched) {
			return;
		}
		refreshToken(1000);
	}
}

function recordFailure(reason = '') {
	const now = Date.now();
	if (now - lastFailureAt > FAILURE_WINDOW) {
		consecutiveFailures = 0;
	}
	consecutiveFailures++;
	lastFailureAt = now;

	if (consecutiveFailures >= SWITCH_FAILURE_THRESHOLD) {
		const switched = trySwitchSocketAndReconnect(`failure_${reason}_${consecutiveFailures}`);
		if (switched) {
			consecutiveFailures = 0;
			return;
		}
	}

	if (consecutiveFailures >= MAX_FAILURES_BEFORE_PAUSE) {
		reconnectPausedUntil = now + RECONNECT_PAUSE_WINDOW;
		console.log(`Reconnect paused for ${RECONNECT_PAUSE_WINDOW}ms due to frequent failures`);
	}
}

function trySwitchSocketAndReconnect(reason = '') {
	if (import.meta.env.VITE_ENVIRMENT_NAME === 'development') {
		return false;
	}
	const now = Date.now();
	if (isSwitchingSocket) {
		console.log('Skip socket switch: switching in progress');
		return false;
	}
	if (now - lastSocketSwitchAt < SOCKET_SWITCH_COOLDOWN) {
		console.log(`Skip socket switch: cooldown ${now - lastSocketSwitchAt}ms < ${SOCKET_SWITCH_COOLDOWN}ms`);
		return false;
	}

	isSwitchingSocket = true;
	lastSocketSwitchAt = now;
	console.log(`Attempting to switch socket endpoint. reason=${reason}`);

	checkSocket()
		.then(() => {
			reconnectAttempts = 0;
			const headers = getHeader({});
			createWebSocket('', { headers });
		})
		.catch((error) => {
			console.error('Socket switch failed:', error);
		})
		.finally(() => {
			isSwitchingSocket = false;
		});

	return true;
}

//保持心跳
function heartbeat() {
	const data = {
		objectType: 100,
		userId: store.get(`state.userInfo.id`),
	}
	clearHeartbeatTimer()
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
	clearHeartbeatTimer()
	clearConnectionTimeout()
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
		value && value.cancelOrPause && value.cancelOrPause()
	});
	fileSliceDownloaderMap.clear();
	// 下线时关闭socket
	if(ws){
		ws.close();
		ws = null;
	}
	stopTaskbarFlash();
}

//处理返回message

/**
 * 发送消息到WebSocket服务器。
 * @param {Object} data - 要发送的数据对象，将被转换成请求字符串。
 */
function sendMsg(data) {
	if (isWebSocketConnected()) {
		// 合并转发不使用状态，因为消息回执没有msgContent
		if(data.objectType == OBJECTTYPE.CHAT && !data.mergedForward) {
			messageStatusManager.addMessage(data);
		}
		if(data.objectType == OBJECTTYPE.SENDMSGONEBYONE){
			messageStatusManager.addForwardSingleMessage(data);
		}

		const requestString = getRequestString(data)
		ws.send(requestString)
	} else {
		console.log('WebSocket is not connected.')
	}
}

export { createWebSocket, sendMsg, Offline, getHistoryMessageList }
