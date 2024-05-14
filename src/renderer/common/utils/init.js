import getHeader from '@/common/utils/getHeader'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron
// 在获取用户信息之后做的初始化操作
function init() {
	//1.连接数据库
	ipcRenderer.send('initDB', {})
	//2.连接socket
  connectSocket()
	//3.获取好友列表和群列表
  setTimeout(() => {
	getFriendListAndGroupList()

  }, 3000);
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
  let groupUsersInfoArr = []
  for(let i = 0; i < groupGroupListObj.content.data.length; i++){
    for(let j = 0; j < groupGroupListObj.content.data[i].data.length; j++){
      const groupID = groupGroupListObj.content.data[i].data[j].id
      const reData = {
        userId: global.userInfo.id,
        groupId:groupID,
        orderName:4
      }
      const groupGetGroupUserByOrderObj = await useAsyncData('groupGetGroupUserByOrder',reData)
      groupUsersInfoArr = mergeUniqueArrays(groupUsersInfoArr, groupGetGroupUserByOrderObj.content.data)
    }
  }
	setState(groupUsersInfoArr, 'groupUsersInfo')
}

function mergeUniqueArrays(array1, array2) {
  // 使用对象来存储唯一的id
  const uniqueIds = {};
  
  // 将第一个数组中的元素添加到结果数组和唯一id对象中
  const mergedArray = array1.reduce((result, current) => {
      uniqueIds[current.userId] = true; // 记录唯一id
      result.push(current); // 添加到结果数组
      return result;
  }, []);
  
  // 将第二个数组中的元素添加到结果数组和唯一id对象中（如果id不重复）
  array2.forEach((element) => {
      if (!uniqueIds[element.userId]) {
          mergedArray.push(element);
          uniqueIds[element.id] = true; // 记录唯一id
      }
  });
  
  return mergedArray;
}
export default init
