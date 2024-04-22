import getHeader from '@/common/utils/getHeader'
import { getState } from '@/store'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
function init() {
	//1.连接socket
	// connectSocket()
	//2.获取好友列表
	// getFriendList()
}

const connectSocket = async () => {
	const headers = await getHeader({}, 'socket')
	ipcRenderer.send('createWebSocket', { headers })
}

const getFriendList = async () => {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
	console.log(userFriendReqListObj.content.data)
}

export default init
