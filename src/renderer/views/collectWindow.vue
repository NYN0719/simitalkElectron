<template>
  <div class="collect-window">
    <!-- 顶部标题 -->
    <div class="header-title">
      <h3>{{ getI18nPath('sendCollectTo') }}"{{ receiverName }}"</h3>
    </div>

    <!-- 收藏组件内容 -->
    <div class="collect-content-wrapper">
      <Collect />
    </div>

    <!-- 底部操作按钮 -->
    <div class="footer-actions">
      <el-button @click="handleCancel">{{ getI18nPath('cancel') }}</el-button>
      <el-button type="primary" @click="handleSend">{{ getI18nPath('send') }}</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Collect from '@/components/collect/index.vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.components.collectWindow');

const { ipcRenderer } = window.electron;
const route = useRoute();

// 接收者名称
const receiverName = ref('');

onMounted(() => {
  // 从 URL 参数获取接收者信息
  receiverName.value = route.query.sessionName || '';
   // 监听窗口URL更新
  ipcRenderer.on('update-window-url', (_, query) => {
    const queryObj = Object.fromEntries(new URLSearchParams(query))
    receiverName.value = queryObj.sessionName || '';
  })
});

// 取消操作
const handleCancel = () => {
  ipcRenderer.send('close-collect-window');
};

// 发送操作
const handleSend = () => {
  // TODO: 实现发送逻辑
  console.log('发送收藏内容');
};
</script>

<style scoped lang="less">
.collect-window {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
  overflow: hidden;
}

.header-title {
  background-color: #ffffff;
  border-bottom: 1px solid #e0e0e0;
  height: 40px;
  line-height: 40px;
  app-region: drag;
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    color: #333;
    text-align: center;
  }
}

.collect-content-wrapper {
  flex: 1;
  overflow: hidden;
  
  :deep(.collect) {
    height: 100%;
  }
}

.footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
}
</style>
