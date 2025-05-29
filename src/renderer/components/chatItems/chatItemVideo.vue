<template>
  <div class="videoItem" @click="handleVideoClick">
    <img
      v-if="
        !chatItem.isUpload &&
        (chatItem.videoImageLocalUrl || chatItem.videoImageUrl) &&
        !videoExists &&
        !isLoading
      "
      @error="
        () =>
          handleQuoteVideoImageError(
            chatItem.videoImageLocalUrl || chatItem.videoImageUrl
          )
      "
      @load="handleVideoImageLoad"
      :src="`file://${chatItem.videoImageLocalUrl || chatItem.videoImageUrl}`"
      style="width: 100%; height: 100%"
    />
    <div
      v-else-if="videoExists"
      style="
        width: 200px;
        height: 300px;
        background: #ebebeb;
        display: flex;
        align-items: center;
        justify-content: center;
      "
    ></div>
    <div
      class="imgEmpty"
      v-if="
        !chatItem.isUpload &&
        !chatItem.videoImageLocalUrl &&
        !chatItem.videoImageUrl
      "
    ></div>
    <video
      v-if="chatItem.isUpload && chatItem.localUrl"
      :src="`file://${chatItem.localUrl}`"
      :id="`video_${chatItem.clientMsgID}`"
      style="width: 100%; height: 100%"
    ></video>
    <canvas
      :id="`canvas_${chatItem.clientMsgID}`"
      ref="canvas"
      width="320"
      height="240"
      style="display: none"
      v-if="chatItem.isUpload"
    ></canvas>
    <!-- 移除原有的点击事件，保留样式 -->
    <div class="playClass" v-if="chatItem.fileState == 1"></div>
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
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from "vue";
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import { useChatStore } from "@/store/pinia";
import { PROGRESS_COLORS } from "@/constants";
import { ElMessage } from "element-plus";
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
});

const emit = defineEmits(['updateChatItemSelected'])
const handleVideoClick = () => {
  if (props.multiSelect) {
    return null;
  }

  if (props.chatItem.fileState == 1) {
    return prviewChat(props.chatItem);
  } else if (
    (props.chatItem.fileState == 0 && props.chatItem.percentage == 0) ||
    props.chatItem.fileState == 2
  ) {
    return continueFile(props.chatItem.isUpload, props.chatItem.percentage);
  } else if (props.chatItem.fileState == 0 && props.chatItem.percentage > 0) {
    return pauseFile(props.chatItem.isUpload);
  }

  return null;
};

const colors = ref(PROGRESS_COLORS);
// 视频
const handleQuoteVideoImageError = async (videoImageLocalUrl) => {
  isLoading.value = true;
  try {
    const urlToCheck = videoImageLocalUrl;
    const result = await window.api.checkFileExists(urlToCheck);

    if (!result.exists) {
      videoExists.value = true;
      console.log("文件不存在");
    } else {
      videoExists.value = false;
    }
  } catch (error) {
    videoExists.value = true;
    console.error("检查文件是否存在时出错:", error);
  } finally {
    isLoading.value = false;
  }
};
const isLoading = ref(true);
const videoExists = ref(false);
// 添加图片加载成功的处理函数
const handleVideoImageLoad = () => {
  videoExists.value = false;
  isLoading.value = false;
};

// 暂停下载
const fileLoading = ref(false);
const pauseFile = (isUpload) => {
  if (fileLoading.value) return; // 如果正在加载，直接返回
  fileLoading.value = true; // 设置加载状态为 true
  if (isUpload) {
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
const continueFile = (isUpload, num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  if (isUpload) {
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
  chatStore.chatPrviewObj = {};
  // 检查视频文件是否存在
  const data = await window.api.checkFileExists(chatItem.localUrl);
  console.log(data);
  if (!data.exists) {
    ElMessage({
      type: "error",
      message: "视频文件不存在,请重新下载",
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

  chatStore.setPrivewChat(chatItem);
};
// 监听 chatItem.videoImageLocalUrl 的变化
watch(
  () => props.chatItem.videoImageLocalUrl,
  async (newVal) => {
    if (newVal && props.chatItem.msgType === 13 && !props.chatItem.isUpload) {
      isLoading.value = true;
      try {
        const result = await window.api.checkFileExists(newVal);
        videoExists.value = !result.exists;
      } catch (error) {
        console.error("检查文件是否存在时出错:", error);
        videoExists.value = true;
      } finally {
        isLoading.value = false;
      }
    }
  },
  { immediate: true }
);

onMounted(async () => {
  if (!props.chatItem.isUpload) {
    const urlToCheck =
      props.chatItem.videoImageLocalUrl || props.chatItem.videoImageUrl;
    if (urlToCheck) {
      isLoading.value = true;
      try {
        const result = await window.api.checkFileExists(urlToCheck);
        videoExists.value = !result.exists;
      } catch (error) {
        console.error("检查文件是否存在时出错:", error);
        videoExists.value = true;
      } finally {
        isLoading.value = false;
      }
    }
  }
});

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
        emit('updateChatItemSelected', props.chatItem)
      }
    }
  }
);
</script>
<style scoped lang="less">
.videoItem {
  width: 110px;
  // height: 200px;
  position: relative;
  max-height: 180px;
  overflow: hidden;
  cursor: pointer;
  background: #ebebeb;
}
.videoProGress {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.playClass {
  width: 0;
  height: 0;
  border-top: 10px solid transparent; /* 上边框透明 */
  border-bottom: 10px solid transparent; /* 下边框透明 */
  border-left: 15px solid white; /* 左边框为白色，形成三角形 */
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
}

.icon-container {
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.imgEmpty {
  width: 200px;
  height: 200px;
  background: #cccccc;
}
.rotated {
  transform: rotate(180deg);
}
</style>
