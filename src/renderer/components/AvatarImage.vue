<template>
  <div class="avatar-wrapper">
    <img
      v-if="imageLoaded"
      :src="currentSrc"
      :alt="alt"
      class="avatar-image"
      @error="handleImageError"
      @load="handleImageLoad"
    />
    <div v-else class="avatar-placeholder">
      <el-icon class="placeholder-icon"><Avatar /></el-icon>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { Avatar } from "@element-plus/icons-vue";

const props = defineProps({
  src: {
    type: String,
    required: true,
  },
  alt: {
    type: String,
    default: "avatar",
  },
});

const imageLoaded = ref(false);
const currentSrc = ref("");
const retryCount = ref(0);
const maxRetries = 3;
const retryDelay = 2000; // 2秒后重试

// 本地缓存key前缀
const CACHE_PREFIX = "avatar_cache_";

// 从本地缓存获取图片
const getFromCache = (url) => {
  const cacheKey = CACHE_PREFIX + url;
  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    const { data, timestamp } = JSON.parse(cached);
    // 缓存24小时有效
    if (Date.now() - timestamp < 24 * 60 * 60 * 1000) {
      return data;
    }
    localStorage.removeItem(cacheKey);
  }
  return null;
};

// 保存到本地缓存
const saveToCache = (url, data) => {
  const cacheKey = CACHE_PREFIX + url;
  const cacheData = {
    data,
    timestamp: Date.now(),
  };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (e) {
    // 如果存储空间不足，清除所有头像缓存
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
  }
};

// 加载图片
const loadImage = async () => {
  // 先尝试从缓存加载
  const cached = getFromCache(props.src);
  if (cached) {
    currentSrc.value = cached;
    imageLoaded.value = true;
    return;
  }

  // 缓存中没有，则加载网络图片
  try {
    const response = await fetch(props.src);
    if (!response.ok) throw new Error("Network response was not ok");

    const blob = await response.blob();
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64data = e.target.result;
      currentSrc.value = base64data;
      imageLoaded.value = true;
      saveToCache(props.src, base64data);
    };
    reader.readAsDataURL(blob);
  } catch (error) {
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
  }
};

// 处理图片加载成功
const handleImageLoad = () => {
  imageLoaded.value = true;
};

onMounted(() => {
  loadImage();
});
</script>

<style scoped>
.avatar-wrapper {
  width: 100%;
  height: 100%;
  border-radius: 50%;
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

.placeholder-icon {
  font-size: 24px;
  color: #909399;
}
</style>
