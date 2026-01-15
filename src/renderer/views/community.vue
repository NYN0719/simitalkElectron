<template>
  <div class="community-window">
    <!-- 拖拽区域 - 只在顶部中间 -->
    <div class="drag-region"></div>
    <!-- iframe 容器 -->
    <div class="iframe-container">
      <iframe
        :key="iframeKey"
        ref="communityIframe"
        :src="iframeUrl"
        :class="['community-iframe', { 'community-iframe--visible': iframeReady }]"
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
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getState } from "@/store";

const ipcRenderer = window.electron?.ipcRenderer;

const route = useRoute();
const communityIframe = ref(null);
const loading = ref(true);
const error = ref(null);
const iframeUrl = ref('');
const iframeReady = ref(false);
const iframeKey = ref(0);

const warmupConnection = (targetUrl) => {
  try {
    const origin = new URL(targetUrl).origin;
    ['preconnect', 'dns-prefetch'].forEach((rel) => {
      if (!document.head.querySelector(`link[rel="${rel}"][href="${origin}"]`)) {
        const link = document.createElement('link');
        link.rel = rel;
        link.href = origin;
        document.head.appendChild(link);
      }
    });
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('Warmup connection failed:', err);
    }
  }
};

const updateIframeSource = (targetUrl, { forceReload = false } = {}) => {
  if (!targetUrl) return;
  loading.value = true;
  error.value = null;
  iframeReady.value = false;
  if (forceReload || targetUrl !== iframeUrl.value) {
    iframeUrl.value = targetUrl;
    iframeKey.value += 1;
  } else {
    // 需要触发重新加载但URL相同，可通过key强制刷新
    iframeKey.value += 1;
  }
  warmupConnection(targetUrl);
};

// iframe 加载完成
const onIframeLoad = () => {
  loading.value = false;
  error.value = null;
  iframeReady.value = true;
};

// iframe 加载错误
const onIframeError = () => {
  loading.value = false;
  error.value = '页面加载失败，请检查网络连接';
  iframeReady.value = false;
};

// 重试加载
const retryLoad = () => {
  if (communityIframe.value && iframeUrl.value) {
    updateIframeSource(iframeUrl.value, { forceReload: true });
  }
};

const hasToken = ref(true);
onMounted(async () => {
  const token = await getState('state.token');
  hasToken.value = !!token;
  // 从路由查询参数获取第三方 URL
  // thirdPartyWindowManager 已经构建好完整的 URL 并通过查询参数传递
  const baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL;
  const initialUrl = route.query.url || baseUrl;
  updateIframeSource(initialUrl, { forceReload: true });
  ipcRenderer.on('update-window-url', async(_,query)=>{
    const url = decodeURIComponent(query).split('url=')[1]
    const token = await getState('state.token');
    // 重新加载iframe
    if(hasToken.value !== !!token){
      updateIframeSource(url, { forceReload: true });
    }
    hasToken.value = !!token;
  });

  // 监听跳转到文章的消息
  ipcRenderer.on('navigate-to-article', (_, data) => {
    const { articleId, url } = data;
    
    // 如果iframe已加载，通过postMessage通知H5页面跳转
    if (communityIframe.value && !loading.value) {
      try {
        communityIframe.value.contentWindow.postMessage({
          type: 'navigate-to-article',
          articleId: articleId,
          url: url
        }, '*');
      } catch (error) {
        console.error('发送跳转消息失败:', error);
        // 如果postMessage失败，直接修改iframe的URL
        if (url) {
          iframeUrl.value = url;
          retryLoad();
        }
      }
    } else {
      // 如果iframe还未加载，直接设置URL
      if (url) {
        updateIframeSource(url, { forceReload: true });
      }
    }
  });

  // 监听来自H5页面的消息 进群
  window.addEventListener('message', (event) => {
    // 验证消息来源
    if (event.source !== communityIframe.value?.contentWindow) {
      return;
    }
    
    const { type, data } = event.data || {};
    
    if (type === 'navigate-to-group') {
      // 处理跳转到群聊的请求
      const { groupId } = data;
      
      if (!groupId) {
        return;
      }
      
      // 发送IPC消息到主进程，请求跳转到群聊
      ipcRenderer.send('navigate-to-group-chat', {
        groupId: groupId
      });
    }
  });
});

watch(
  () => route.query.url,
  (newUrl) => {
    const nextUrl = newUrl || import.meta.env.VITE_THIRD_PARTY_BASE_URL;
    if (nextUrl) {
      updateIframeSource(nextUrl, { forceReload: true });
    }
  }
);

onBeforeUnmount(() => {
  // 清理工作
  loading.value = false;
  error.value = null;
  ipcRenderer.removeAllListeners('update-window-url');
  ipcRenderer.removeAllListeners('navigate-to-article');
});
</script>

<style scoped lang="less">
.community-window {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
  background: #fff;

  .drag-region {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 200px;
    height: 40px;
    -webkit-app-region: drag;
    z-index: 9999;
    pointer-events: auto;
  }

  .iframe-container {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    
    .community-iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
      opacity: 0;
      transition: opacity 0.35s ease-in-out;
      background: linear-gradient(180deg, #f3f6fb 0%, #e7ecf4 100%);
      will-change: opacity;

      &.community-iframe--visible {
        opacity: 1;
      }
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(180deg, rgba(245, 248, 253, 0.95) 0%, rgba(238, 243, 250, 0.98) 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 100;
      backdrop-filter: blur(2px);
      transition: opacity 0.3s ease;

      .loading-spinner {
        width: 40px;
        height: 40px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid rgba(52, 152, 219, 0.85);
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      .loading-text {
        margin-top: 16px;
        font-size: 14px;
        color: #4c5a67;
        letter-spacing: 0.4px;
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

