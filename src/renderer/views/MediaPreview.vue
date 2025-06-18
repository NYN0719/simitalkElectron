<template>
  <div class="media-preview">
    <!-- 图片预览 -->
    <div v-if="mediaType === 'image'" class="image-preview">
      <el-image
        :src="mediaUrl"
        :preview-src-list="[mediaUrl]"
        fit="contain"
        :initial-index="0"
        class="preview-image"
      />
    </div>
    <!-- 视频预览 -->
    <div v-else-if="mediaType === 'video'" class="video-preview">
      <video
        :src="mediaUrl"
        controls
        autoplay
        class="preview-video"
      >
        <source :src="mediaUrl" type="video/mp4" />
      </video>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';

const mediaUrl = ref('');
const mediaType = ref('');
const route = useRoute();

const initUrl = () => {
  const url = route.query.url || '';
  mediaUrl.value = `file://${decodeURIComponent(url)}`;
  mediaType.value = route.query.type || 'image';
}
watch(()=>route.query, (newVal) => {
  // console.log(111,newVal);
  console.log(111,route.query);
  initUrl();
});
onMounted(() => {
  initUrl();
});
</script>

<style scoped lang="less">
.media-preview {
  width: 100vw;
  height: 100vh;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  .image-preview {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;

    :deep(.el-image) {
      max-width: 100%;
      max-height: 100%;
      
      .el-image__inner {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
      }
    }
  }

  .video-preview {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;

    .preview-video {
      max-width: 100%;
      max-height: 100%;
      width: auto;
      height: auto;
    }
  }
}
</style> 