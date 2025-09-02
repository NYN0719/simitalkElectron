<template>
  <div class="tray-hover-container">
    <div class="header">
      <div class="app-icon">
        <img src="../assets/icon.png" alt="SimiTalk" />
      </div>
      <div class="app-info">
        <h3>SimiTalk</h3>
        <p>{{ statusText }}</p>
      </div>
    </div>
    
    <div class="session-list-wrapper" v-if="newMessageSessions.length > 0">
      <div class="section-title">最近消息</div>
      <ul class="session-list">
        <SessionListItem
          v-for="item in displaySessions"
          :key="item.thirdType+'_'+item.thirdID"
          :item="item"
          :nowSession="nowSession"
          :sessionCallIds="sessionCallIds"
          :showSessionMenu="() => {}"
          :selectSession="selectSession"
          :allUtilsTransData="allUtilsTransData"
          type="trayHover"
        />
      </ul>
      <div class="more-action" v-if="newMessageSessions.length > 3" @click="showMainWindow">
        查看更多 ({{ newMessageSessions.length - 3 }}+)
      </div>
    </div>
    
    <div class="quick-actions" v-else>
      <div class="action-item" @click="showMainWindow">
        <span class="action-icon">📱</span>
        <span>打开主界面</span>
      </div>
      <div class="no-messages">暂无新消息</div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useChatStore } from '@/store/pinia'
import SessionListItem from '@/components/sessionListItem.vue'
import { formatTimestamp } from "@/common/utils"
import { getAllUtilsTransData } from "@/common/utils/translate"

const { ipcRenderer } = window.electron

// 响应式数据
const chatStore = useChatStore()
const unreadCount = ref(0)
const isOnline = ref(false)
const allUtilsTransData = ref(getAllUtilsTransData())

// 计算属性
const statusText = computed(() => {
  if (unreadCount.value > 0) {
    return `${unreadCount.value} 条未读消息`
  }
  return isOnline.value ? '在线' : '离线'
})

const newMessageSessions = computed(() => {
  return chatStore.getNewMessageSessions
})

const displaySessions = computed(() => {
  // 只显示最多3个会话
  return newMessageSessions.value.slice(0, 3)
})

const nowSession = computed(() => {
  return chatStore.nowSession
})

const sessionCallIds = computed(() => {
  return chatStore.sessionCallIds
})

// 方法
const showMainWindow = () => {
  ipcRenderer.send('show-main-window')
}

const selectSession = (item) => {
  // 发送选择会话的消息到主进程，然后让主进程通知主窗口切换会话
  ipcRenderer.send('select-session-from-tray', {
    thirdID: item.thirdID,
    thirdType: item.thirdType,
    sessionName: item.sessionName,
    sessionPic: item.sessionPic
  })
  // 显示主窗口
  showMainWindow()
}

// 生命周期钩子
onMounted(() => {
  // 监听未读消息数量变化
  ipcRenderer.on('unread-count-updated', (event, count) => {
    unreadCount.value = count
  })
  
  // 监听在线状态变化
  ipcRenderer.on('online-status-changed', (event, status) => {
    isOnline.value = status
  })
  
  // 监听添加新消息sessionID
  ipcRenderer.on('add-new-message-session', (event, sessionId) => {
    chatStore.addNewMessageSessionId(sessionId)
  })
  
  // 监听移除新消息sessionID
  ipcRenderer.on('remove-new-message-session', (event, sessionId) => {
    chatStore.removeNewMessageSessionId(sessionId)
  })
  
  // 监听清空所有新消息sessionID
  ipcRenderer.on('clear-new-message-sessions', () => {
    chatStore.clearNewMessageSessionIds()
  })
  
  // 请求初始状态
  ipcRenderer.send('get-app-status')
})

