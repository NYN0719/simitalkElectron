<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useChatStore } from '@/store/pinia'
import { useRouter } from 'vue-router'
import { getState } from '@/store/index'
import { useAsyncData } from '@/api'
import { createMessage } from '@/common/plugins/globalMessage'
import '@/common/utils/ipcRender/ipcRender'

const chatStore = useChatStore()
const router = useRouter()
const { ipcRenderer } = window.electron

// 处理通知点击跳转到会话
const handleNavigateToSession = (event, data) => {
  
  const processNavigation = async () => {
    try {
      // 确保先跳转到聊天页面
      if (router.currentRoute.value.name !== 'home') {
        router.push({ name: 'home' })
      }
      
      chatStore.setNavInd(1)
      
      // 查找匹配的会话
      const targetSession = chatStore.sessionList.find(session => {
        return String(session.thirdID) === String(data.id)
      })
      
      
      if (targetSession) {
        // 使用 changeNowSession 方法，传递正确的参数格式
        if (chatStore.changeNowSession) {
          await chatStore.changeNowSession({
            thirdID: targetSession.thirdID,
            chartType: targetSession.thirdType, // 注意这里使用 chartType
            sessionPic: targetSession.sessionPic,
            sessionName: targetSession.sessionName
          })
        } else {
          chatStore.setNowSession(Object.assign({ ID: 9999 }, targetSession))
          await chatStore.getChaList({ thirdID: targetSession.thirdID, isFirst: true })
        }
      } else {
        
        // 立即执行跳转，不使用延迟
        if (data.type === 'group') {
          
          // 使用 changeNowSession 方法，传递正确的参数格式
          if (chatStore.changeNowSession) {
            await chatStore.changeNowSession({
              thirdID: data.id,
              chartType: 1, // 群聊
              sessionPic: '',
              sessionName: data.name
            })
          } else {
            const sessionItem = {
              thirdID: data.id,
              sessionName: data.name,
              chartType: 1,
              thirdType: 1,
              sessionPic: '',
              sessionContent: '',
              sessionTime: new Date().getTime(),
              unreadNum: 0,
              show: 0
            }
            
            if (ipcRenderer) {
              ipcRenderer.send('insertOrReplaceSessionToTable', sessionItem)
            }
            chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem))
            await chatStore.getChaList({ thirdID: data.id, isFirst: true })
          }
          
        } else if (data.type === 'private') {
          
          // 使用 changeNowSession 方法，传递正确的参数格式
          if (chatStore.changeNowSession) {
            await chatStore.changeNowSession({
              thirdID: data.id,
              chartType: 0, // 私聊
              sessionPic: '',
              sessionName: data.name
            })
          } else {
            console.log('使用备用方案完成私聊跳转')
            const sessionItem = {
              thirdID: data.id,
              sessionName: data.name,
              chartType: 0,
              thirdType: 0,
              sessionPic: '',
              sessionContent: '',
              sessionTime: new Date().getTime(),
              unreadNum: 0,
              show: 0
            }
            
            if (ipcRenderer) {
              ipcRenderer.send('insertOrReplaceSessionToTable', sessionItem)
            }
            chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem))
            await chatStore.getChaList({ thirdID: data.id, isFirst: true })
          }
        }
      }
    } catch (error) {
      console.error('跳转会话失败:', error)
    }
  }
  
  // 执行异步导航处理
  processNavigation()
}

// 添加好友时点击 去聊天 处理打开聊天会话
const handleOpenChatSession = (event, data) => {
  try {
    const { thirdID, sessionItem } = data;
    
    // 确保先跳转到聊天页面
    if (router.currentRoute.value.name !== 'home') {
      router.push({ name: 'home' });
    }
    
    chatStore.setNavInd(1);
    
    // 使用 changeNowSession 方法切换到指定会话
    if (chatStore.changeNowSession) {
      chatStore.changeNowSession({
        thirdID: thirdID,
        chartType: sessionItem.thirdType || 0,
        sessionPic: sessionItem.sessionPic,
        sessionName: sessionItem.sessionName
      });
    } else {
      // 备用方案
      chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
      chatStore.getChaList({ thirdID: thirdID, isFirst: true });
    }
  } catch (error) {
    console.error('处理open-chat-session失败:', error);
  }
};

