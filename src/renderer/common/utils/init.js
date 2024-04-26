import getHeader from '@/common/utils/getHeader'
import { getState } from '@/store'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
function init() {
	//1.连接数据库
	ipcRenderer.send('initDB', {})
	//2.连接socket
	connectSocket()
	//3.获取好友列表
	getFriendList()
}

const connectSocket = async () => {
	const headers = await getHeader({}, 'socket')
	ipcRenderer.send('createWebSocket', { headers })
}

const getFriendList = async () => {
	ipcRenderer.send('createFriendTable', {})
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userRiendListObj = await useAsyncData('userRiendList', reData)
	console.log(userRiendListObj.content.data)
	userRiendListObj.content.data.forEach(element => {
		console.log(element.data)
		element.data.forEach(item => {
			ipcRenderer.send('icpInsertFriendToTable', item)
		})
	})

	// ipcRenderer.send('icpInsertFriendToTable', userRiendListObj.content.data)
}

export default init
