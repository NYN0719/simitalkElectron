<template>
  <div class="video-node-display">
    <div class="video-container">
      <el-image
        v-if="msgContent.videoImageLocalUrl"
        :src="`file://${msgContent.videoImageLocalUrl}`"
        class="video-cover"
        fit="cover"
      >
        <template #error>
          <div class="error-icon">
            <el-icon><Picture /></el-icon>
          </div>
        </template>
      </el-image>
      <div v-else class="video-placeholder">
        <el-icon class="video-icon"><VideoPlay /></el-icon>
      </div>
      <!-- 播放按钮 -->
      <div class="playClass-container">
        <div class="playClass"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { VideoPlay, Picture } from '@element-plus/icons-vue';

const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));

const formatDuration = (seconds) => {
  if (!seconds) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};
</script>

<style scoped lang="less">
.video-node-display {
  .video-container {
    position: relative;
    width: 200px;
    height: 150px;
    border-radius: 4px;
    overflow: hidden;
    background-color: #000;

    .video-cover {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .video-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #f5f5f5;

      .video-icon {
        font-size: 40px;
        color: #999;
      }
    }

    .video-duration {
      position: absolute;
      bottom: 8px;
      right: 8px;
      padding: 2px 6px;
      background-color: rgba(0, 0, 0, 0.6);
      color: #fff;
      font-size: 12px;
      border-radius: 2px;
    }

    .playClass-container {
      cursor: pointer;
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid #fff;
      background: rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;

      .playClass {
        width: 0;
        height: 0;
        border-top: 8px solid transparent;
        border-bottom: 8px solid transparent;
        border-left: 12px solid white;
        cursor: pointer;
        transform: translate(1px);
      }
    }
  }
}
</style> 