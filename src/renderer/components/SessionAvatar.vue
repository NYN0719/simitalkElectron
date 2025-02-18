<template>
  <div class="session-avatar">
    <img
      v-if="imageLoaded"
      :src="currentSrc"
      @error="handleImageError"
      @load="handleImageLoad"
      class="avatar-image"
      alt=""
    />
    <div v-else class="avatar-placeholder">
      <img src="../assets/images/mrPoto.png" alt="" class="default-avatar" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import defaultAvatar from '@/assets/images/mrPoto.png' 

const props = defineProps({
  src: {
    type: String,
    required: true
  }
});

const CACHE_PREFIX = 'session_avatar_';
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24小时缓存过期

const currentSrc = ref('');
const imageLoaded = ref(false);
const retryCount = ref(0);
const maxRetries = 2;
const retryDelay = 1000;

// 从缓存获取图片
const getFromCache = (url) => {
  try {
    const cacheKey = CACHE_PREFIX + url;
    const cached = localStorage.getItem(cacheKey);
    if (!cached) return null;

    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_EXPIRY) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return data;
  } catch {
    return null;
  }
};

// 保存图片到缓存
const saveToCache = (url, data) => {
  try {
    const cacheKey = CACHE_PREFIX + url;
    if (data.length > 512 * 1024) { // 如果大于512KB则不缓存
      return;
    }
    const cacheData = {
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (e) {
    // 如果存储空间不足，清除所有会话头像缓存
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
  }
};

// 加载图片
const loadImage = async () => {
  if (!props.src) {
    imageLoaded.value = false;
    return;
  }

  try {
    // 先尝试从缓存加载
    const cached = getFromCache(props.src);
    if (cached) {
      currentSrc.value = cached;
      imageLoaded.value = true;
      return;
    }

    // 缓存中没有，则加载网络图片
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时

    const response = await fetch(props.src, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error("Network response was not ok");

    const blob = await response.blob();
    const base64data = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.readAsDataURL(blob);
    });

    currentSrc.value = base64data;
    imageLoaded.value = true;
    saveToCache(props.src, base64data);
  } catch (error) {
    console.error('加载图片失败:', error);
    handleImageError();
  }
};

// 处理图片加载错误
const handleImageError = () => {
  if (retryCount.value < maxRetries) {
    setTimeout(() => {
      retryCount.value++;
      loadImage();
    }, retryDelay);
  } else {
    imageLoaded.value = false;
    currentSrc.value = defaultAvatar; // 清空错误的图片源
    retryCount.value = 0; // 重置重试计数
  }
};

// 处理图片加载成功
const handleImageLoad = () => {
  imageLoaded.value = true;
  retryCount.value = 0;
};

onMounted(() => {
  loadImage();
});
</script>

<style scoped>
.session-avatar {
  width: 100%;
  height: 100%;
  border-radius: 13px;
  overflow: hidden;
  background-color: #f0f2f5;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.default-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>