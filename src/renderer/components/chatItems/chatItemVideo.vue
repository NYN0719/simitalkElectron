<template>
  <div
    class="videoItem"
    :style="{
      width: videoItemWidth + 'px',
      height: videoItemHeight + 'px',
      maxWidth: maxW + 'px',
      maxHeight: maxH + 'px',
    }"
    :class="{
      videoItemHasImg: videoCoverImage && videoImageExists,
      videoNotDownload: !isVideoDownload || chatItem.fileState == 0||chatItem.fileState == 2,
      downloading: !isVideoDownload && imgDownloading,
      'videoItem-forwarded': isForwardedMessage,
    }"
    @click="handleVideoClick"
  >
    <template v-if="videoCoverImage && videoImageExists">
      <img
        ref="imgRef"
        @error="() => handleQuoteVideoImageError(chatItem.videoImageLocalUrl)"
        @load="onImgLoad"
        :src="videoCoverImage"
        class="videoCoverImage"
      />
      <div class="playClass-container" v-if="chatItem.fileState == 1">
        <div class="playClass"></div>
      </div>
      <el-progress
        type="circle"
        :width="33"
        :stroke-width="4"
        :percentage="chatItem.percentage"
        :color="colors"
        class="videoProGress"
        v-else
      >
        <template #default="{ percentage }">
          <div class="icon-container">
            <img
              src="@/assets/images/upload.png"
              v-if="
                (chatItem.fileState == 0 && percentage == 0) ||
                (chatItem.fileState == 2 && !fileLoading)
              "
              alt=""
              style="width: 15px; height: 15px"
              :class="{ rotated: !chatItem.isUpload }"
            />
            <img
              src="@/assets/images/pause.png"
              v-if="chatItem.fileState == 0 && percentage > 0 && !fileLoading"
              alt=""
              style="width: 15px; height: 15px"
            />
            <el-icon v-if="fileLoading && percentage > 0" size="20"
              ><Loading
            /></el-icon>
          </div>
        </template>
      </el-progress>
    </template>
    <template v-else>
      <!-- 没有封面 -->
      <div class="noVideoImage">
        <!-- <el-icon class="common-icon loading-icon" v-if="imgDownloading"><Loading /></el-icon> -->
        <img
          src="@/assets/images/emptyVideo.png"
          alt=""
          v-if="chatItem.videoImageDownloadStatus === undefined || chatItem.videoImageDownloadStatus === null || chatItem.videoImageDownloadStatus == 1"
        />
        <el-icon v-else-if="chatItem.videoImageDownloadStatus === 0" class="common-icon"><Refresh /></el-icon>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from "vue";
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import { useChatStore } from "@/store/pinia";
import { PROGRESS_COLORS, PREVIEW_SOURCE } from "@/constants";
import { ElMessage } from "element-plus";
import { retrySendVideoMsg } from "@/common/utils/retrySendMsg";
import useI18nPath from "@/hook/useI18n";
import { encodeFileUrl } from "@/common/utils";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const chatStore = useChatStore();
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

const emit = defineEmits(["updateChatItemSelected"]);

// 判断是否为转自消息
const isForwardedMessage = computed(() => {
  return !!props.originAuthor;
});

const handleVideoClick = async () => {
  if (!videoCoverImage.value && !videoImageExists.value) {
    downloadVideoImage();
    return;
  }
  //  自己发的是上传，别人发的是下载，因为props.chatItem.msgBelong 存在undefined 的情况
  let isUpload =
    props.chatItem.isUpload !== undefined
      ? props.chatItem.isUpload
      : props.chatItem.msgBelong == 0
        ? true
        : false;
  const result = await window.api.checkFileExists(props.chatItem.localUrl);
  if (!result.exists) {
    isUpload = false;
  }
  if (props.multiSelect) {
    return null;
  }

  if (props.chatItem.fileState == 1) {
    return prviewChat(props.chatItem);
  } else if (
    (props.chatItem.fileState == 0 && props.chatItem.percentage == 0) ||
    props.chatItem.fileState == 2
  ) {
    console.log("continueFile", props.chatItem);
    return continueFile(isUpload, props.chatItem.percentage);
  } else if (props.chatItem.fileState == 0 && props.chatItem.percentage > 0) {
    return pauseFile(isUpload);
  }

  return null;
};

