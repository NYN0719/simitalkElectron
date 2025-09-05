<template>
  <div class="image-video-item" @click="handleClick">
    <div class="item-preview">
      <img v-if="item.fileUrl" :src="item.fileUrl" alt="" />
      <div v-else class="preview-placeholder">
        <el-icon size="32">
          <Picture v-if="item.fileType === '6'" />
          <VideoPlay v-else />
        </el-icon>
      </div>
      <div v-if="item.fileType !== '6'" class="play-button">
        <el-icon size="20">
          <VideoPlay />
        </el-icon>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Picture, VideoPlay } from '@element-plus/icons-vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['click', 'update-time'])

const handleClick = () => {
  emit('click', props.item)
  // 调用更新最新时间的接口
  emit('update-time', props.item.id)
}

</script>

<style lang="less" scoped>
.image-video-item {
  display: flex;
  flex-direction: column;
  position: relative;
  
  .item-preview {
    width: 100px;
    height: 100px;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 12px;
    position: relative;
    background-color: #f5f5f5;
    
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .preview-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      
      .el-icon {
        color: #999999;
      }
    }
    
    .play-button {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 40px;
      height: 40px;
      background-color: rgba(0, 0, 0, 0.6);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      
      .el-icon {
        color: #ffffff;
      }
    }
  }
}
</style>