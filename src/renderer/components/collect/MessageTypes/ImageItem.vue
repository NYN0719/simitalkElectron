<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="image-video-item">
      <div class="item-preview">
        <img v-if="isHasAndExistLocalFile" :src="displayUrl" alt="" />
        <div v-else class="preview-placeholder">
          <el-icon size="32">
            <!-- <Picture color="#000" /> -->
          </el-icon>
          <!-- <img
            v-if="
              !item.downloadStatus ||
              item.downloadStatus == DOWNLOAD_STATUS.SILENCE
            "
            class="download-icon"
            src="@/assets/images/upload.png"
            alt=""
          /> -->
          <div
            v-if="
              item.downloadStatus == DOWNLOAD_STATUS.PENDING ||
              item.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING
            "
          >
            <el-progress
              type="circle"
              :percentage="item.progress"
              :show-text="false"
              :stroke-width="4"
              :width="50"
              class="progress"
            />
          </div>
        </div>
      </div>
    </div>
  </CollectCard>
</template>

<script setup>
import { onMounted, ref, computed, watch, inject } from "vue";
import { encodeFileUrl } from "@/common/utils";
import { DOWNLOAD_STATUS } from "./index";
import CollectCard from "../collectCard.vue";
const { ipcRenderer } = window.electron;

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

// 接收来自父组件的 multiSelectShow
const multiSelectShow = inject("multiSelectShow", ref(false));

const displayUrl = computed(() => {
  return encodeFileUrl(props.item.localUrl);
});
const isHasAndExistLocalFile = ref(false);
const checkLocalFileExist = async () => {
  if (props.item.localUrl) {
    const result = await window.api.checkFileExists(props.item.localUrl);
    if (result.exists) {
      isHasAndExistLocalFile.value = true;
    } else {
      props.item.downloadStatus = DOWNLOAD_STATUS.SILENCE;
      isHasAndExistLocalFile.value = false;
    }
  } else {
    props.item.downloadStatus = DOWNLOAD_STATUS.SILENCE;
    isHasAndExistLocalFile.value = false;
    
  }
};

const handleClick = () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};
const openCollectItem = () => {
  if (!isHasAndExistLocalFile.value) {
    if (props.item.downloadStatus != DOWNLOAD_STATUS.SILENCE) {
      return;
    }
    startDownFile();
  } else {
    // 使用新窗口预览视频
    window.electron.ipcRenderer.send("open-media-preview", {
      module: "collect",
      url: props.item.localUrl,
      type: "image",
      collectId: props.item.id,
      id: props.item.id,
    });
  }};

const startDownFile = async () => {
  let fileName = props.item.fileName
    ? props.item.fileName
    : props.item.oriFileUrl.split("/").pop();
  ipcRenderer.send("startDownloadCollect", {
    collectId: props.item.id,
    fileUrl: props.item.oriFileUrl,
    fileName: fileName,
    updateUrlDbKey: "localUrl",
    updateStatusDbKey: "downloadStatus",
  });
};
watch(
  () => props.item.downloadStatus,
  (val) => {
    if (val == DOWNLOAD_STATUS.COMPLETED) {
      checkLocalFileExist();
    }
  }
);
onMounted(async () => {
 await checkLocalFileExist();
  if (!isHasAndExistLocalFile.value) {
    props.item.downloadStatus = DOWNLOAD_STATUS.SILENCE;
    startDownFile();
  }
});
defineExpose({
  openCollectItem,
});
</script>

<style lang="less" scoped>
.image-video-item {
  display: flex;
  flex-direction: column;
  position: relative;
  cursor: pointer;
  .item-preview {
    width: 100px;
    height: 100px;
    overflow: hidden;
    margin-bottom: 12px;
    position: relative;
    border-radius: 2px;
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
      background-color: rgba(0, 0, 0, 0.2);
      z-index: 9;
      position: relative;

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
        padding: 10px;
        border-radius: 50%;
        background-color: rgba(0, 0, 0, 0.4);
        border: 2px solid #fff;
      }
    }
  }
}
</style>
