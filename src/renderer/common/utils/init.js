import getHeader from '@/common/utils/getHeader'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
function init() {
	//1.连接数据库
	ipcRenderer.send('initDB', {})
	//2.连接socket
  setTimeout(() => {
    connectSocket()
  }, 3000)
	
	//3.获取好友列表和群列表
	getFriendListAndGroupList()
}

const connectSocket = async () => {
	const headers = await getHeader({}, 'socket')
	ipcRenderer.send('createWebSocket', { headers })
}

const getFriendListAndGroupList = async () => {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userFiendListObj = await useAsyncData('userFiendList', reData)
  const groupGroupListObj = await useAsyncData('groupGroupList',reData)
	setState(groupGroupListObj.content.data, 'groupList')
	setState(userFiendListObj.content.data, 'fiendList')
}

export default init
