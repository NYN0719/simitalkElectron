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
};

// iframe 加载错误
const onIframeError = () => {
  loading.value = false;
  error.value = '页面加载失败，请检查网络连接';
};

// 重试加载
const retryLoad = () => {
  loading.value = true;
  error.value = null;
  if (communityIframe.value && iframeUrl.value) {
    communityIframe.value.src = iframeUrl.value;
  }
};

const hasToken = ref(true);
onMounted(async () => {
  if (route.query.url) {
    iframeUrl.value = route.query.url;
  } else {
    // 如果没有提供 URL，使用默认值（这种情况不应该发生，但作为后备方案）
    const baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL+'admin'
    iframeUrl.value = baseUrl;
  }
});

onBeforeUnmount(() => {
  // 清理工作
  loading.value = false;
  error.value = null;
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

