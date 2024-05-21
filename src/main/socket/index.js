import { store } from '../ele-store'
import { getRequestString } from '../utils'
import { handleFirendMessage, handleGroupMessage, handleChatMessage } from '../handleMessage'
import { createChatTable } from '../SQLite/chatSQLiteManager'
import { createGroupChatTable } from '../SQLite/groupChatSQLiteManager'
import { sendSessionData } from '../handleMessage/session'
import { OBJECTTYPE } from '../constant'
import changeMsgState from '../handleMessage/changeMsgState'
const WebSocket = require('ws')

const host = '192.168.1.21'
const port = 18998
let ws = null
let timer = null
// 检查连接状态的函数
function isWebSocketConnected() {
  console.log('readyState', ws.readyState)
}
function createWebSocket(event, config) {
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
    if (error.message.includes('401')) {
      console.error('Unauthorized access: 401 error');
    }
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
		listCount: 10,
		friendList: [],
		groupList: [],
		messageBody: {},
		sortType: 'all', //desc-降序，asc-升序,all-全部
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
  clearInterval(timer)
  store.delete(`state`)
  store.delete(`selectedfriend`)
  store.delete(`groupList`)
  store.delete(`fiendList`)
}

//处理返回message
function handleMessage(messageString) {
	console.log(`get messageString (time: ${new Date().toLocaleString()}) :`, JSON.stringify(messageString))
	switch (Number(messageString.objectType)) {
		case OBJECTTYPE.HEART:
			// 100代表心跳
			break
		case OBJECTTYPE.ONLINE:
			// 5代表上线
      //可以在这里运行初始化代码
      sendSessionData()
      //创建好友表和群表
      createFriendTables()
      createGroupTables()
			break
    case OBJECTTYPE.OFFLINE:
	    console.log(`get messageString (time: ${new Date().toLocaleString()}) :xia xian le`)
      break
		case OBJECTTYPE.CHAT:
			// 1代表聊天
			handleChatMessage(messageString)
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

async function createFriendTables(){ // 修改函数名以匹配复数形式
  // 从存储中获取朋友列表，假设已进行适当的安全性和有效性验证
  const friendList = store.get(`fiendList`);
  
  // 提取并扁平化所有用户ID
  const userIds = friendList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    return group.data.map(friend => friend.userId);
  });

  if (userIds.length === 0) {
    console.log('no userIds'); // 处理空userIds数组
    return; // 提前退出，如果没有任何用户ID
  }

  try {
    // 使用Promise.all并行处理所有用户ID的创建聊天表任务
    await Promise.all(userIds.map(userId => createChatTable(userId)));
    console.log('userIds end .');
  } catch (error) {
    // 捕获并处理任何在创建聊天表过程中发生的错误
    console.error('userIds==>error:', error);
  }
}

async function createGroupTables(){
  const groupList = store.get(`groupList`)
  // 提取并扁平化所有群ID
  const groupIds = groupList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    return group.data.map(group => group.id);
  });

  if (groupIds.length === 0) {
    console.log('no groupIds。'); // 处理空groupIds数组
    return; // 提前退出，如果没有任何用户ID
  }

  try {
    // 使用Promise.all并行处理所有用户ID的创建聊天表任务
    await Promise.all(groupIds.map(groupId => createGroupChatTable(groupId)));
    console.log('groupIds end .');
  } catch (error) {
    // 捕获并处理任何在创建聊天表过程中发生的错误
    console.error('groupIds==>error:', error);
  }
}

export { createWebSocket, sendMsg, Offline }
