<template>
  <div class="image-video-item" @click="handleClick">
    <div class="item-preview">
      <img v-if="isHasAndExistLocalFile" :src="displayUrl" alt="" />
      <div v-else class="preview-placeholder">
        <el-icon size="32">
          <Picture color="#000" />
        </el-icon>
        <template v-if="!hideDownloadIcon">
          <img v-if="!msg.downloadStatus || msg.downloadStatus == DOWNLOAD_STATUS.SILENCE" class="download-icon"
            src="@/assets/images/upload.png" alt="" />
          <div v-if="msg.downloadStatus == DOWNLOAD_STATUS.PENDING ||
            msg.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING">
            <el-progress type="circle" :percentage="msg.progress" :show-text="false" :stroke-width="4" :width="50"
              class="progress" />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed, watch } from 'vue'
import { encodeFileUrl } from "@/common/utils";
import { DOWNLOAD_STATUS } from "../MessageTypes/index"
const { ipcRenderer } = window.electron;

const props = defineProps({
  msg: {
    type: Object,
    required: true
  },
  collectId: {
    type: [String, Number],
    required: true
  },
  canPreview: {
    type: Boolean,
    default: true
  }
})

const displayUrl = computed(() => {
  return encodeFileUrl(props.msg.localUrl)
})
const isHasAndExistLocalFile = ref(true)
const hideDownloadIcon = ref(false)
const checkLocalFileExist = async () => {
  // 外层默认是图片预览 不下载
  if (!props.canPreview) {
    hideDownloadIcon.value = true
  }
  if (props.msg.localUrl) {
    const result = await window.api.checkFileExists(props.msg.localUrl);
    if (result.exists) {
      isHasAndExistLocalFile.value = true
    } else {
      props.msg.downloadStatus = DOWNLOAD_STATUS.SILENCE
      isHasAndExistLocalFile.value = false
    }
  } else {
    props.msg.downloadStatus = DOWNLOAD_STATUS.SILENCE
    isHasAndExistLocalFile.value = false
  }
}

const handleClick = () => {
  if (!props.canPreview) {
    return
  }
  if (!isHasAndExistLocalFile.value) {
    if (props.msg.downloadStatus != DOWNLOAD_STATUS.SILENCE
    ) {
      return
    }
    downloadFile()
  } else {
    // 使用新窗口预览视频
    window.electron.ipcRenderer.send("open-media-preview", {
      module: 'collect',
      source: 'hebingMsg',
      url: props.msg.localUrl,
      type: "image",
      collectId: props.collectId,
      id: props.msg._id
    });
  }
}
const downloadFile = async () => {
  let fileName = props.msg.picName ? props.msg.picName : props.msg.originalURL.split('/').pop()
  ipcRenderer.send('startDownloadCollect', {
    type: 'hebing',
    hebingId: props.msg._id,
    collectId: props.collectId,
    fileUrl: props.msg.originalURL,
    fileName: fileName,
    updateUrlDbKey: 'localUrl',
    updateStatusDbKey: 'downloadStatus'
  })
}
watch(() => props.msg?.downloadStatus, (val) => {
  if (val == DOWNLOAD_STATUS.SILENCE || val == DOWNLOAD_STATUS.COMPLETED) {
    checkLocalFileExist()
  }
})
onMounted(async () => {
  await checkLocalFileExist()
  if (!isHasAndExistLocalFile.value) {
    downloadFile()
  }
})
</script>

<style lang="less" scoped>
.image-video-item {
  display: flex;
  flex-direction: column;
  position: relative;
  cursor: pointer;

  .item-preview {
    margin-bottom: 12px;
    position: relative;
    border-radius: 2px;
    background-color: #f5f5f5;

    img {
      max-width: 250px;
      max-height: 300px;
      width: auto;
      height: auto;
      cursor: pointer;
      object-fit: contain;
      border-radius: 4px;
    }

    .preview-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba(0, 0, 0, 0.2);
      z-index: 9;
      position: relative;
      max-width: 250px;
      max-height: 300px;
      min-height: 60px;

      .progress {
        color: #999999;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 20px;
      }

      .download-icon {
        position: absolute;
        width: 20px;
        height: 20px;
        transform: rotate(180deg);
        padding: 10px;
        border-radius: 50%;
        background-color: rgba(0, 0, 0, 0.4);
        border: 2px solid #fff;
      }
    }
  }
}
</style>