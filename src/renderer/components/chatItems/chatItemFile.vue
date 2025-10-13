<template>
  <div>
    <!-- 别人发送的文件消息 -->
    <div
      class="content-file"
      v-if="chatItem.msgBelong === 1"
      @click="handleFileClick"
      :style="{ cursor: 'pointer' }"
    >
      <div class="img-filetype">
        <img v-if="fileTypeIcon" :src="fileTypeIcon" alt="" />

        <div
          class="percentage-box"
          v-if="
            Number(chatItem.fileState) === 0 || Number(chatItem.fileState) === 2
          "
        >
          <el-progress
            type="circle"
            :width="33"
            :stroke-width="4"
            :percentage="chatItem.percentage"
            :color="colors"
            v-if="chatItem.fileState !== 1"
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
                  @click.stop="
                    multiSelect
                      ? null
                      : continueFile(chatItem.isUpload, percentage)
                  "
                />
                <img
                  src="@/assets/images/pause.png"
                  v-if="
                    chatItem.fileState == 0 && percentage > 0 && !fileLoading
                  "
                  alt=""
                  style="width: 15px; height: 15px"
                  @click.stop="
                    multiSelect ? null : pauseFile(chatItem.isUpload)
                  "
                />
                <el-icon v-if="fileLoading && percentage > 0" size="20"
                  ><Loading
                /></el-icon>
              </div>
            </template>
          </el-progress>
        </div>
      </div>
      <div class="content-file-info">
        <p class="filename" v-if="chatItem.fileName" :title="chatItem.fileName">
          {{ formatString(chatItem.fileName, 20) }}
        </p>
        <p class="filesize" v-if="Number(chatItem.fileSize) > 0">
          {{ formatBytes(Number(chatItem.fileSize)) }}
        </p>
        <p class="filesize" v-else>
          {{ chatItem.fileSize }}
        </p>
      </div>
    </div>

    <!-- 自己发送的文件消息 -->
    <div
      class="content-file"
      style="position: relative; cursor: pointer"
      v-else
      @click="handleFileClick"
    >
      <div class="img-filetype">
        <img v-if="fileTypeIcon" :src="fileTypeIcon" alt="" />

        <div
          class="percentage-box"
          v-if="
            Number(chatItem.fileState) === 0 || Number(chatItem.fileState) === 2
          "
        >
          <el-progress
            type="circle"
            :width="33"
            :stroke-width="4"
            :percentage="chatItem.percentage"
            :color="colors"
            v-if="chatItem.fileState != 1"
          >
            <template #default="{ percentage }">
              <div
                class="icon-container"
                v-if="chatItem.isUpload && percentage > 0"
              >
                <img
                  src="@/assets/images/upload.png"
                  v-if="
                    (chatItem.fileState == 0 && percentage == 0) ||
                    (chatItem.fileState == 2 && !fileLoading)
                  "
                  alt=""
                  style="width: 15px; height: 15px"
                  :class="{ rotated: !chatItem.isUpload }"
                  @click.stop="
                    multiSelect ? null : continueFile(chatItem.isUpload)
                  "
                />
                <img
                  src="@/assets/images/pause.png"
                  alt=""
                  v-if="
                    chatItem.fileState == 0 && percentage > 0 && !fileLoading
                  "
                  style="width: 15px; height: 15px"
                  @click.stop="
                    multiSelect ? null : pauseFile(chatItem.isUpload)
                  "
                />
                <el-icon v-if="fileLoading && percentage > 0" size="20"
                  ><Loading
                /></el-icon>
              </div>
              <div class="icon-container" v-else>
                <img
                  src="@/assets/images/upload.png"
                  v-if="
                    (chatItem.fileState == 0 && percentage == 0) ||
                    (chatItem.fileState == 2&& !fileLoading)
                  "
                  alt=""
                  style="width: 15px; height: 15px"
                  class="rotated"
                  @click.stop="multiSelect ? null : startFileSync(chatItem)"
                />
                <img
                  src="@/assets/images/pause.png"
                  v-if="chatItem.fileState == 0 && percentage > 0 && !fileLoading"
                  alt=""
                  style="width: 15px; height: 15px"
                  @click.stop="multiSelect ? null : pauseFileSync(chatItem)"
                />
                <el-icon v-if="fileLoading && percentage > 0" size="20"
                  ><Loading
                /></el-icon>
              </div>
            </template>
          </el-progress>
        </div>
      </div>
      <div class="content-file-info">
        <p class="filename" v-if="chatItem.fileName">
          {{ formatString(chatItem.fileName, 20) }}
        </p>
        <p class="filesize" v-if="Number(chatItem.fileSize) > 0">
          {{ formatBytes(Number(chatItem.fileSize)) }}
        </p>
        <p class="filesize" v-else>
          {{ chatItem.fileSize }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import { formatBytes, formatString } from "@/common/utils/index";
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
import { ElMessage } from "element-plus";
import useNowSession from "@/hook/useNowSeesion";
import { PROGRESS_COLORS } from "@/constants";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const emit = defineEmits(["updateChatItemSelected"]);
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

// 添加处理文件名的函数
const processFileName = (fileName, fileSuffix) => {
  if (!fileName) return "";
  // 如果文件名已经包含后缀，则直接返回文件名
  if (fileName.includes("+filePath:")) {
    fileName = fileName.split("+filePath:")[0];
  }
  if (fileName.toLowerCase().endsWith(`.${fileSuffix.toLowerCase()}`)) {
    return fileName;
  }
  // 否则添加后缀
  return `${fileName}.${fileSuffix}`;
};

// 处理文件点击事件
const handleFileClick = async () => {
  const percentage = props.chatItem.percentage ?? 0;
  if (props.multiSelect) {
    return null;
  }
  if (!online.value) {
    return ElMessage({
      type: "error",
      message: getI18nPath("noNetworkTips"),
    });
  }
  // 文件已下载 检查并打开
  if (Number(props.chatItem.fileState) === 1) {
    if (!props.chatItem.fileURL) {
      return ElMessage({
        type: "error",
        message: getI18nPath("downFailed"),
      });
    }
    // 打开文件
    const data = await window.api.checkFileExists(props.chatItem.localUrl);
    if (data.exists) {
      try {
        console.log("尝试打开文件:", props.chatItem.localUrl);
        // 直接使用 ipcRenderer.invoke，避免 preload 缓存问题
        const result = await window.electron.ipcRenderer.invoke('open-file', props.chatItem.localUrl);
        if (result.success) {
          console.log("文件打开成功");
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        console.error("打开文件失败:", error);
        ElMessage({
          type: "error",
          message: `${getI18nPath("openFileFailed")}`,
        });
        props.chatItem.fileState = 0;
        props.chatItem.isUpload = false;
        props.chatItem.percentage = 0;
        // 不重置文件状态，因为文件确实存在，只是打开失败
      }
    } else {
      ElMessage({
        type: "error",
        message: getI18nPath("noFileTips"),
      });
      props.chatItem.fileState = 0;
      props.chatItem.isUpload = false;
      props.chatItem.percentage = 0;
    }
  } else if (
    (props.chatItem.fileState == 0 && percentage == 0) ||
    (props.chatItem.fileState == 2 && !fileLoading.value)
  ) {
    continueFile(props.chatItem.isUpload, percentage);
  } else if (
    props.chatItem.fileState == 0 &&
    percentage > 0 &&
    !fileLoading.value
  ) {
    pauseFile(props.chatItem.isUpload);
  }
};

const { nowSession } = useNowSession();
const online = useOnlineStore.getterIsOnline;
const fileLoading = ref(false);
const colors = ref(PROGRESS_COLORS);
const isDownloading = ref(false);

// 文件类型图标列表
const fileTypeImages = {
  0: new URL("@/assets/images/filetype/filetype_0.png", import.meta.url).href,
  1: new URL("@/assets/images/filetype/filetype_1.png", import.meta.url).href,
  2: new URL("@/assets/images/filetype/filetype_2.png", import.meta.url).href,
  3: new URL("@/assets/images/filetype/filetype_3.png", import.meta.url).href,
  4: new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
  5: new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href,
  6: new URL("@/assets/images/filetype/filetype_6.png", import.meta.url).href,
};

// 添加文件类型图标计算属性
const fileTypeIcon = computed(() => {
  try {
    const fileType = Number(props.chatItem.fileType);
    if (fileType >= 0 && fileType <= 6) {
      return fileTypeImages[fileType];
    }
    // 默认返回5
    return fileTypeImages[5];
  } catch (error) {
    console.error("获取文件类型图标时出错:", error);
    return fileTypeImages[5];
  }
});

const downloadFileFun = async () => {
  {
    continueFile(props.chatItem.isUpload, props.chatItem.percentage);
  }
};

// 暂停下载
const pauseFile = (isUpload) => {
  if (fileLoading.value) return; // 如果正在加载，直接返回
  fileLoading.value = true; // 设置加载状态为 true
  if (isUpload) {
    window.api.pauseUploadFile({ ...props.chatItem, ...nowSession.value });
  } else {
    window.api.pauseDownFile({
      ...props.chatItem,
      ...nowSession.value,
      fileName: processFileName(
        props.chatItem.fileName,
        props.chatItem.fileSuffix
      ),
      fileUrl: props.chatItem.fileURL,
    });
  }
  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};

// 继续下载/上传
const continueFile = (isUpload, num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  if (isUpload) {
    window.api.continueUploadFile({
      ...props.chatItem,
      ...nowSession.value,
    });
  } else {
    if (num == 0) {
      window.api.startDownFile({
        ...props.chatItem,
        ...nowSession.value,
        fileName: processFileName(
          props.chatItem.fileName,
          props.chatItem.fileSuffix
        ),
        fileUrl: props.chatItem.fileURL,
      });
    } else {
      window.api.continueDownFile({
        ...props.chatItem,
        ...nowSession.value,
        fileName: processFileName(
          props.chatItem.fileName,
          props.chatItem.fileSuffix
        ),
        fileUrl: props.chatItem.fileURL,
      });
    }
  }

  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};

// 消息同步开始下载
const startFileSync = (item) => {
  window.api.startDownFile({
    ...item,
    ...nowSession.value,
    fileName: processFileName(item.fileName, item.fileSuffix),
    fileUrl: item.fileURL,
  });
};

// 消息同步暂停
const pauseFileSync = (item) => {
  window.api.pauseDownFile({
    ...item,
    ...nowSession.value,
    fileName: processFileName(item.fileName, item.fileSuffix),
    fileUrl: item.fileURL,
  });
};

// 多选时检查文件是否存在
const multiSelectCheckFileExists = async () => {
  if (Number(props.chatItem.fileState) === 1) {
    const data = await window.api.checkFileExists(props.chatItem.localUrl);
    if (!data.exists) {
      props.chatItem.fileState = 0;
      props.chatItem.isUpload = false;
      props.chatItem.percentage = 0;
      props.chatItem.isSelected = false;
      emit("updateChatItemSelected", props.chatItem);
    }
  }
};
watch(
  () => props.chatItem.isSelected,
  (val) => {
    if (val) {
      multiSelectCheckFileExists();
    }
  }
);
</script>

<style scoped lang="less">
.content-file {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  justify-content: space-between;
  z-index: 1;
  width: calc(100% + 28px);
  min-width: 200px;
  padding: 12px;
  box-sizing: border-box;
  background-color: #fff;
  margin: -14px;

  .content-file-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    margin-right: 20px;
    .filename {
      font-size: calc(var(--global-font-size) * 0.9375);
      color: #191919;
      line-height: 20px;
      margin-bottom: 10px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: break-spaces;
    }

    .filesize {
      font-size: var(--global-font-size);
      color: #b2b2b2;
    }
  }

  .img-filetype {
    width: 35px;
    height: 46px;
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
    }

    .percentage-box {
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      padding-top: 9px;
      padding-left: 1px;
      position: absolute;
      top: 0;
      left: 0;
      background-color: rgba(0, 0, 0, 0.3);

      .percentage-value {
        display: inline-block;
        width: 23px;
        font-size: calc(var(--global-font-size) * 0.75);
        color: #fff;
        text-align: center;
        line-height: 23px;
        margin-left: -30%;
      }

      .download {
        width: 23px;
        height: 23px;
        color: #b2b2b2;
        position: absolute;
        top: 17px;
        left: 6px;
        cursor: pointer;
      }
    }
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
</style>
