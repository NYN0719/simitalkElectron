import getHeader from '@/common/utils/getHeader'
import { setState, getState, getUserInfo } from '@/store'
import { useChatStore } from '@/store/pinia'
import { useAsyncData } from '@/api'
import router from '@/router'
import { getSessionList } from '@/common/utils/ipcRendererEvents'
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
function init(id) {
  //1.连接数据库
  ipcRenderer.send('initDB', id)
  //2.连接socket
  connectSocket()
  //3.获取好友列表和群列表
  getFriendListAndGroupList()
  //4.获取好友请求
  friendRequest()
  //5. 获取sessionList
    getSessionList()
}


const connectSocket = async () => {
  const headers = await getHeader({}, 'socket')
  console.log('headers',headers)
  console.log('connectSocket',)
  ipcRenderer.send('createWebSocket', { headers })
}

const getFriendListAndGroupList = async () => {
  const global = await getState()
  const reData = {
    userId: global.userInfo.id,
  }
  const userFiendListObj = await useAsyncData('userFiendList', reData)
  const groupGroupListObj = await useAsyncData('groupGroupList', reData)
  ipcRenderer.send('createFriendTables', userFiendListObj?.content.data)
  ipcRenderer.send('createGroupTables', groupGroupListObj?.content.data)
  setState(groupGroupListObj?.content.data, 'groupList')
  setState(userFiendListObj?.content.data, 'fiendList')
  // for (let i = 0; i < groupGroupListObj?.content.data.length; i++) {
  //   for (let j = 0; j < groupGroupListObj?.content.data[i].data.length; j++) {
  //     const groupID = groupGroupListObj?.content.data[i].data[j].id
  //     getGroupUser(global.userInfo.id, groupID)
  //   }
  // }
  router.push({ name: 'home', replace: true })
}

// async function getGroupUser(userID, groupID) {
//   const reData = {
//     userId: userID,
//     groupId: groupID,
//     orderName: 4
//   }
//   const groupGetGroupUserByOrderObj = await useAsyncData('groupGetGroupUserByOrder', reData)
//   for (let i = 0; i < groupGetGroupUserByOrderObj.content.data.length; i++) {
//     const sendData = {
//       groupId: groupID,
//       userId: groupGetGroupUserByOrderObj.content.data[i].userId,
//       userHeadUrl: groupGetGroupUserByOrderObj.content.data[i].userHeadUrl,
//       userMarkName: groupGetGroupUserByOrderObj.content.data[i].userMarkName,
//       userNick: groupGetGroupUserByOrderObj.content.data[i].userNick,
//       userGroupNick: groupGetGroupUserByOrderObj.content.data[i].userGroupNick,
//       userGroupHead: groupGetGroupUserByOrderObj.content.data[i].userGroupHead,
//       isFriend: groupGetGroupUserByOrderObj.content.data[i].isFriend
//     }
//     ipcRenderer.send('setGroupUser', sendData)
//   }
// }

async function friendRequest() {
  const chatStore = useChatStore();
  const userInfo = await getUserInfo()
  const reData = {
    userId: userInfo.id,
  }
  const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
  if (userFriendReqListObj.resultCode == '200') {
    const reqStateOneElements = userFriendReqListObj.content.data.filter(element => element.reqState === 0);
    chatStore.setFriendRequestNum(reqStateOneElements.length)
  }
}
export default init

export {
  getFriendListAndGroupList
}
