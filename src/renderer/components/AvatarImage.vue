<template>
  <div class="avatar-wrapper">
    <img
      v-if="imageLoaded"
      :src="currentSrc"
      class="avatar-image"
      @error="handleImageError"
      @load="handleImageLoad"
    />
    <div v-else class="avatar-placeholder">
      <img :src="defaultAvatar" alt="" class="default-avatar" />
    </div>
  </div>
</template>

<script setup>
import {ref, onMounted, watch} from "vue";
import { Avatar } from "@element-plus/icons-vue";
import defaultAvatar from '@/assets/images/mrPoto.png' 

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
const maxRetries = 2;
const retryDelay = 1000; // 1秒后重试

// 本地缓存key前缀
const CACHE_PREFIX = "avatar_cache_";

// 从本地缓存获取图片
const getFromCache = (url) => {
  try {
    const cacheKey = CACHE_PREFIX + url;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      // 缓存12小时有效，减少缓存时间
      if (Date.now() - timestamp < 12 * 60 * 60 * 1000) {
        return data;
      }
      localStorage.removeItem(cacheKey);
    }
  } catch (error) {
    console.error('读取缓存失败:', error);
  }
  return null;
};

// 保存到本地缓存
const saveToCache = (url, data) => {
  try {
    const cacheKey = CACHE_PREFIX + url;
    // 在保存之前检查缓存大小
    if (data.length > 1024 * 1024) { // 如果大于1MB则不缓存
      return;
    }
    const cacheData = {
      data,
      timestamp: Date.now(),
    };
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

    console.log(base64data)
    currentSrc.value = base64data;
    imageLoaded.value = true;
    saveToCache(props.src, base64data);
  } catch (error) {
    console.error('加载图片失败:', error);
    handleImageError();
  }
};

// 修改处理图片加载错误的方法
const handleImageError = (event) => {
  if (event && event.target) {
    event.target.src = defaultAvatar;
  } else {
    currentSrc.value = defaultAvatar;
    imageLoaded.value = true;
  }
  if (retryCount.value < maxRetries) {
    setTimeout(() => {
      retryCount.value++;
      loadImage();
    }, retryDelay);
  } else {
    currentSrc.value = defaultAvatar;
    imageLoaded.value = true;
    retryCount.value = 0;
  }
};


// 处理图片加载成功
const handleImageLoad = () => {
  imageLoaded.value = true;
};

watch(()=> props.src,(value,oldValue) => {
  if(!value) return;
  loadImage();
},{immediate: true});
</script>

<style scoped>
.avatar-wrapper {
  width: 100%;
  height: 100%;
  /* border-radius: 50%; */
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
.default-avatar {
  width: 100%;
  height: 100%;
}
</style>
