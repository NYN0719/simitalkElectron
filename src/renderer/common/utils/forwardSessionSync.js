// H5转发窗口会话列表同步
import { useChatStore } from "@/store/pinia";

const { ipcRenderer } = window.electron;

// 监听主进程请求会话列表和好友群组列表
ipcRenderer.on('request-session-list-for-forward', async () => {
  try {
    const chatStore = useChatStore();
    const sessionList = chatStore.sessionList;
    
    // 获取好友和群组列表
    let groupListObj = await window.api.getGroupListOriginal()||[];
    const friendListObj = await window.api.getFriendListOriginal()||[];
    
    // 过滤掉群中被禁言的群
    groupListObj.forEach(e=>{
      e.data = e.data.filter(item=>item.userWordsState!==1)
    });
    
    const friendList = [...friendListObj, ...groupListObj];
    
    // 序列化会话列表
    const serializableSessionList = sessionList.map(session => ({
      thirdID: session.thirdID,
      thirdType: session.thirdType,
      sessionName: session.sessionName,
      sessionPic: session.sessionPic,
      sessionContent: session.sessionContent,
      sessionTime: session.sessionTime,
      unreadNum: session.unreadNum,
      isTop: session.isTop,
      disturbSetting: session.disturbSetting,
      iconUrl: session.iconUrl
    }));
    
    // 序列化好友群组列表
    const serializableFriendList = friendList.map(group => ({
      title: group.title,
      data: group.data.map(item => ({
        userId: item.userId,
        id: item.id,
        markName: item.markName,
        groupName: item.groupName,
        userNick: item.userNick,
        userHeadUrl: item.userHeadUrl,
        groupHeadUrl: item.groupHeadUrl,
        userWordsState: item.userWordsState
      }))
    }));
    
    // 发送完整数据到主进程
    ipcRenderer.send('session-list-response-for-forward', {
      sessionList: serializableSessionList,
      friendList: serializableFriendList
    });
  } catch (error) {
    console.error('获取数据失败:', error);
    ipcRenderer.send('session-list-response-for-forward', {
      sessionList: [],
      friendList: []
    });
  }
});