// 处理激活主窗口
const handleFocusMainWindow = () => {
  
  // 激活窗口并置于前台
  if (window.electronAPI?.focusWindow) {
    window.electronAPI.focusWindow()
  }
}

// 处理从社区H5跳转到用户对话
const handleNavigateToUserChat = async (event, data) => {
  try {
    const { userId, userInfo } = data;
    
    if (!userId) {
      return;
    }
    
    // 确保先跳转到聊天页面
    if (router.currentRoute.value.name !== 'home') {
      router.push({ name: 'home' });
    }
    
    chatStore.setNavInd(1);
    
    // 查找是否已存在该用户的会话
    const existingSession = chatStore.sessionList.find(session => {
      return String(session.thirdID) === String(userId) && session.thirdType === 0;
    });
    
    if (existingSession) {
      // 如果会话已存在，直接切换到该会话
      if (chatStore.changeNowSession) {
        await chatStore.changeNowSession({
          thirdID: existingSession.thirdID,
          chartType: existingSession.thirdType,
          sessionPic: existingSession.sessionPic,
          sessionName: existingSession.sessionName
        });
      } else {
        chatStore.setNowSession(Object.assign({ ID: 9999 }, existingSession));
        await chatStore.getChaList({ thirdID: existingSession.thirdID, isFirst: true });
      }
    } else {
      // 如果会话不存在，通过userId查询本地数据库获取用户信息
      try {
        // 查询本地好友信息
        const friendInfo = await window.api?.getFriendByUserId(userId);
        
        let sessionName = `用户${userId}`;
        let sessionPic = '';
        
        if (friendInfo) {
          // 使用本地数据库中的好友信息
          sessionName = friendInfo.markName || friendInfo.nickName ;
          sessionPic = friendInfo.headUrl || '';
        } else {
          // 如果本地没有好友信息，提示用户
          createMessage('对方暂不是你好友', 'warning');
          return;
        }
        
        const sessionItem = {
          thirdID: userId,
          sessionName: sessionName,
          thirdType: 0, // 私聊
          sessionPic: sessionPic,
          sessionContent: '',
          sessionTime: new Date().getTime(),
          unreadNum: 0,
          show: 0
        };
        
        // 插入会话到数据库
        if (ipcRenderer) {
          ipcRenderer.send('insertOrReplaceSessionToTable', sessionItem);
        }
        
        // 切换到新会话
        if (chatStore.changeNowSession) {
          await chatStore.changeNowSession({
            thirdID: userId,
            chartType: 0,
            sessionPic: sessionItem.sessionPic,
            sessionName: sessionItem.sessionName
          });
        } else {
          chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
          await chatStore.getChaList({ thirdID: userId, isFirst: true });
        }
      } catch (error) {
        // 查询失败，提示用户
        createMessage('对方暂不是你好友', 'warning');
        return;
      }
    }
  } catch (error) {
    // 静默处理错误
  }
};
// 以下是社区H5加入群组功能
// 常量定义
const CONSTANTS = {
  RESULT_CODE: {
    SUCCESS: ['200', 200],
    INVITE_CONFIRM: ['360', 360]
  },
  CHAT_TYPE: {
    GROUP: 1,
    PRIVATE: 0
  },
  MESSAGE_TYPE: {
    ADD_GROUP: 12
  }
};

// 辅助函数：创建会话项
const createSessionItem = (groupId, groupInfo = null) => ({
  thirdID: groupId,
  sessionName: groupInfo?.groupName,
  thirdType: CONSTANTS.CHAT_TYPE.GROUP,
  sessionPic: groupInfo?.groupHeadUrl,
  sessionContent: '',
  sessionTime: new Date().getTime(),
  unreadNum: 0,
  show: 0
});

