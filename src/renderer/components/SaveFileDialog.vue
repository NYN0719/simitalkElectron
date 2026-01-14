<template>
  <div>
    <el-dialog
      :model-value="visible"
      :title="getI18nPath('title')"
      width="400px"
      @close="handleClose"
    >
      <div class="center">{{ getI18nPath('saveTips') }}</div>
      <div class="center">{{ getI18nPath('noSaveTips') }}</div>
      <div v-if="filteredFiles.length">
        <ul class="file-list">
          <li v-for="(fileItem, index) in filteredFiles" :key="index">
            <img
              :src="getFileTypeIcon(fileItem?.name || '')"
              alt=""
              class="file-icon"
              v-if="fileItem && fileItem.name"
            />
            <p>
              <span class="file-name">{{
                fileItem && fileItem.name
                  ? formatString(fileItem.name, 28)
                  : getI18nPath('fileOne')
              }}</span>
              <span class="file-size">{{ getFileSize(fileItem) }}</span>
            </p>
          </li>
        </ul>
      </div>
      <template #footer>
        <el-button
          type="primary"
          @click="handleSave"
          v-if="filteredFiles.length > 0"
          >{{ getI18nPath('confirm') }}</el-button
        >
        <el-button type="primary" @click="handleClose" v-else
          >{{ getI18nPath('know') }}</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from "vue";
import { MESSAGE_TYPE } from "@/constants";
import { useChatStore } from "@/store/pinia";
const { ipcRenderer } = window.electron;
import { createMessage } from "@/common/plugins/globalMessage";
import useFile from "@/hook/useFile";
import { formatBytes, formatString } from "@/common/utils";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { getFileType } = useFile();
const chatStore = useChatStore();
const props = defineProps({
  visible: Boolean,
  files: {
    type: Array,
    default: () => [],
  },
});
const emit = defineEmits(["update:visible", "saved"]);

// 只保留图片/视频/文件类型
const filteredFiles = ref([]);
const getFilteredFiles = async () => {
  const saveTypes = [MESSAGE_TYPE.FILE, MESSAGE_TYPE.VIDEO, MESSAGE_TYPE.IMAGE];
  const list = props.files.filter((item) => saveTypes.includes(item.msgType));
  filteredFiles.value = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    let name = "";
    let size = "";
    let type = "";
    let computeFileSize = 0;
    if (item.msgType === MESSAGE_TYPE.FILE) {
      name = item.fileName;
      size = item.fileSize;
      type = item.fileType;
      computeFileSize = item.fileSize;
    } else if (item.msgType === MESSAGE_TYPE.VIDEO) {
      const localUrl = item.localUrl;
      const baseName = await window.api.getFileBaseName(localUrl);
      name = baseName;
      size = item.fileSize;
      if(isNaN(item.fileSize)){
        computeFileSize = item.fileSize;
      }
      type = item.fileType;
    } else if (item.msgType === MESSAGE_TYPE.IMAGE) {
      const localUrl = item.localUrl;
      // 图片没有大小 根据localUrl获取大小,同步获取
      let imageSize = await window.api.getFileSize(localUrl);
      const baseName = await window.api.getFileBaseName(localUrl);
      name = baseName;
      size = imageSize;
      type = 0;
    }
    filteredFiles.value.push({
      ...item,
      name,
      size,
      type,
      computeFileSize,
    });
  }
};

function getFileSize(fileItem) {
  const { computeFileSize, size } = fileItem;
  if (computeFileSize) {
    return computeFileSize;
  }
  if (size) {
    return formatBytes(size);
  }
  return "1mb";
}

function handleClose() {
  emit("update:visible", false);
}
const getFileTypeIcon = (fileName) => {
  const fileType = getFileType(fileName);
  try {
    return new URL(
      `../assets/images/filetype/filetype_${fileType}.png`,
      import.meta.url
    ).href;
  } catch (e) {
    return new URL(
      "../assets/images/filetype/filetype_5.png",
      import.meta.url
    ).href;
  }
};
async function handleSave() {
  try {
    const fileList = JSON.parse(JSON.stringify(filteredFiles.value));
    const result = await window.api.saveBatchFileToComputer(fileList);
    if (!result || result.success !== false) {
      // 默认视为成功关闭，避免遗漏关闭事件导致弹框悬停
      createMessage(getI18nPath('saveSuccess'));
      handleClose();
      chatStore.setMultiSelect(false);
      emit("saved");
    }
  } catch (e) {
    console.log(e);
  }
}

onMounted(async () => {
  await getFilteredFiles();
  ipcRenderer.removeAllListeners("save-file-result");
  ipcRenderer.on("save-file-result", (event, result) => {
    console.log(result);
    if (result.success) {
      createMessage(getI18nPath('saveSuccess'));
      handleClose();
      chatStore.setMultiSelect(false);
    } else {
      if(result.message){
        createMessage(result.message);
      }
    }
  });
});
onUnmounted(() => {
  ipcRenderer.removeAllListeners("save-file-result");
});

watch(
  () => props.visible,
  (val) => {
    if (val) {
      getFilteredFiles();
    }
  }
);
</script>

<style scoped>
.center {
  margin: 15px 0;
  color: #666;
  text-align: center;
}
.file-list {
  width: calc(100% - 40px);
  height: 280px;
  overflow-y: scroll;
  box-sizing: border-box;
  padding: 10px 10px 0;
  overflow-x: scroll;
  margin: 0 auto;
  li {
    display: flex;
    align-items: center;
    width: 100%;
    margin-bottom: 10px;
    .file-icon {
      width: 35px;
      height: 46px;
    }
    p {
      display: flex;
      flex-direction: column;
      margin-left: 10px;
      width: calc(100% - 45px);
      .file-name {
        width: 100%;
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 0.9375);
        color: #191919;
        margin-bottom: 7px;
        overflow: hidden;
        text-overflow: ellipsis;
        padding-bottom: 2px;
      }
      .file-size {
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 0.9375);
        color: #b2b2b2;
      }
    }
  }
}
</style>