onBeforeUnmount(() => {
  ipcRenderer.removeAllListeners('unread-count-updated')
  ipcRenderer.removeAllListeners('online-status-changed')
  ipcRenderer.removeAllListeners('add-new-message-session')
  ipcRenderer.removeAllListeners('remove-new-message-session')
  ipcRenderer.removeAllListeners('clear-new-message-sessions')
})
</script>

<style scoped>
.tray-hover-container {
  width: 200px;
  max-height: 400px;
  background: #f7f7f7;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow: hidden;
}

.header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #ffffff;
  border-bottom: 1px solid #e0e0e0;
}

.app-icon img {
  width: 24px;
  height: 24px;
  border-radius: 4px;
}

.app-info h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: #333;
}

.app-info p {
  margin: 2px 0 0 0;
  font-size: 10px;
  color: #666;
}

.section-title {
  padding: 8px 12px 4px 12px;
  font-size: 10px;
  color: #666;
  font-weight: 500;
  background: #f7f7f7;
}

.session-list-wrapper {
  flex: 1;
  overflow-y: auto;
  background: #f7f7f7;
}

.session-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* 继承sessionList的样式，但缩小尺寸 */
:deep(.session-list li) {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  height: 60px !important;
  min-height: 60px !important;
  box-sizing: border-box;
  padding: 8px 12px !important;
  background: #ffffff;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.session-list li:hover) {
  background-color: #eeeeee !important;
}

:deep(.session-list li.act) {
  background-color: #dedede !important;
}

:deep(.session-list .img-head) {
  width: 28px !important;
  height: 28px !important;
  margin-right: 8px !important;
}

:deep(.session-list .img-head img) {
  width: 100% !important;
  height: 100% !important;
  border-radius: 8px !important;
}

:deep(.session-list .session-list-info-unread) {
  width: 12px !important;
  height: 12px !important;
  font-size: 8px !important;
  line-height: 12px !important;
}

:deep(.session-list .session-list-box) {
  width: calc(100% - 36px) !important;
  height: 28px !important;
}

:deep(.session-list .session-list-info-name) {
  font-size: 11px !important;
  line-height: 14px !important;
  width: calc(100% - 50px) !important;
}

:deep(.session-list .session-list-info-time) {
  font-size: 9px !important;
  width: 50px !important;
}

:deep(.session-list .session-list-msg) {
  font-size: 9px !important;
  line-height: 12px !important;
  margin-top: 2px !important;
}

.more-action {
  padding: 8px 12px;
  text-align: center;
  font-size: 10px;
  color: #666;
  cursor: pointer;
  background: #ffffff;
  border-top: 1px solid #e0e0e0;
  transition: background-color 0.2s;
}

.more-action:hover {
  background-color: #f5f5f5;
}

.quick-actions {
  padding: 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 11px;
  transition: background-color 0.2s;
}

.action-item:hover {
  background-color: #f5f5f5;
}

.action-icon {
  font-size: 12px;
}

.no-messages {
  text-align: center;
  font-size: 10px;
  color: #999;
  padding: 8px 0;
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .tray-hover-container {
    background: #2d2d2d;
    color: #ffffff;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  }
  
  .header {
    background: #3d3d3d;
    border-bottom-color: #555;
  }
  
  .app-info h3 {
    color: #ffffff;
  }
  
  .app-info p {
    color: #cccccc;
  }
  
  .section-title {
    background: #2d2d2d;
    color: #cccccc;
  }
  
  .session-list-wrapper {
    background: #2d2d2d;
  }
  
  :deep(.session-list li) {
    background: #3d3d3d !important;
    border-bottom-color: #555 !important;
  }
  
  :deep(.session-list li:hover) {
    background-color: #4d4d4d !important;
  }
  
  .more-action {
    background: #3d3d3d;
    border-top-color: #555;
    color: #cccccc;
  }
  
  .more-action:hover {
    background-color: #4d4d4d;
  }
  
  .quick-actions {
    background: #3d3d3d;
  }
  
  .action-item:hover {
    background-color: #4d4d4d;
  }
  
  .no-messages {
    color: #999;
  }
}
</style>
