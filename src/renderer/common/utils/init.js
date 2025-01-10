import getHeader from '@/common/utils/getHeader'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
import router from '@/router'
import { getSessionList } from '@/common/utils/ipcRendererEvents'
import { getFriendReq } from '@/api/addressBook'
import { getAllHistoryChat } from "@/common/utils/ipcRender/ipcRenderChat"
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
async function init(id) {
  //1.连接数据库
  ipcRenderer.send('initDB', id)
  //2.连接socket
  connectSocket()
  //使用promise.all
  console.log('start getAllHistoryChat')
  await getAllHistoryChat()
  console.log('getAllHistoryChat success')
  //3.获取好友列表和群列表 
  console.log('start getFriendListAndGroupList')
  await getFriendListAndGroupList()
  console.log('getFriendListAndGroupList success')
  //4.获取好友请求
  getFriendReq()
  //5. 获取sessionList
  getSessionList()
  console.group('router go home')
  router.push({ name: 'home', replace: true })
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
  console.log('start userFiendList')
  const userFiendListObj = await useAsyncData('userFiendList', reData)
  console.log('userFiendList success')
  console.log('get groupGroupList')
  const groupGroupListObj = await useAsyncData('groupGroupList', reData)
  console.log('groupGroupList success')
  ipcRenderer.send('createFriendTables', userFiendListObj?.content.data)
  ipcRenderer.send('createGroupTables', groupGroupListObj?.content.data)
  setState(groupGroupListObj?.content.data, 'groupList')
  setState(userFiendListObj?.content.data, 'fiendList')
}
export default init

export {
  getFriendListAndGroupList
}
