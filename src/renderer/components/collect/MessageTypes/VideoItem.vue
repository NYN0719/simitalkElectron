<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="image-video-item">
      <div class="item-preview">
        <div v-if="isHasAndExistVideoImage" class="video-img-box">
          <img :src="displayVideoImageUrl" class="video-img" alt="" />
          <div v-if="isHasAndExistLocalFile" class="playClass-container">
            <div class="playClass"></div>
          </div>
          <div v-else class="download-video-placeholder">
            <img
              v-if="
                !item.downloadStatus ||
                item.downloadStatus == DOWNLOAD_STATUS.SILENCE
              "
              class="download-icon"
              src="@/assets/images/play.png"
              alt=""
            />
            <div
              v-if="
                item.downloadStatus == DOWNLOAD_STATUS.PENDING ||
                item.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING ||
                item.downloadStatus == DOWNLOAD_STATUS.PAUSED
              "
              class="progress-box"
            >
              <img
                class="download"
                src="@/assets/images/play.png"
                alt=""
                v-if="item.downloadStatus == DOWNLOAD_STATUS.PAUSED"
              />
              <img
                class="pause"
                src="@/assets/images/pause.png"
                alt=""
                v-else
              />
              <el-progress
                type="circle"
                :percentage="item.progress"
                :show-text="false"
                :stroke-width="3"
                :width="40"
                class="progress"
              />
            </div>
          </div>
        </div>
        <div v-else class="preview-placeholder">
          <el-icon size="32">
            <VideoCamera color="#000" />
          </el-icon>
          <img
            v-if="item.videoImageDownloadStatus == DOWNLOAD_STATUS.SILENCE"
            class="download-icon"
            src="@/assets/images/play.png"
            alt=""
          />
          <div
            v-if="
              !item.videoImageDownloadStatus ||
              item.videoImageDownloadStatus == DOWNLOAD_STATUS.PENDING ||
              item.videoImageDownloadStatus == DOWNLOAD_STATUS.DOWNLOADING
            "
            class="img-progress-box"
          >
            <el-progress
              type="circle"
              :percentage="item.progress"
              :show-text="false"
              :stroke-width="3"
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
import { computed, onMounted, watch, ref, inject } from "vue";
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

const displayVideoImageUrl = computed(() => {
  return encodeFileUrl(props.item.videoImageLocalUrl);
});
const handleClick = () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};

const openCollectItem = async() =>{
   if (!isHasAndExistVideoImage.value) {
    downloadVideoImage();
  } else {
    if (!isHasAndExistLocalFile.value) {
      downloadVideo();
    } else {
      window.electron.ipcRenderer.send("open-media-preview", {
        module: "collect",
        url: props.item.localUrl,
        type: "video",
        collectId: props.item.id,
        id: props.item.id,
      });
    }
  }
};

const downloadVideoImage = () => {
  if (props.item.videoImageDownloadStatus != DOWNLOAD_STATUS.SILENCE) {
    return;
  }
  let fileName = props.item.linkIconUrl.split("/").pop();
  ipcRenderer.send("startDownloadCollect", {
    collectId: props.item.id,
    fileUrl: props.item.linkIconUrl,
    fileName: fileName,
    updateStatusDbKey: "videoImageDownloadStatus",
    updateUrlDbKey: "videoImageLocalUrl",
  });
};
const downloadVideo = () => {
  if (
    props.item.downloadStatus == DOWNLOAD_STATUS.PENDING ||
    props.item.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING
  ) {
    ipcRenderer.send("pauseDownloadCollect", {
      collectId: props.item.id,
      updateStatusDbKey: "downloadStatus",
    });
    return;
  }
  let fileName = props.item.fileName
    ? props.item.fileName
    : props.item.oriFileUrl.split("/").pop();
  ipcRenderer.send("startDownloadCollect", {
    collectId: props.item.id,
    fileUrl: props.item.oriFileUrl,
    fileName: fileName,
    updateStatusDbKey: "downloadStatus",
    updateUrlDbKey: "localUrl",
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
watch(
  () => props.item.videoImageDownloadStatus,
  (val) => {
    if (val == DOWNLOAD_STATUS.COMPLETED) {
      checkVideoImageExist();
    }
  }
);
const isHasAndExistVideoImage = ref(true);
const checkVideoImageExist = async () => {
  if (props.item.videoImageLocalUrl) {
    const result = await window.api.checkFileExists(
      props.item.videoImageLocalUrl
    );
    isHasAndExistVideoImage.value = result.exists;
  } else {
    isHasAndExistVideoImage.value = false;
  }
};
const isHasAndExistLocalFile = ref(true);
const checkLocalFileExist = async () => {
  if (props.item.localUrl) {
    const result = await window.api.checkFileExists(props.item.localUrl);
    isHasAndExistLocalFile.value = result.exists;
  } else {
    isHasAndExistLocalFile.value = false;
  }
};
onMounted(async () => {
  await checkVideoImageExist();
  checkLocalFileExist();
  if (!isHasAndExistVideoImage.value) {
    props.item.videoImageDownloadStatus = DOWNLOAD_STATUS.SILENCE;
    downloadVideoImage();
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

  .item-preview {
    width: 100px;
    height: 100px;
    border-radius: 2px;
    overflow: hidden;
    margin-bottom: 12px;
    position: relative;
    background-color: #f5f5f5;
    .video-img-box {
      width: 100%;
      height: 100%;
      position: relative;
      .download-video-placeholder {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: rgba(0, 0, 0, 0.2);
        z-index: 9;
        .download-icon {
          position: absolute;
          width: 20px;
          height: 20px;
          padding: 8px;
          border-radius: 50%;
          background-color: rgba(0, 0, 0, 0.4);
          border: 2px solid #fff;
        }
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
    }
    .video-img {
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
      .download-icon {
        position: absolute;
        width: 20px;
        height: 20px;
        padding: 14px;
        border-radius: 50%;
        background-color: rgba(0, 0, 0, 0.4);
        border: 2px solid #fff;
      }
      .img-progress-box {
        position: absolute;
      }
    }
    .progress-box {
      position: relative;
      .progress {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
      .pause {
        width: 18px;
        height: 18px;
      }
      .download {
        border: 0;
        width: 18px;
        height: 18px;
      }
    }
  }
}
</style>
