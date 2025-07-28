<template>
  <div
    v-if="showMenu"
    class="context-menu"
    :style="menuPosition"
    @click="handleMenuClick"
  >
    <div
      class="menu-item"
      @click="handleCopy"
      v-if="currentContextContent?.messageType === 0"
    >
      {{ getI18nPath('copy') }}
    </div>
    <div
      class="menu-item"
      @click="handleSave"
      v-if="[1, 5, 13].includes(currentContextContent?.messageType)"
    >
      {{ getI18nPath('save') }}
    </div>
    <!-- <div class="menu-item" @click="handleShowInFolder" v-if="[5,13].includes(currentContextContent?.messageType)">在文件夹中显示</div> -->
  </div>
</template>

<script setup>
import { ref } from "vue";
import { ElMessage } from "element-plus";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
const props = defineProps({
  currentContextContent: {
    type: Object,
    default: () => ({}),
  },
  selectedText: {
    type: String,
    default: "",
  },
});
const showMenu = ref(false);
const menuPosition = ref({
  top: "0px",
  left: "0px",
});

const show = (x, y) => {
  showMenu.value = true;
  menuPosition.value = {
    top: `${y}px`,
    left: `${x}px`,
  };
};

const hide = () => {
  showMenu.value = false;
};

const handleCopy = () => {
  const textToCopy =
    props.selectedText || props.currentContextContent?.text || "";
  navigator.clipboard
    .writeText(textToCopy)
    .then(() => {
      ElMessage.success(getI18nPath('copySuccess'));
      hide();
    })
    .catch(() => {
      ElMessage.error(getI18nPath('copyFailed'));
    });
};

const handleSave = async () => {
  const { messageType, msgContentJson } = props.currentContextContent;
  console.log('msgContentJson', msgContentJson);
  hide();
  if ((messageType == 5 || messageType == 13 )&& msgContentJson.fileState !== 1) {
    ElMessage.error(getI18nPath('downSave'));
    hide();
    return;
  }
  ipcRenderer.removeAllListeners("save-file-response");
  if (messageType == 1) {
    let fileName = "";
    const { localUrl, picSuffix } = props.currentContextContent;
    fileName = localUrl.substring(localUrl.lastIndexOf("/") + 1);
    ipcRenderer.send("save-file", localUrl, fileName || `image.${picSuffix}`);
  } else if (messageType == 5 || messageType == 13) {
    let fileName = "";
    const { localUrl, fileSuffix } = props.currentContextContent.msgContentJson;
    fileName = localUrl.substring(localUrl.lastIndexOf("/") + 1);
    
    // 如果是视频文件且文件名没有后缀，添加后缀
    if (messageType == 13 && fileSuffix && !fileName.includes('.')) {
      fileName = `${fileName}.${fileSuffix}`;
    } else if (messageType == 13 && fileSuffix && !fileName.endsWith(`.${fileSuffix}`)) {
      // 如果文件名有后缀但不是正确的后缀，替换为正确的后缀
      const lastDotIndex = fileName.lastIndexOf('.');
      if (lastDotIndex > 0) {
        fileName = fileName.substring(0, lastDotIndex) + `.${fileSuffix}`;
      } else {
        fileName = `${fileName}.${fileSuffix}`;
      }
    }
    
    ipcRenderer.send("save-file", localUrl, fileName);
  }

  // 添加保存结果监听
  ipcRenderer.once("save-file-response", (event, response) => {
    if (response.success) {
      ElMessage.success(getI18nPath('saveSuccess'));
    } else {
      ElMessage.error(response.error || getI18nPath('saveFailed'));
    }
    hide();
  });
};
const handleShowInFolder = () => {
  const { msgContentJson } = props.currentContextContent;
  if (msgContentJson.localUrl) {
    ipcRenderer.send("open-file-location", msgContentJson.localUrl);
  } else {
    ElMessage.error(getI18nPath('downOpen'));
  }
};

const handleMenuClick = (event) => {
  event.stopPropagation(); // 阻止事件冒泡
};

defineExpose({
  show,
  hide,
});
</script>

<style scoped lang="less">
.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;

  .menu-item {
    padding: 8px 16px;
    cursor: pointer;

    &:hover {
      border-radius: 8px;
      background-color: #f5f7fa;
    }
  }
}
</style>
