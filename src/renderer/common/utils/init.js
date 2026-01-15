import getHeader from '@/common/utils/getHeader'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
import router from '@/router'
import { getSessionList } from '@/common/utils/ipcRendererEvents'
import { getFriendReq } from '@/api/addressBook'
import { getInitHistoryChat } from "@/common/utils/ipcRender/ipcRenderChat"
import { debounce } from "@/common/utils";

const { ipcRenderer } = window.electron

// 监听主进程的刷新好友群组列表请求
ipcRenderer.on('refresh-friend-group-list', () => {
  console.log('收到主进程刷新好友群组列表请求');
  getFriendListAndGroupList().catch(error => {
    console.error('刷新好友群组列表失败:', error);
  });
});

// 创建防抖函数（在监听器外部，保证使用同一个防抖实例）
const debouncedGetGroupList = debounce(() => {
  getGroupList().catch(error => {
    console.error('刷新群组列表失败:', error);
  });
}, 300);

// 监听主进程的刷新群组列表请求
ipcRenderer.on('refresh-group-list', () => {
  debouncedGetGroupList();
});

// 在获取用户信息之后做的初始化操作
async function init(id,updateDataDialogVisible) {
  try {
    ipcRenderer.send("initUserStore",id);
    // 1.先初始化数据库
    await new Promise(async(resolve, reject) => {
      ipcRenderer.send('initDB', id)
      console.log('initDB')
      ipcRenderer.once('checkMigrationNeeded',(event,result)=>{
        console.log('migrationResult',result)
        if(result){
          updateDataDialogVisible(true)
        }
      })
      
      if(import.meta.env.VITE_APP_TYPE !== "global"){
        ipcRenderer.send('initSensitiveWords')
      }
    
      // 监听数据库初始化完成事件
      ipcRenderer.once('initDB-complete', (event, result) => {
         updateDataDialogVisible(false)
        if (result.success) {
          //上报用户配置
          ipcRenderer.send("reportSessionSetting");
          resolve();
        } else {
          reject(new Error(result.error || '数据库初始化失败'));
        }
      })
    })

    // 2.数据库初始化完成后，再连接socket
    await connectSocket()
    _stat.init();
   
    // 跳转到主页 
    console.log('提前进入主页')
    router.push({ name: 'home', replace: true })
    // 3.并行获取历史聊天记录和好友/群组列表
    Promise.all([
      getInitHistoryChat(),
      getFriendListAndGroupList(),
      getBlacklistList(),
    ])

    // 4.并行处理好友请求和会话列表
    Promise.all([
      getFriendReq(),
      getSessionList()
    ])
    // 5.跳转到主页
    console.log('初始化完成')
  } catch (error) {
    console.error('初始化过程出错:', error)
    throw error
  }
}

const connectSocket = async () => {
  const headers = await getHeader({}, 'socket')
  ipcRenderer.send('createWebSocket', { headers })
}

const getFriendListAndGroupList = async () => {
  try {
    const global = await getState()
    if (!global) {
      return
    }
    const reData = {
      userId: global.userInfo.id,
    }
    console.log('getFriendListAndGroupList:获取好友列表和群组列表start')
    // 并行获取好友列表和群组列表
    const [userFiendListObj, groupGroupListObj] = await Promise.all([
      useAsyncData('userFiendList', reData),
      useAsyncData('groupGroupList', reData)
    ])
    console.log('getFriendListAndGroupList:获取好友列表和群组列表end')

    // 并行处理数据存储
    await Promise.all([
      ipcRenderer.invoke('syncCreateFriendTables', userFiendListObj?.content?.data || []),
      ipcRenderer.invoke('syncCreateGroupTables', groupGroupListObj?.content?.data || []),
    ])

    return { userFiendListObj, groupGroupListObj }
  } catch (error) {
    console.error('获取好友和群组列表失败:', error)
    throw error
  }
}
const getGroupList = async () => {
  try {
    const global = await getState()
    if (!global) {
      return
    }
    const reData = {
      userId: global.userInfo.id,
    }
    console.log('getGroupList:获取群组列表start')
    // 并行获取好友列表和群组列表
    const [groupGroupListObj] = await Promise.all([
      useAsyncData('groupGroupList', reData)
    ])
    console.log('getGroupList:获取群组列表end')
    await ipcRenderer.invoke('syncCreateGroupTables', groupGroupListObj?.content?.data || [])
    return { groupGroupListObj }
  } catch (error) {
    console.error('获取群组列表失败:', error)
    throw error
  }
}
const getFriendList = async () => {
  try {
    const global = await getState()
    if (!global) {
      return
    }
    const reData = {
      userId: global.userInfo.id,
    }
    console.log('getFriendList:获取好友列表start')
    const userFiendListObj = await useAsyncData('userFiendList', reData)
    console.log('getFriendList:获取好友列表end')
    ipcRenderer.invoke('syncCreateFriendTables', userFiendListObj?.content?.data || [])
    return userFiendListObj?.content?.data || []
  }catch(error){
    console.error('获取好友列表失败:', error)
    throw error
  }
}
const getBlacklistList = async () => {
  try {
    const global = await getState()
    if (!global) {
      return
    }
    const reData = {
      userId: global.userInfo.id,
    }
    console.log('getBlacklistList:获取黑名单列表start')
    const data = await useAsyncData('blackList', reData)
    console.log('getBlacklistList:获取黑名单列表end')
    await ipcRenderer.invoke('syncCreateBlacklistTables', data?.content?.data || [])
    return data?.content?.data || []
  }catch(error){
    console.error('获取黑名单列表失败:', error)
  }
}


export default init

export {
  getFriendListAndGroupList,
  getGroupList,
  getFriendList,
  getBlacklistList
}
