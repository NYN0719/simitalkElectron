<template>
  <div class="file-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ item.fileName }}</div>
      <p class="file-size">{{ item.fileSizeStr }}</p>
    </div>
    
    <div class="item-right">
      <div class="item-icon" >
        <img v-if="fileTypeIcon" :src="fileTypeIcon" alt="" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
const fileTypeImages = {
  0: new URL("@/assets/images/filetype/filetype_0.png", import.meta.url).href,
  1: new URL("@/assets/images/filetype/filetype_1.png", import.meta.url).href,
  2: new URL("@/assets/images/filetype/filetype_2.png", import.meta.url).href,
  3: new URL("@/assets/images/filetype/filetype_3.png", import.meta.url).href,
  4: new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
  5: new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href,
  6: new URL("@/assets/images/filetype/filetype_6.png", import.meta.url).href,
};

// 添加文件类型图标计算属性
const fileTypeIcon = computed(() => {
  try {
    const fileType = Number(props.item.fileType);
    if (fileType >= 0 && fileType <= 6) {
      return fileTypeImages[fileType];
    }
    // 默认返回5
    return fileTypeImages[5];
  } catch (error) {
    console.error("获取文件类型图标时出错:", error);
    return fileTypeImages[5];
  }
})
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
.file-item {
  display: flex;
  position: relative;
  
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    display: flex;
    align-items: flex-start;
    flex-direction: column;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */
    
    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      line-height: 20px;
      margin-bottom: 8px;
      width: 100%;
    }
    .file-size {
      font-size: 14px;
      color: #999999;
    }
     
    .item-preview {
      width: 100px;
      .file-url {
        font-size: 13px;
        color: #666666;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: block;
        line-height: 1.3;
      }
    }
  }
  
  .item-right {
    margin-left: auto;
    padding-bottom: 20px;
    .item-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 8px;
      img{
        width: 40px;
      }
    }
  }
}
</style>