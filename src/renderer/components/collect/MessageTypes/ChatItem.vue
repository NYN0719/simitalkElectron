<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="chat-item">
      <div class="item-content">
        <template v-if="onlyOneText">
          <p class="text-title">{{ firstItemData.text }}</p>
        </template>
        <template v-else>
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
        </template>
      </div>
      <!-- 存在消息是图片或者视频 -->
      <div
        v-if="hasImgOrVideo"
        class="first-preview"
        @click.capture
      >
        <ImgHebingMsg
          :msg="firstImgOrVideChatContent"
          :collectId="item.id"
          :canPreview="false"
          v-if="firstMetaIsImg"
        />
        <VideoHebingMsg
          :msg="firstImgOrVideChatContent"
          :collectId="item.id"
          :canPreview="false"
          v-else-if="firstMetaIsVideo"
        />
      </div>
    </div>
  </CollectCard>
</template>

<script setup>
import { computed, inject, ref } from "vue";
import {
  ImgHebingMsg,
  VideoHebingMsg,
} from "@/components/collect/HeBingMessage/index";
import { DOWNLOAD_STATUS } from "./index";
import CollectCard from "../collectCard.vue";
const { ipcRenderer } = window.electron;
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

// 接收来自父组件的 multiSelectShow
const multiSelectShow = inject("multiSelectShow", ref(false));
const parseChatContent = computed(() => {
  return JSON.parse(props.item.chatContent);
});
// 先获取第一条图片或视频消息
const firstImgOrVideoMessage = computed(() => {
  return parseChatContent.value?.find(item => item.messageType == 1 || item.messageType == 13);
});

const firstImgOrVideChatContent = computed(() => {
  // 获取第一条图片或视频消息
  const res = firstImgOrVideoMessage.value;
  if(!res) return {};
  
  const result = { ...res };
  result.downloadStatus = result.downloadStatus ?? DOWNLOAD_STATUS.SILENCE;
  
  if (result.messageType === 13) {
    result.videoImageDownloadStatus = result.videoImageDownloadStatus ?? DOWNLOAD_STATUS.SILENCE;
    result.downloadStatus = result.downloadStatus ?? DOWNLOAD_STATUS.SILENCE;
  }
  return result;
});

const onlyOneText = computed(() => {
  if (parseChatContent.value.length === 1&&parseChatContent.value[0]?.messageType == 0) {
    return true;
  }
  return false;
});
const onlyOne = computed(() => {
  if (parseChatContent.value.length === 1) {
    return true;
  }
  return false;
});
const firstItemData = computed(() => {
  return parseChatContent.value[0];
});

const hasImgOrVideo = computed(() => {
  if (parseChatContent.value.length === 0) return false;
  return parseChatContent.value?.some(item => item.messageType == 1 || item.messageType == 13);
});

const firstMetaIsVideo = computed(() => {
  const res = firstImgOrVideoMessage.value;
  if(res?.messageType == 13){
    return true;
  }
  return false;
});

const firstMetaIsImg = computed(() => {
  const res = firstImgOrVideoMessage.value;
  if(res?.messageType == 1){
    return true;
  }
  return false;
});

const handleClick = () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};
const openCollectItem = () => {
  // 打开新的聊天预览窗口
  ipcRenderer.send("open-chat-preview-window", {
    chatId: props.item.id,
    title: onlyOne.value ? getI18nPath('textTitle') : props.item.fileName
  });
};
const parseFirstChatMessage = (firstChatMessage) => {
  try {
    return JSON.parse(firstChatMessage);
  } catch {
    return [];
  }
};
defineExpose({
  openCollectItem,
});
</script>

<style lang="less" scoped>
.chat-item {
  display: flex;
  position: relative;

  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */
    display: flex;
    flex-direction: column;
    width: 0;
    .item-title {
      font-weight: 500;
      font-size: 17px;
      color: #000;
      margin-bottom: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: pre-wrap;
      line-height: 1.4;
      width: 100%;
      max-width: 100%; /* 确保不超出父容器 */
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .text-title {
      font-size: 16px;
      color: #000;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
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
        display: flex;
        align-items: center;
        .sender {
          font-weight: 400;
          margin-right: 4px;
          color: #000;
        }

        .text {
          display: inline-block;
          color: #000;
          word-break: break-all;
          white-space: nowrap;
          // 最多一行显示
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    }
  }
  .first-preview {
    pointer-events: none;
    :deep(.item-preview) {
      width: 76px;
      height: 76px;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: hidden;
       img{
        max-width: 100%;
        max-height: 100%;
       }
      .video-img {
        width: 100%;
        height: 100%;
      }
    }
  }
}
</style>