const colors = ref(PROGRESS_COLORS);
// 视频
const handleQuoteVideoImageError = async (videoImageLocalUrl) => {
  try {
    const urlToCheck = videoImageLocalUrl;
    const result = await window.api.checkFileExists(urlToCheck);

    if (result.exists) {
      videoImageExists.value = true;
      console.log("文件不存在");
    } else {
      videoImageExists.value = false;
    }
  } catch (error) {
    videoImageExists.value = false;
    console.error("检查文件是否存在时出错:", error);
  }
};
const videoImageExists = ref(false);
const imgRef = ref(null);
const maxW = 250; // 最大宽度
const maxH = 250; // 最大高度
const videoItemWidth = ref(110);
const videoItemHeight = ref(100);

function onImgLoad() {
  if (hasVideoImageWidthAndHeight.value) {
    return;
  }

  const img = imgRef.value;
  if (img && img.naturalWidth && img.naturalHeight) {
    const ratio = img.naturalWidth / img.naturalHeight;
    let width = maxH * ratio;
    let height = maxH;
    if (width > maxW) {
      width = maxW;
      height = maxW / ratio;
    }
    videoItemWidth.value = width;
    videoItemHeight.value = height;
  }
}
const hasVideoImageWidthAndHeight = ref(false);
const setVideoImageItemWidthAndHeight = () => {
  hasVideoImageWidthAndHeight.value = false;
  const { videoImageHeight, videoImageWidth } = props.chatItem;
  if (videoImageHeight && videoImageWidth) {
    const ratio = videoImageWidth / videoImageHeight;
    let width = maxH * ratio;
    let height = maxH;
    if (width > maxW) {
      width = maxW;
      height = maxW / ratio;
    }
    videoItemWidth.value = width;
    videoItemHeight.value = height;
    hasVideoImageWidthAndHeight.value = true;
  }
};
// 没有发送出去  // 没有上传封面，消息没有发送出去
const isNotSend = computed(() => {
  return (
    props.chatItem.msgState === 3 &&
    props.chatItem.fileState == 0 &&
    !props.chatItem.videoImageUrl
  );
});

// 暂停下载
const fileLoading = ref(false);
const pauseFile = (isUpload) => {
  if (fileLoading.value) return; // 如果正在加载，直接返回
  fileLoading.value = true; // 设置加载状态为 true
  if (isUpload) {
    if (isNotSend.value) {
      fileLoading.value = false;
      props.chatItem.percentage = 0;
      props.chatItem.isUpload = true;
      return;
    }
    window.api.pauseUploadFile({
      ...props.chatItem,
      ...props.nowSession,
    });
  } else {
    window.api.pauseDownFile({
      ...props.chatItem,
      ...props.nowSession,
      fileName: props.chatItem.fileName,
      fileUrl: props.chatItem.fileURL,
    });
  }
  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};
const reUploadLoading = ref(false);
const continueFile = async (isUpload, num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  if (isUpload) {
    if (isNotSend.value && !reUploadLoading.value) {
      reUploadLoading.value = true;
      props.chatItem.percentage = 1;
      props.chatItem.fileState = 0;
      // 重新上传视频
      await retrySendVideoMsg({
        ...props.chatItem,
        ...props.nowSession,
      });
      fileLoading.value = false;
      reUploadLoading.value = false;
      return;
    }
    window.api.continueUploadFile({
      ...props.chatItem,
      ...props.nowSession,
    });
  } else {
    if (num == 0) {
      window.api.startDownFile({
        ...props.chatItem,
        ...props.nowSession,
        fileName: `${props.chatItem.fileName}.${props.chatItem.fileSuffix}`,
        fileUrl: props.chatItem.fileURL,
      });
    } else {
      window.api.continueDownFile({
        ...props.chatItem,
        ...props.nowSession,
        fileName: `${props.chatItem.fileName}.${props.chatItem.fileSuffix}`,
        fileUrl: props.chatItem.fileURL,
      });
    }
  }

  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};
