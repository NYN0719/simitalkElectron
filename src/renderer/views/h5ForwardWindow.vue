<template>
  <div class="h5-forward-window">
    <div class="toolbar">
      <div class="toolbar-center">
        <!-- <span class="title">{{ getI18nPath("forwardTo") }}</span> -->
      </div>
      <div class="toolbar-right">
        <div class="close-btn" @click="handleClose">
          <el-icon><Close /></el-icon>
        </div>
      </div>
    </div>
    <div class="forward-content">
      <forwardSession
        :forwardSessionShow="true"
        :forwardMsgList="forwardMsgList"
        :forwardType="forwardType"
        :preloadedFriendList="preloadedFriendList"
        @update:forwardSessionShow="handleForwardSessionClose"
        @submitForwardComplete="handleForwardComplete"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import forwardSession from "@/components/forwardSession.vue";
import { Close } from "@element-plus/icons-vue";
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

// 从 URL 查询参数获取转发数据
const forwardMsgList = ref([]);
const forwardType = ref('single');
const preloadedFriendList = ref([]);

// 监听主进程发送的转发数据
const { ipcRenderer } = window.electron;

const handleForwardData = (event, data) => {
  if (data.msgList && Array.isArray(data.msgList)) {
    forwardMsgList.value = data.msgList;
  }
  
  if (data.type) {
    forwardType.value = data.type;
  }
};

// 初始化聊天存储，确保会话列表与主窗口一致
const chatStore = useChatStore();

// 监听完整数据更新
const handleForwardDataUpdate = (event, data) => {
  // 设置会话列表
  if (data.sessionList) {
    chatStore.sessionList = data.sessionList;
  }
  
  // 设置好友群组列表
  if (data.friendList) {
    preloadedFriendList.value = data.friendList;
  }
};

onMounted(() => {
  // 监听转发数据 - 必须在最前面
  ipcRenderer.on('forward-data', handleForwardData);
  
  // 监听完整数据更新
  ipcRenderer.on('forward-data-update', handleForwardDataUpdate);
  
  // 请求获取完整数据
  ipcRenderer.send('get-session-list-for-forward');
});

onUnmounted(() => {
  // 组件卸载时移除监听器
  ipcRenderer.removeListener('forward-data', handleForwardData);
  ipcRenderer.removeListener('forward-data-update', handleForwardDataUpdate);
});

const handleClose = () => {
  // 关闭窗口的逻辑
  window.electron.ipcRenderer.send('close-h5-forward-window');
};

const handleForwardSessionClose = () => {
  // forwardSession 组件请求关闭时，关闭整个窗口
  handleClose();
};

const handleForwardComplete = () => {
  // 转发完成后关闭窗口
  handleClose();
};
</script>

<style scoped>
.h5-forward-window {
  height: 100vh;
  background-color: #f5f5f5;
  display: flex;
  flex-direction: column;
}

.toolbar {
  height: 40px;
  width: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 15px;
  -webkit-app-region: drag;
  background: #fff;
  border-bottom: 1px solid #e5e5e5;

  .toolbar-center {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;

    .title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }
  }

  .toolbar-right {
    margin-left: auto;
    -webkit-app-region: no-drag;

    .close-btn {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      cursor: pointer;
      color: #666;
      transition: all 0.2s ease;

      &:hover {
        background-color: #f0f0f0;
        color: #333;
      }
    }
  }
}

.forward-content {
  flex: 1;
  overflow: hidden;
}

/* 覆盖 forwardSession 组件的弹窗样式，使其适应窗口模式 */
:deep(.el-dialog) {
  margin: 0 !important;
  height: 100% !important;
  max-height: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  
  .el-dialog__header {
    display: none !important;
  }
  
  .el-dialog__body {
    padding: 0 !important;
    height: 100% !important;
  }
}

:deep(.friendBox.forward) {
  height: 100% !important;
  
  .content {
    height: 100% !important;
  }
}
</style>