// 辅助函数：切换到会话
const switchToSession = async (session) => {
  chatStore.setNowSession(Object.assign({ ID: 9999 }, session));
  await chatStore.getChaList({ thirdID: session.thirdID, isFirst: true });
};

// 辅助函数：更新会话到数据库和列表
const updateSessionToStore = (sessionItem) => {
  // 保存到数据库
  if (ipcRenderer) {
    ipcRenderer.send('insertOrReplaceSessionToTable', sessionItem);
  }
  
  // 更新会话列表
  const existingIndex = chatStore.sessionList.findIndex(s => s.thirdID === sessionItem.thirdID);
  if (existingIndex >= 0) {
    chatStore.sessionList[existingIndex] = { ...chatStore.sessionList[existingIndex], ...sessionItem };
  } else {
    chatStore.sessionList.unshift(sessionItem);
  }
};

// 辅助函数：查找群聊会话
const findGroupSession = (groupId) => {
  return chatStore.sessionList.find(session => 
    String(session.thirdID) === String(groupId) && session.thirdType === 1
  );
};

// 辅助函数：检查结果码是否成功
const isSuccessResult = (resultCode) => {
  return CONSTANTS.RESULT_CODE.SUCCESS.includes(resultCode);
};

// 辅助函数：检查是否需要邀请确认
const isInviteConfirmResult = (resultCode) => {
  return CONSTANTS.RESULT_CODE.INVITE_CONFIRM.includes(resultCode);
};

// 辅助函数：安全获取群组信息
const safeGetGroupInfo = async (groupId, userId, apiName = "getGroupInfo") => {
  try {
    // 根据不同的API构建不同的参数
    let params;
    if (apiName === "getH5ToGroupInfo") {
      params = { groupId }; // H5接口只需要groupId
    } else {
      params = { groupId, userId }; // 其他接口需要groupId和userId
    }
    
    const result = await useAsyncData(apiName, params);
    if (isSuccessResult(result?.resultCode)) {
      return result.content?.groupInfo || result.content;
    }
  } catch (error) {
    console.error(`获取群组信息失败 (${apiName}):`, error);
  }
  return null;
};

// 辅助函数：构建socket消息数据
const buildJoinGroupMessage = (groupId, userId, groupOwner, userInfo) => {
  const timestamp = Date.now();
  return {
    objectType: 1,
    messageType: CONSTANTS.MESSAGE_TYPE.ADD_GROUP,
    groupId,
    sendUserId: userId,
    chartType: CONSTANTS.CHAT_TYPE.GROUP,
    msgTime: timestamp,
    messageBody: {
      clientMessageId: `join_${groupId}_${userId}_${timestamp}`,
      messageId: null,
      content: "您通过推荐加入群聊",
      messageType: CONSTANTS.MESSAGE_TYPE.ADD_GROUP,
      joinGroupMessage: {
        inviteUser: {
          userId: groupOwner?.userId || 0,
          userGroupNick: groupOwner?.userGroupNick || groupOwner?.userNick || "群主"
        },
        beInviteUser: [{
          userId,
          userGroupNick: userInfo?.userNick
        }]
      }
    }
  };
};

// 辅助函数：发送加入群聊的socket消息
const sendJoinGroupMessage = async (groupId, userId, groupInfo, userInfo, fullGroupInfoFromVerify = null) => {
  try {
    // 优先使用传入的完整群组信息
    let fullGroupInfo = fullGroupInfoFromVerify || groupInfo;
    
    // 如果没有userList，重新获取
    if (!fullGroupInfo?.userList) {
      fullGroupInfo = await safeGetGroupInfo(groupId, userId);
    }
    
    // 构建并发送消息
    const groupOwner = fullGroupInfo?.userList?.[0];
    const messageData = buildJoinGroupMessage(groupId, userId, groupOwner, userInfo);
    
    if (ipcRenderer) {
      ipcRenderer.send('send-join-group-message', messageData);
    }
  } catch (error) {
    console.error('发送加入群聊消息失败:', error);
  }
};

