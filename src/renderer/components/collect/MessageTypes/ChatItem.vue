<template>
  <div class="chat-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ item.fileName }}</div>
      <div class="item-preview" v-if="item.firstChatMessage">
        <div
          v-for="msg in parseFirstChatMessage(item.firstChatMessage).slice(
            0,
            2
          )"
          :key="msg.name"
          class="chat-preview"
        >
          <span class="sender">{{ msg.name }}</span>
          <span class="text">{{ msg.text }}</span>
        </div>
      </div>
    </div>
    <!-- 第一条消息是图片或者视频 -->
    <div v-if="isFirstImg || isFirstVideo" class="first-preview" @click.capture>
      <ImgHebingMsg
        :msg="firstChatContent"
        :collectId="item.id"
        :canPreview="false"
        v-if="isFirstImg"
      />
      <VideoHebingMsg
        :msg="firstChatContent"
        :collectId="item.id"
        :canPreview="false"
        v-else-if="isFirstVideo"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import {
  ImgHebingMsg,
  VideoHebingMsg,
} from "@/components/collect/HeBingMessage/index";
import { DOWNLOAD_STATUS } from "./index"

const { ipcRenderer } = window.electron;

const props = defineProps({
  item: {
    type: Object,
    required: true,
  }
});

const emit = defineEmits(["click", "update-time"]);
const parseChatContent = computed(() => {
  return JSON.parse(props.item.chatContent);
});
const firstChatContent = computed(() => {
  const res = parseChatContent.value.length ? parseChatContent.value[0] : {};
  res.downloadStatus = res.downloadStatus ?? DOWNLOAD_STATUS.SILENCE
   if(isFirstVideo){
    res.videoImageDownloadStatus = res.videoImageDownloadStatus ?? DOWNLOAD_STATUS.SILENCE
  }
  return res
});
const isFirstImg = computed(() => {
  if (parseChatContent.value.length === 0) return false;
  return parseChatContent.value[0]?.messageType == 1;
});
const isFirstVideo = computed(() => {
  if (parseChatContent.value.length === 0) return false;
  return parseChatContent.value[0]?.messageType == 13;
});

const handleClick = () => {
  // 打开新的聊天预览窗口
  ipcRenderer.send("open-chat-preview-window", {
    chatId: props.item.id,
    title: props.item.fileName,
  });

  emit("click", props.item);
  // 调用更新最新时间的接口
  emit("update-time", props.item.id);
};

const parseFirstChatMessage = (firstChatMessage) => {
  try {
    return JSON.parse(firstChatMessage);
  } catch {
    return [];
  }
};
</script>

<style lang="less" scoped>
.chat-item {
  display: flex;
  position: relative;

  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */

    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      margin-bottom: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.4;
      width: 100%;
      max-width: 100%; /* 确保不超出父容器 */
    }

    .item-preview {
      .chat-preview {
        font-size: 13px;
        color: #666666;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.3;

        .sender {
          font-weight: 400;
          margin-right: 4px;
          color: #999999;
        }

        .text {
          color: #666666;
        }
      }
    }
  }
  .first-preview {
    pointer-events: none;
    :deep(.item-preview){
      width: 76px;
      height: 76px;
      .video-img{
        width: 100%;
        height: 100%
      }
    }
  }
}
</style>
