<template>
  <div class="community-window">
    <div class="toolbar"></div>
    <!-- iframe 容器 -->
    <div class="iframe-container">
      <iframe
        ref="communityIframe"
        :src="iframeUrl"
        class="community-iframe"
        frameborder="0"
        allowfullscreen
        @load="onIframeLoad"
        @error="onIframeError"
      ></iframe>
      
      <!-- 加载状态 -->
      <div v-if="loading" class="loading-overlay">
        <div class="loading-spinner"></div>
        <div class="loading-text">加载中...</div>
      </div>
      
      <!-- 错误状态 -->
      <div v-if="error" class="error-overlay">
        <div class="error-content">
          <div class="error-icon">⚠️</div>
          <div class="error-text">{{ error }}</div>
          <button class="retry-button" @click="retryLoad">重试</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { getState } from "@/store";

const ipcRenderer = window.electron?.ipcRenderer;

const route = useRoute();
const communityIframe = ref(null);
const loading = ref(true);
const error = ref(null);
const iframeUrl = ref('');

// iframe 加载完成
const onIframeLoad = () => {
  loading.value = false;
  error.value = null;
  console.log('社区页面加载完成');
};

// iframe 加载错误
const onIframeError = () => {
  loading.value = false;
  error.value = '页面加载失败，请检查网络连接';
  console.error('社区页面加载失败');
};

// 重试加载
const retryLoad = () => {
  loading.value = true;
  error.value = null;
  if (communityIframe.value && iframeUrl.value) {
    communityIframe.value.src = iframeUrl.value;
  }
};

// 处理来自 iframe 的消息
const handleIframeMessage = (event) => {
  // 这里只根据约定的 data 判断；如需更安全，可结合 event.origin 校验域名
  if (event?.data === 'openLoginWindow') {
    const ipcRenderer = window.electron?.ipcRenderer;
    if (ipcRenderer) {
      // 通知主进程聚焦主窗口
      ipcRenderer.send('focus-main-window');
    } else if (window.electronAPI?.focusWindow) {
      // 兜底：直接通过预加载暴露的 API 聚焦窗口
      window.electronAPI.focusWindow();
    }
  }
};
const hasToken = ref(true);
onMounted(async () => {
  const token = await getState('state.token');
  hasToken.value = !!token;
  // 从路由查询参数获取第三方 URL
  // thirdPartyWindowManager 已经构建好完整的 URL 并通过查询参数传递
  if (route.query.url) {
    iframeUrl.value = route.query.url;
  } else {
    // 如果没有提供 URL，使用默认值（这种情况不应该发生，但作为后备方案）
    const baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL 
    iframeUrl.value = baseUrl;
  }
  ipcRenderer.on('update-window-url', async(_,query)=>{
    const url = decodeURIComponent(query).split('url=')[1]
    const token = await getState('state.token');
    // 重新加载iframe
    if(hasToken.value !== !!token){
      iframeUrl.value = url;
      retryLoad()
    }
    hasToken.value = !!token;
  });
   
  // 监听 iframe 中通过 window.parent.postMessage 发送的消息
  window.addEventListener('message', handleIframeMessage);
});

onBeforeUnmount(() => {
  // 清理工作
  loading.value = false;
  error.value = null;
  window.removeEventListener('message', handleIframeMessage);
  ipcRenderer.removeAllListeners('update-window-url')
});
</script>

<style scoped lang="less">
.community-window {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  background: #fff;

  .toolbar {
    width: 100%;
    height: 30px;
    display: flex;
    align-items: center;
    -webkit-app-region: drag;
    background: transparent;
    border-bottom: 1px solid #e6e6e6;
    z-index: 10;
  }

  .iframe-container {
    flex: 1;
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    .community-iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255, 255, 255, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 100;

      .loading-spinner {
        width: 40px;
        height: 40px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid #3498db;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      .loading-text {
        margin-top: 16px;
        font-size: 14px;
        color: #666;
      }
    }

    .error-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255, 255, 255, 0.95);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;

      .error-content {
        text-align: center;
        padding: 20px;

        .error-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .error-text {
          font-size: 16px;
          color: #666;
          margin-bottom: 20px;
        }

        .retry-button {
          padding: 8px 24px;
          background: #3498db;
          color: #fff;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
          transition: background 0.3s;

          &:hover {
            background: #2980b9;
          }
        }
      }
    }
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>

