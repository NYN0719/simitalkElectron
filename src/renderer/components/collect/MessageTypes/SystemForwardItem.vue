<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="system-forward-item">
      <div class="item-content">
        <div class="item-title">{{ title }}</div>
        <div class="item-body" v-if="mainBody && !hasMedia">{{ mainBody }}</div>
      </div>

      <div class="item-right" v-if="hasMedia">
        <div class="media-wrapper">
          <img 
            v-if="coverUrl" 
            :src="coverUrl" 
            class="media-cover" 
            alt="" 
            @error="handleImageError" 
          />
          <div class="video-play-icon" v-if="hasVideo">
            <el-icon><VideoPlay /></el-icon>
          </div>
          <span class="image-count" v-if="hasImages && parsedContent.images.length > 1">
            <el-icon><Picture /></el-icon>
            {{ parsedContent.images.length }}
          </span>
        </div>
      </div>
    </div>
  </CollectCard>
</template>

<script setup>
import { ref, computed, inject } from "vue";
import { VideoPlay, Picture } from '@element-plus/icons-vue';
import CollectCard from "../collectCard.vue";
import defaultImage from "@/assets/images/emptyImg.png";
import { PREVIEW_SOURCE } from '@/constants/index';

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

// 接收来自父组件的 multiSelectShow
const multiSelectShow = inject("multiSelectShow", ref(false));

// 解析内容
const parsedContent = computed(() => {
  try {
    const content = props.item.content || props.item.chatContent || '';
    const data = content ? JSON.parse(content) : [];
    const payload = Array.isArray(data) ? data[0] : data;
    
    if (payload?.systemForward) {
      return payload.systemForward;
    } else if (payload?.msgContent) {
      return JSON.parse(payload.msgContent);
    } else {
      return payload || {};
    }
  } catch (error) {
    console.error('解析系统转发消息失败:', error);
    return {};
  }
});

const title = computed(() => parsedContent.value.title || props.item.fileName || '');
const mainBody = computed(() => parsedContent.value.mainBody || '');
const hasVideo = computed(() => !!(parsedContent.value.video && parsedContent.value.videoCover));
const hasImages = computed(() => parsedContent.value.images && parsedContent.value.images.length > 0);
const hasMedia = computed(() => hasVideo.value || hasImages.value);

const coverUrl = computed(() => {
  if (hasVideo.value) {
    return parsedContent.value.videoCover;
  }
  if (hasImages.value) {
    return parsedContent.value.images[0];
  }
  return '';
});

const handleClick = () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};

const openCollectItem = () => {
  const { ipcRenderer } = window.electron;
  
  if (hasImages.value) {
    // 预览图片 - 使用 files 和 source 格式（系统转发消息特殊处理）
    ipcRenderer.send("open-media-preview", {
      files: parsedContent.value.images,
      nowSession: {
        thirdID: props.item.sendUserId,
        thirdType: 0,
      },
      clientMsgID: props.item.id,
      type: 'image',
      title: title.value,
      msgTime: new Date(props.item.createTime).getTime(),
      source: PREVIEW_SOURCE.SYSTEM_NOTICE,
    });
  } else if (hasVideo.value) {
    // 预览视频 - 使用 files 和 source 格式（系统转发消息特殊处理）
    ipcRenderer.send("open-media-preview", {
      files: [parsedContent.value.video],
      nowSession: {
        thirdID: props.item.sendUserId,
        thirdType: 0,
      },
      clientMsgID: props.item.id,
      type: 'video',
      title: title.value,
      msgTime: new Date(props.item.createTime).getTime(),
      source: PREVIEW_SOURCE.SYSTEM_NOTICE,
    });
  }
};

const handleImageError = (event) => {
  event.target.src = defaultImage;
  event.target.style.objectFit = 'none';
};

defineExpose({
  openCollectItem,
});
</script>

<style lang="less" scoped>
.system-forward-item {
  display: flex;
  position: relative;
  justify-content: space-between;
  gap: 12px;
  
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;

    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.4;
      width: 100%;
      word-break: break-word;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      margin-bottom: 8px;
    }

    .item-body {
      font-size: 14px;
      color: #666666;
      line-height: 1.5;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      word-break: break-word;
    }
  }

  .item-right {
    flex-shrink: 0;

    .media-wrapper {
      position: relative;
      width: 80px;
      height: 80px;
      border-radius: 4px;
      overflow: hidden;

      .media-cover {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .video-play-icon {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background-color 0.2s;

        .el-icon {
          font-size: 28px;
          color: #fff;
        }

        &:hover {
          background-color: rgba(0, 0, 0, 0.5);
        }
      }

      .image-count {
        position: absolute;
        bottom: 6px;
        right: 6px;
        background-color: rgba(0, 0, 0, 0.6);
        color: #fff;
        padding: 3px 6px;
        border-radius: 3px;
        font-size: 12px;
        display: flex;
        align-items: center;
        gap: 3px;
        
        .el-icon {
          font-size: 12px;
        }
      }
    }
  }
}
</style>
