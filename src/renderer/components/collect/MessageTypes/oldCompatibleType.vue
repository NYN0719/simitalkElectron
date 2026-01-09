<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="file-item">
      <div class="item-content">
        <div class="item-title">{{ item.fileName }}</div>
        <p class="file-size">{{item.fileSizeStr || itemformatBytes(Number(item.fileSize)) }}</p>
      </div>

      <div class="item-right">
        <div class="item-icon">
          <img v-if="fileTypeIcon" :src="fileTypeIcon" alt="" />
          <div class="download-icon-box" v-if="!isHasAndExistLocalFile">
            <img
              class="download"
              src="@/assets/images/upload.png"
              alt=""
              v-if="
                !item.downloadStatus ||
                item.downloadStatus == DOWNLOAD_STATUS.SILENCE
              "
            />

            <div
              class="progress-box"
              v-if="
                item.downloadStatus == DOWNLOAD_STATUS.PENDING ||
                item.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING ||
                item.downloadStatus == DOWNLOAD_STATUS.PAUSED
              "
            >
              <img
                class="download"
                src="@/assets/images/upload.png"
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
                :stroke-width="2"
                :width="32"
                class="progress"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </CollectCard>
</template>

<script setup>
import { computed, onMounted, watch, ref, inject } from "vue";
import { DOWNLOAD_STATUS } from "./index";
import CollectCard from "../collectCard.vue";
import { formatBytes } from "@/common/utils/index";
import { getFileTypeImagesByUrl } from "@/common/utils/file";
const { ipcRenderer } = window.electron;
// 添加文件类型图标计算属性
const fileTypeIcon = computed(() => {
  // 替换掉文件名中的_$outside$_
  const url = props.item?.oriFileUrl?.replace(/_\$outside\$\_/, '');
  return getFileTypeImagesByUrl(url);
});
const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

// 接收来自父组件的 multiSelectShow
const multiSelectShow = inject("multiSelectShow", ref(false));
const source = inject("source", ref('collect'));

const isHasAndExistLocalFile = ref(true);
const handleClick = async () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value&&source.value==='collect') {
    return;
  }

  if (!isHasAndExistLocalFile.value) {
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
      updateUrlDbKey: "localUrl",
      updateStatusDbKey: "downloadStatus",
    });
  } else {
    const result = await window.electron.ipcRenderer.invoke(
      "open-file",
      props.item.localUrl
    );
    if (result.success) {
      console.log("文件打开成功");
    } else {
      throw new Error(result.error);
    }
  }
};
const checkLocalFileExist = async () => {
  if (props.item.localUrl) {
    const result = await window.api.checkFileExists(props.item.localUrl);
    isHasAndExistLocalFile.value = result.exists;
  } else {
    isHasAndExistLocalFile.value = false;
  }
};
watch(
  () => props.item.downloadStatus,
  (val) => {
    if (val == DOWNLOAD_STATUS.COMPLETED) {
      checkLocalFileExist();
    }
  }
);
onMounted(() => {
  checkLocalFileExist();
});
defineExpose({
  handleClick,
});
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
      word-break: break-all;
      text-overflow: ellipsis;
      white-space: pre-wrap;
      width: 100%;
      max-width: calc(100% - 60px); /* 为右侧图标留出空间 */
    }
    .file-size {
      font-size: 14px;
      color: #999999;
      margin-top: 10px;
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
      border-radius: 8px;
      position: relative;
      img {
        width: 50px;
      }
      .download-icon-box {
        position: absolute;
        width: 100%;
        height: 100%;
        padding: 6px;
        border-radius: 8px;
        z-index: 9;
        display: flex;
        align-items: center;
        justify-content: center;

        .download {
          width: 15px;
          height: 15px;
          transform: rotate(180deg);
          padding: 5px;
          border-radius: 50%;
          background-color: rgba(0, 0, 0, 0.4);
          border: 2px solid #fff;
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
            width: 15px;
            height: 15px;
          }
          .download {
            border: 0;
          }
        }
      }
    }
  }
}
</style>
