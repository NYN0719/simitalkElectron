<template>
  <div
    :class="{ 'image-container-forwarded': isForwardedMessage }"
    style="
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    "
  >
    <transition name="image-switch" mode="out-in">
      <div v-if="!chatItem.localUrl" @click="againLocalUrl" class="empty-image" :style="imageStyle" :key="'empty'">
        <!-- <img
          style="width: 100px; height: 100px"
          src="@/assets/def.png"
          class="content-img"
          fit="cover"
          :lazy="true"
        /> -->
        <div class="again-local-url">
          <el-icon v-if="chatItem.downloadStatus == 0"><Refresh /></el-icon>
          <img src="@/assets/images/emptyImg.png" alt="" v-else>
          <!-- <el-icon v-else class="loading-spin" @click.top><Loading /></el-icon> -->
        </div>
      </div>
      <div v-else :key="'image'" :style="imageStyle" :class="{ 'image-wrapper-forwarded': isForwardedMessage }" class="image-wrapper">
        <img
          :src="encodeFileUrl(chatItem.localUrl)"
          class="content-img"
          fit="cover"
          @click="handlePreviewClick"
          @error="handleImageError"
        />
      </div>
    </transition>
  </div>
</template>

<script setup>
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import { ref, watch, computed } from "vue";
import { PREVIEW_SOURCE } from "@/constants/index";
import { encodeFileUrl } from "@/common/utils";
const emit = defineEmits(['updateChatItemSelected'])

const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
  nowSession: {
    type: Object,
    required: true,
  },
  multiSelect: {
    type: Boolean,
    default: false,
  },
  originAuthor: {
    type: Object,
    default: null,
  },
});

// 判断是否为转自消息
const isForwardedMessage = computed(() => {
  return !!props.originAuthor;
});

const loading = ref(false);
const againLocalUrl = async () => {
  props.chatItem.downloadStatus = 1;
  if (loading.value) return;
  loading.value = true;
  try {
    const result = await window.api.downloadImage({
      ...props.chatItem,
      thirdType: props.nowSession.thirdType,
      thirdID: props.nowSession.thirdID,
      groupId: props.nowSession.thirdID,
    });
    if (!result.success) {
      // 失败时，前端同步状态
      props.chatItem.downloadStatus = result.downloadStatus ?? 0; // 0 图片下载失败 1 图片下载成功
      props.chatItem.msgState = result.msgState ?? 2;
      // 同步到数据库
      const msgContentObj = JSON.parse(props.chatItem.msgContent);
      msgContentObj.downloadStatus = props.chatItem.downloadStatus;
      msgContentObj.msgState = props.chatItem.msgState;
      props.chatItem.msgContent = JSON.stringify(msgContentObj);
      updateFileToChatOrGroup({
        thirdID: props.nowSession.thirdID,
        thirdType: props.nowSession.thirdType,
        clientMsgID: props.chatItem.clientMsgID,
        msgContent: props.chatItem.msgContent,
      });
    }
    // 成功时可根据需要刷新 localUrl
  } finally {
    loading.value = false;
  }
};
const handleImageError = async (params) => {
  if (props.chatItem.localUrl) {
    try {
      const result = await window.api.checkFileExists(props.chatItem.localUrl);
      if (!result.exists) {
        // 如果文件不存在，更新消息内容
        const msgContentObj = JSON.parse(props.chatItem.msgContent);
        msgContentObj.localUrl = "";
        updateFileToChatOrGroup({
          thirdID: props.nowSession.thirdID,
          thirdType: props.nowSession.thirdType,
          clientMsgID: props.chatItem.clientMsgID,
          msgContent: JSON.stringify(msgContentObj),
        });
        if (params && params === "selected") {
          props.chatItem.isSelected = false;
          emit("updateChatItemSelected", props.chatItem);
        }
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
    }
  }
};
const handlePreviewClick = async () => {
  if (!props.multiSelect) {
    if (props.chatItem.localUrl) {
        const result = await window.api.checkFileExists(props.chatItem.localUrl);
        if(result.exists){
          window.electron.ipcRenderer.send('open-media-preview', {
          clientMsgID: props.chatItem.clientMsgID,
          url: props.chatItem.localUrl,
          type: 'image',
          nowSession: JSON.parse(JSON.stringify(props.nowSession)),
          source: PREVIEW_SOURCE.CHAT,
        });
      }
     }else{
       handleImageError("selected");
     }
  }
};

watch(()=>props.chatItem.isSelected, (val) => {
  if (val) {
    handleImageError('selected');
  }
});
const imageStyle = computed(() => {
  // 如果图片有宽高，则使用图片的宽高, 最大宽高为250px, 最小宽高为100px
    const maxWidth = 250;
    const maxHeight = 300;
  // 无论消息状态如何，始终使用相同的尺寸计算逻辑
  if (props.chatItem.picWidth && props.chatItem.picHeight) {
    const ratio = props.chatItem.picWidth / props.chatItem.picHeight;
    let width = props.chatItem.picWidth;
    let height = props.chatItem.picHeight;
    if (width > maxWidth) {
      width = maxWidth;
      height = width / ratio;
    }
    if (height > maxHeight) {
      height = maxHeight;
      width = height * ratio;
    }
    // 确保宽高不小于最小值
    // width = Math.max(width, 100);
    // height = Math.max(height, 100);image.png
    return {
      width: width + "px",
      height: height + "px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      maxWidth: maxWidth + "px",
      maxHeight: maxHeight + "px",
    };
  }
  // 如果没有宽高信息，使用默认尺寸
  return {
    width: '100%', // 增加默认尺寸，避免太小
    height: "100%",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    maxWidth: maxWidth + "px",
    maxHeight: maxHeight + "px",
  };
});

</script>
<style scoped lang="less">
:deep(.el-image-viewer__close){
  app-region: no-drag;
}
.image-wrapper{
  display: flex;
  align-items: center;
  justify-content: center;
}
.image-wrapper-forwarded {
  // border: 2px solid #3d8af5;
  border-radius: 12px;
  overflow: hidden;
}
.content-img {
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  cursor: pointer;
  display: block;
  object-fit: cover;
  :deep(.el-image-viewer__wrapper) {
    top: 5% !important;
    left: 5% !important;
    position: fixed;
    right: 0;
    /* top: 0; */
    width: 90% !important;
    height: 90% !important;
    background: #fff;
    border-radius: 10px;
  }
  :deep(.el-image-viewer__mask) {
    background: transparent;
    opacity: 0;
  }
  :deep(.el-image__preview) {
    max-width: 250px;
    max-height: 300px;
  }
}
.empty-image {
  position: relative;
  // background: rgba(0, 0, 0, .2);
  background: #fff;
  border-radius: 12px;
}
.again-local-url {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: calc(var(--global-font-size) * 1.25);
  cursor: pointer;
  img{
    width: 37px;
    height: 37px;
  }
}
.loading-spin {
  display: inline-block;
  animation: loading-rotate 1s linear infinite;
}
@keyframes loading-rotate {
  100% {
    transform: rotate(360deg);
  }
}

/* 图片切换动画 - 微信风格从上到下 */
.image-switch-enter-active,
.image-switch-leave-active {
  transition: all 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.image-switch-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.image-switch-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.image-switch-enter-to,
.image-switch-leave-from {
  opacity: 1;
  transform: translateY(0);
}

</style>
