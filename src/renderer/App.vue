<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useChatStore } from '@/store/pinia'
import { useRouter } from 'vue-router'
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
    console.log('收到open-chat-session消息:', data);
    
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
    console.log(999,result)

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
