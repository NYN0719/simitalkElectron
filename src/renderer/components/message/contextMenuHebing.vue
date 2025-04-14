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
      复制
    </div>
    <div
      class="menu-item"
      @click="handleSave"
      v-if="[1, 5, 13].includes(currentContextContent?.messageType)"
    >
      另存为
    </div>
    <!-- <div class="menu-item" @click="handleShowInFolder" v-if="[5,13].includes(currentContextContent?.messageType)">在文件夹中显示</div> -->
  </div>
</template>

<script setup>
import { ref } from "vue";
import { ElMessage } from "element-plus";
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
      ElMessage.success("复制成功");
      hide();
    })
    .catch(() => {
      ElMessage.error("复制失败");
    });
};

const handleSave = async () => {
  const { messageType, msgContentJson } = props.currentContextContent;
  console.log('msgContentJson', msgContentJson);
  hide();
  if ((messageType == 5 || messageType == 13 )&& msgContentJson.fileState !== 1) {
    ElMessage.error("请下载后在另存");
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
    const { localUrl } = props.currentContextContent.msgContentJson;
    fileName = localUrl.substring(localUrl.lastIndexOf("/") + 1);
    ipcRenderer.send("save-file", localUrl, fileName);
  }

  // 添加保存结果监听
  ipcRenderer.once("save-file-response", (event, response) => {
    if (response.success) {
      ElMessage.success("保存成功");
    } else {
      ElMessage.error(response.error || "保存失败");
    }
    hide();
  });
};
const handleShowInFolder = () => {
  const { msgContentJson } = props.currentContextContent;
  if (msgContentJson.localUrl) {
    ipcRenderer.send("open-file-location", msgContentJson.localUrl);
  } else {
    ElMessage.error("请下载后在打开");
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