// 预览图片、视频
const prviewChat = async (chatItem) => {
  // 检查视频文件是否存在
  const data = await window.api.checkFileExists(chatItem.localUrl);
  if (!data.exists) {
    ElMessage({
      type: "error",
      message: getI18nPath("noVideo"),
    });
    // 重置视频状态
    chatItem.fileState = 0;
    chatItem.isUpload = false;
    chatItem.percentage = 0;
    const msgContentObj = JSON.parse(chatItem.msgContent);
    msgContentObj.fileState = 0;
    msgContentObj.isUpload = false;
    msgContentObj.percentage = 0;
    updateFileToChatOrGroup({
      thirdID: props.nowSession.thirdID,
      thirdType: props.nowSession.thirdType,
      clientMsgID: chatItem.clientMsgID,
      msgContent: JSON.stringify(msgContentObj),
    });
    return;
  }

  // 使用新窗口预览视频
  window.electron.ipcRenderer.send("open-media-preview", {
    clientMsgID: chatItem.clientMsgID,
    url: chatItem.localUrl,
    type: "video",
    nowSession: JSON.parse(JSON.stringify(props.nowSession)),
    source: PREVIEW_SOURCE.CHAT,
  });
};
const imgDownloading = ref(false);
const imgDownloadFailed = ref(false);
const downloadVideoImage = async () => {
  try {
    // 从 msgContent 中解析 videoImageUrl
    const msgContentObj = JSON.parse(props.chatItem.msgContent);
    const videoImageUrl = msgContentObj.videoImageUrl;

    if (videoImageUrl) {
      console.log("开始下载视频缩略图...", videoImageUrl);
      const downloadParams = {
        messageBody: {
          videoImageUrl: videoImageUrl,
          clientMessageId: props.chatItem.clientMsgID,
        },
        chartType: props.nowSession.thirdType,
        clientTableId: props.nowSession.thirdID,
        groupId:
          props.nowSession.thirdType === 1 ? props.nowSession.thirdID : null,
        msgContent: props.chatItem.msgContent,
      };
      const msgData = {
        clientMsgID: props.nowSession.clientMsgID,
        msgContent: props.chatItem.msgContent,
      };
      imgDownloading.value = true;
      imgDownloadFailed.value = false;
      const result = await window.api.downloadVideoImage(
        downloadParams,
        msgData
      );
      if (result.success) {
        console.log("视频缩略图下载成功:", result.localUrl);
        // 更新本地状态
        props.chatItem.videoImageLocalUrl = result.localUrl;
        videoImageExists.value = true;
        imgDownloadFailed.value = false;
      } else {
        console.log("视频缩略图下载失败");
        imgDownloadFailed.value = true;
      }
    } else {
      console.log("视频缩略图URL不存在，跳过下载");
    }
  } catch (error) {
    console.error("下载视频缩略图时出错:", error);
    imgDownloadFailed.value = true;
  }
  imgDownloading.value = false;
};
// 监听 chatItem.videoImageLocalUrl 的变化
watch(
  () => props.chatItem.videoImageLocalUrl,
  async (newVal) => {
    if (newVal) {
      try {
        const result = await window.api.checkFileExists(newVal);
        videoImageExists.value = result.exists;
        setVideoImageItemWidthAndHeight();

        // 如果缩略图存在，重置下载状态
        if (result.exists) {
          imgDownloading.value = false;
        }
      } catch (error) {
        console.error("检查文件是否存在时出错:", error);
        videoImageExists.value = false;
      }
    } else {
      // 如果没有缩略图URL，也重置下载状态
      imgDownloading.value = false;
    }
  },
  { immediate: true }
);