// 辅助函数：验证现有会话是否有效
const verifyExistingSession = async (existingSession, groupId, userId) => {
  try {
    const verifyResult = await useAsyncData("getGroupInfo", { groupId, userId });
    
    if (isSuccessResult(verifyResult?.resultCode)) {
      return { isValid: true, groupInfo: null };
    } else {
      // 删除无效会话并返回获取到的群组信息
      const sessionIndex = chatStore.sessionList.findIndex(s => s.thirdID === existingSession.thirdID);
      if (sessionIndex >= 0) {
        chatStore.sessionList.splice(sessionIndex, 1);
      }
      return { 
        isValid: false, 
        groupInfo: verifyResult?.content?.groupInfo || verifyResult?.content 
      };
    }
  } catch (error) {
    console.log('验证群组状态失败:', error);
    return { isValid: false, groupInfo: null };
  }
};

// 辅助函数：处理加入群聊成功后的逻辑
const handleJoinSuccess = async (groupId, userId, userInfo, groupInfo) => {
  // 获取完整群组信息
  const fullGroupInfo = await safeGetGroupInfo(groupId, userId);
  const finalGroupInfo = fullGroupInfo || groupInfo;
  
  // 发送socket消息
  await sendJoinGroupMessage(groupId, userId, finalGroupInfo, userInfo, fullGroupInfo);
  
  // 检查是否自动添加了会话
  const newSession = findGroupSession(groupId);
  if (newSession) {
    await switchToSession(newSession);
    return;
  }
  
  // 创建新会话
  const sessionItem = createSessionItem(groupId, finalGroupInfo);
  updateSessionToStore(sessionItem);
  await switchToSession(sessionItem);
  
  // 防止名称被覆盖
  if (chatStore.nowSession.sessionName !== sessionItem.sessionName) {
    chatStore.nowSession.sessionName = sessionItem.sessionName;
    chatStore.nowSession.sessionPic = sessionItem.sessionPic;
    updateSessionToStore(sessionItem);
  }
};

// 辅助函数：处理加入群聊失败的情况
const handleJoinFailure = async (joinResult, groupId) => {
  if (isInviteConfirmResult(joinResult?.resultCode)) {
    createMessage(joinResult?.resultDesc || '群主开启了邀请确认模式');
  } else {
    console.error('加入群聊失败:', joinResult?.resultMsg || '未知错误');
    // 创建临时会话
    const sessionItem = createSessionItem(groupId);
    updateSessionToStore(sessionItem);
    await switchToSession(sessionItem);
  }
};

// 处理从社区H5跳转到群聊的请求
const handleSwitchToGroupChat = async (event, data) => {
  const { groupId } = data;
  
  if (!groupId) {
    console.error('群ID不能为空');
    return;
  }
  
  try {
    // 确保在聊天页面
    if (router.currentRoute.value.name !== 'home') {
      await router.push({ name: 'home' });
    }
    chatStore.setNavInd(1);
    
    // 获取用户信息
    const global = await getState();
    if (!global?.userInfo?.id) {
      console.error('无法获取当前用户信息');
      return;
    }
    
    // 检查现有会话
    const existingSession = findGroupSession(groupId);
    let cachedGroupInfo = null;
    
    if (existingSession) {
      const { isValid, groupInfo } = await verifyExistingSession(existingSession, groupId, global.userInfo.id);
      if (isValid) {
        await switchToSession(existingSession);
        return;
      }
      cachedGroupInfo = groupInfo;
    }
    
    // 预获取群聊信息
    const groupInfo = await safeGetGroupInfo(groupId, null, "getH5ToGroupInfo");
    
    // 尝试加入群聊
    try {
      const joinResult = await useAsyncData("joinToTheGroup", {
        beInvitedUserId: global.userInfo.id,
        groupId
      });
      
      if (isSuccessResult(joinResult?.resultCode)) {
        await handleJoinSuccess(groupId, global.userInfo.id, global.userInfo, groupInfo || cachedGroupInfo);
      } else {
        await handleJoinFailure(joinResult, groupId);
      }
    } catch (error) {
      console.error('加入群聊接口调用失败:', error);
      const sessionItem = createSessionItem(groupId);
      updateSessionToStore(sessionItem);
      await switchToSession(sessionItem);
    }
  } catch (error) {
    console.error('跳转群聊失败:', error);
  }
};
//以上是社区加入群组代码
// 获取 pinia 数据（通过路径访问）
const getPiniaDataByPath = (dataPath) => {
  const paths = dataPath.split('.');
  let value = chatStore;
  for (const path of paths) {
    if (value && typeof value === 'object' && path in value) {
      value = value[path];
    } else {
      return undefined;
    }
  }
  // 如果是 ref，返回其 value
  if (value && typeof value === 'object' && 'value' in value) {
    return value.value;
  }
  return value;
};

// 调用 pinia 方法
const callPiniaMethodByPath = (methodPath, ...args) => {
  const paths = methodPath.split('.');
  let method = chatStore;
  for (const path of paths) {
    if (method && typeof method === 'object' && path in method) {
      method = method[path];
    } else {
      throw new Error(`方法 ${methodPath} 不存在`);
    }
  }
  if (typeof method !== 'function') {
    throw new Error(`${methodPath} 不是一个方法`);
  }
  return method.apply(chatStore, args);
};

// 响应预览窗口的 pinia 数据请求
const handleRequestPiniaData = (event, data) => {
  const { dataPath, requestId, senderId } = data;
  try {
    const result = getPiniaDataByPath(dataPath);
    // 通过主进程转发给预览窗口
    ipcRenderer.send("response-pinia-data", {
      result:JSON.parse(JSON.stringify(result)),
      requestId,
      senderId,
    });
  } catch (error) {
    ipcRenderer.send("response-pinia-data", {
      result: undefined,
      error: error.message,
      requestId,
      senderId,
    });
  }
};

// 响应预览窗口的 pinia 方法调用请求
const handleRequestPiniaMethod = (event, data) => {
  const { methodPath, args, requestId, senderId } = data;
  try {
    const result = callPiniaMethodByPath(methodPath, ...args);
    // 通过主进程转发给预览窗口
    ipcRenderer.send("response-pinia-method", {
      result,
      requestId,
      senderId,
    });
  } catch (error) {
    ipcRenderer.send("response-pinia-method", {
      result: undefined,
      error: error.message,
      requestId,
      senderId,
    });
  }
};

onMounted(() => {
  // 监听通知点击跳转事件
  if (ipcRenderer) {
    ipcRenderer.on('open-chat-session', handleOpenChatSession)
    ipcRenderer.on('navigate-to-session', handleNavigateToSession)
    ipcRenderer.on('focus-main-window', handleFocusMainWindow)
    ipcRenderer.on('switch-to-group-chat', handleSwitchToGroupChat)
    ipcRenderer.on('navigate-to-user-chat', handleNavigateToUserChat)
    // 监听预览窗口的 pinia 数据请求
    ipcRenderer.on('request-pinia-data', handleRequestPiniaData)
    // 监听预览窗口的 pinia 方法调用请求
    ipcRenderer.on('request-pinia-method', handleRequestPiniaMethod)
  }
})

onUnmounted(() => {
  // 清理事件监听
  if (ipcRenderer) {
    ipcRenderer.removeListener('open-chat-session', handleOpenChatSession)
    ipcRenderer.removeListener('navigate-to-session', handleNavigateToSession)
    ipcRenderer.removeListener('focus-main-window', handleFocusMainWindow)
    ipcRenderer.removeListener('switch-to-group-chat', handleSwitchToGroupChat)
    ipcRenderer.removeListener('navigate-to-user-chat', handleNavigateToUserChat)
    ipcRenderer.removeListener('request-pinia-data', handleRequestPiniaData)
    ipcRenderer.removeListener('request-pinia-method', handleRequestPiniaMethod)
  }
})
</script>

<template>
	<router-view v-slot="{ Component }">
		<transition name="fade" mode="out-in">
			<component :is="Component" />
		</transition>
	</router-view>
</template>
<style>
/* 定义过渡样式 */
.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
	opacity: 0.5;
}
.el-message-box{
	app-region: no-drag;
}
</style>