watch(
  () => props.chatItem.isSelected,
  async (val) => {
    if (val) {
      const data = await window.api.checkFileExists(props.chatItem.localUrl);
      if (!data.exists) {
        // 重置视频状态
        props.chatItem.fileState = 0;
        props.chatItem.isUpload = false;
        props.chatItem.percentage = 0;
        const msgContentObj = JSON.parse(props.chatItem.msgContent);
        msgContentObj.fileState = 0;
        msgContentObj.isUpload = false;
        msgContentObj.percentage = 0;
        updateFileToChatOrGroup({
          thirdID: props.nowSession.thirdID,
          thirdType: props.nowSession.thirdType,
          clientMsgID: props.chatItem.clientMsgID,
          msgContent: JSON.stringify(msgContentObj),
        });
        props.chatItem.isSelected = false;
        emit("updateChatItemSelected", props.chatItem);
      }
    }
  }
);
const isVideoDownload = ref(false);
// 监听 chatItem.localUrl 的变化
watch(
  () => props.chatItem.localUrl,
  async (newVal) => {
    if (newVal) {
      const videoResult = await window.api.checkFileExists(newVal);
      isVideoDownload.value = videoResult.exists;
    }
  }
);
const videoCoverImage = computed(() => {
  return props.chatItem.videoImageLocalUrl
    ? encodeFileUrl(props.chatItem.videoImageLocalUrl)
    : "";
});
onMounted(async () => {
  setVideoImageItemWidthAndHeight();

  // 检查视频缩略图下载状态
  // try {
  //   const msgContentObj = JSON.parse(props.chatItem.msgContent);
  //   const videoImageDownloadStatus = msgContentObj.videoImageDownloadStatus;
  //   // 只有在状态为0（下载中）且缩略图不存在时才设置为下载中
  //   if (videoImageDownloadStatus == 0 && !props.chatItem.videoImageLocalUrl) {
  //     imgDownloading.value = true;
  //   } else {
  //     imgDownloading.value = false;
  //   }
  // } catch (error) {
  //   imgDownloading.value = false;
  // }

  try {
    if (props.chatItem.localUrl) {
      const videoResult = await window.api.checkFileExists(
        props.chatItem.localUrl
      );
      isVideoDownload.value = videoResult.exists;
    }
  } catch (error) {
    isVideoDownload.value = false;
  }
});
</script>
<style scoped lang="less">
.videoItem {
  width: auto;
  display: inline-block;
  min-width: 110px;
  min-height: 60px;
  max-width: 220px; // 你想要的最大宽度
  position: relative;
  height: auto;
  max-height: 220px;
  overflow: hidden;
  cursor: pointer;
  background: #ebebeb;
  border-radius: 4px 4px;
  vertical-align: bottom;

  &.videoItem-forwarded {
    // border: 2px solid #3d8af5;
    border-radius: 12px;
    padding: 12px;
  }

  .videoCoverImage {
    width: 100%;
    height: 100%;
    object-fit: contain; // 保证图片完整显示
    display: block;
    cursor: pointer;
  }
}
.videoNotDownload {
  // 视频未下载 增加一个黑色透明遮罩层
  height: 100%;
  width: 100%;
  position: relative;
  cursor: pointer !important;
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.4);
    z-index: 3;
  }

  // 当正在下载时使用白色背景
  &.downloading::before {
    background:none;
  }
}
.videoItemHasImg {
  cursor: pointer;
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 26px;
    pointer-events: none;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0));
  }
}
.videoProGress {
  cursor: pointer;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 5;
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
    border-top: 8px solid transparent; /* 上边框透明 */
    border-bottom: 8px solid transparent; /* 下边框透明 */
    border-left: 12px solid white; /* 左边框为白色，形成三角形 */
    cursor: pointer;
    transform: translate(1px);
  }
}

.icon-container {
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rotated {
  transform: rotate(180deg);
}
.noVideoImage {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff !important;
  border-radius: 12px;
  img {
    width: 37px;
    height: 37px;
  }
}
.common-icon {
  font-size: 20px;
  color: #fff;
}
.loading-icon {
  animation: loading 2s linear infinite;
}
@keyframes loading {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
