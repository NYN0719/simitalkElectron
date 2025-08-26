<template>
  <div class="update-notification">
    <el-dialog
      class="update-dialog-contain"
      :model-value="visible"
      title=" "
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="!chatStore.versionInfo?.forciblyUpdate"
      :before-close="handleClose"
      style="border-radius: 10px; width: 500px; padding: 20px 30px"
      :append-to-body="true"
    >
      <div class="content_logo">
        <img src="@/assets/images/checkLogo.png" alt="" />
      </div>
      <div class="updatetitle">{{ getI18nPath("newVersion") }}</div>
      <div class="updatedec">v{{ chatStore.versionInfo?.version }}</div>
      <div class="updatetitle updateCOntentTtitle" style="text-align: left">
        {{ getI18nPath("updateContent") }}
      </div>
      <div class="updateContent">
        <div class="formatted-content" v-html="formattedUpdateInfo"></div>
      </div>
      <div v-if="status == 'downloading'" class="download-progress">
        <el-progress
          :percentage="downloadProgress"
          :format="format"
        ></el-progress>
        <div class="progress-text">{{ getI18nPath("loadingTips") }}</div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button
            type="default"
            @click="cancle"
            :disabled="status === 'downloading'"
            class="btn-default"
            v-if="!chatStore.versionInfo?.forciblyUpdate"
            >{{ getI18nPath("loadingWait") }}</el-button
          >
          <el-button
            type="primary"
            @click="nowUpdate"
            class="btn-default"
            :disabled="status === 'downloading'"
          >
            {{
              status === "downloaded"
                ? getI18nPath("nowInstall")
                : getI18nPath("nowUpdate")
            }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

// 格式化更新信息，每行行首添加加粗加大的 · 符号
const formattedUpdateInfo = computed(() => {
  const updateInfo = chatStore.versionInfo?.updateInfo;
  if (!updateInfo) return "";

  return updateInfo
    .split("\n")
    .map((line) =>
      line.trim()
        ? `<span style="font-weight: bold; font-size: 1.2em; vertical-align: middle; display: inline-block; line-height: 1;">·</span> ${line}`
        : line
    )
    .join("\n");
});

// 添加防抖函数
const debounce = (fn, delay) => {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
};

// 防抖处理的消息提示
const showMessage = debounce((type, message) => {
  ElMessage[type](message);
}, 300);
const emit = defineEmits(["update-later"]);
const chatStore = useChatStore();
const visible = ref(false);
const { ipcRenderer } = window.electron;
// import moment from "moment";
// 添加状态和下载进度变量
const status = ref("");
const downloadProgress = ref(0);
const errorMessage = ref("");

onMounted(() => {
  // 移除可能存在的旧监听器
  ipcRenderer.removeAllListeners("update-downloaded");
  ipcRenderer.removeAllListeners("download-progress");
  ipcRenderer.removeAllListeners("update-error");

  // 重新添加事件监听器
  ipcRenderer.on("update-downloaded", (event, data) => {
    status.value = "downloaded";
    downloadedFilePath.value = data?.filePath;
    console.log("已保存下载文件路径:", downloadedFilePath.value);
    showMessage("success", getI18nPath("loadingSuccessTips"));
    downloadProgress.value = 100;
  });
  ipcRenderer.on("update-error", (event, error) => {
    if (status.value !== "error") {
      status.value = "error";
      errorMessage.value = error.message || getI18nPath("error");
      showMessage("error", `更新失败: ${errorMessage.value}`);
    }
  });

  // 修改下载进度事件监听器
  ipcRenderer.on("download-progress", (event, progressObj) => {
    if (progressObj && typeof progressObj.percent === "number") {
      const newProgress = Math.floor(progressObj.percent);
      if (newProgress !== downloadProgress.value) {
        downloadProgress.value = newProgress;
        if (progressObj.error) {
          showMessage("error", `下载出错: ${progressObj.error}`);
          status.value = "error";
        }
      }
    } else {
      console.error("无效的进度对象:", progressObj);
      showMessage("warning", getI18nPath("nullSchedule"));
    }
  });
});

// 添加当前日期的计算属性
// const currentDate = computed(() => {
//   return moment().format("YYYY年MM月DD日");
// });

// 格式化进度条显示
const format = (percentage) => {
  return `${percentage}%`;
};

watch(
  () => chatStore.versionInfo?.show,
  (newValue) => {
    if (newValue) {
      visible.value = true;
      status.value = "available";
    }
  },
  { immediate: true }
);

const cancle = () => {
  visible.value = false;
  chatStore.setVersionInfo({
    show: false,
  });
  // 清除下载的文件
  ipcRenderer.send("clear-downloaded-file");

  // 重置下载状态
  status.value = "";
  downloadProgress.value = 0;
  updateDownloadedNotified = false;

  // 发送事件通知父组件可以继续进入应用
  emit("update-later");
};
const systemInfo = ref({});
const getObjInfo = async () => {
  try {
    systemInfo.value = await ipcRenderer.invoke("get-system-info");
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
};
getObjInfo();

// 实现立即更新功能
const nowUpdate = async () => {
  if (status.value === "available" || status.value === "error") {
    // 完全重置下载状态
    status.value = "downloading";
    downloadProgress.value = 0;
    errorMessage.value = "";
    updateDownloadedNotified = false;

    // 获取最新下载URL
    let downloadUrl = "";
    // 检查系统架构
    if (systemInfo.value && systemInfo.value.osName) {
      if (systemInfo.value.osName === "macOS") {
        if (systemInfo.value.architecture === "arm64") {
          // M芯片 Mac
          downloadUrl = chatStore.versionInfo?.macArmUpgradeUrl;
        } else {
          // Intel芯片 Mac (包括 x64, x86_64 等)
          downloadUrl = chatStore.versionInfo?.macIntelUpgradeUrl;
        }
      } else if (systemInfo.value.osName === "Windows") {
        downloadUrl = chatStore.versionInfo?.pcUpgradeUrl;
      } else if (systemInfo.value.osName === "Linux") {
        downloadUrl = chatStore.versionInfo?.linuxUpgradeUrl;
      }
    }
    // 强制清理残留文件并启动新下载
    ipcRenderer.send("clear-downloaded-file");
    setTimeout(() => {
      ipcRenderer.send("download-update", downloadUrl);
    }, 300); // 添加延迟确保清理完成
  } else if (status.value === "downloaded") {
    try {
      const result = await ipcRenderer.invoke(
        "open-file",
        downloadedFilePath.value
      );
      if (!result.success) {
        showMessage("error", `打开安装文件失败: ${result.error}`);
      }
    } catch (error) {
      showMessage("error", `打开安装文件失败: ${error.message}`);
    }
    // 安装更新并重启应用
    // ipcRenderer.send("open-downloaded-file");
    // if (downloadedFilePath.value) {
    //   ipcRenderer.send("open-downloaded-file", downloadedFilePath.value);
    // } else {
    //   showMessage("error", "找不到安装文件，请重新下载");
    //   status.value = "available"; // 重置状态允许重新下载
    // }
    return;
  }
};

// 检查更新
const checkForUpdate = () => {
  status.value = "checking";
  visible.value = true;
  ipcRenderer.send("check-for-update");
};

// 关闭弹窗
const closeDialog = () => {
  visible.value = false;
};

// 处理操作按钮点击
const handleAction = () => {
  if (status.value === "available") {
    status.value = "downloading";
  } else if (status.value === "downloaded") {
    ipcRenderer.send("quit-and-install");
  }
};

// // 监听主进程消息
// ipcRenderer.on("update-error", (event, error) => {
//   status.value = "error";
//   errorMessage.value = error.message || "未知错误";
//   showMessage("error", `更新失败: ${errorMessage.value}`);
// });

ipcRenderer.on("update-not-available", () => {
  status.value = "not-available";
  showMessage("info", getI18nPath("versionTips"));
  setTimeout(() => {
    closeDialog();
  }, 1500);
});

// 修改下载进度事件监听器
ipcRenderer.on("download-progress", (event, progressObj) => {
  if (progressObj && typeof progressObj.percent === "number") {
    const newProgress = Math.floor(progressObj.percent);
    if (newProgress !== downloadProgress.value) {
      downloadProgress.value = newProgress;
      // 当进度达到100%时，设置状态为downloaded
      if (newProgress === 100) {
        status.value = "downloaded";
      }
      if (progressObj.error) {
        showMessage("error", `下载出错: ${progressObj.error}`);
        status.value = "error";
      }
    }
  } else {
    console.error("无效的进度对象:", progressObj);
    showMessage("warning", getI18nPath("nullSchedule"));
  }
});

// 修改 update-downloaded 事件监听器
// ipcRenderer.on("update-downloaded", (event, data) => {
//   if (status.value !== 'downloaded') {  // 只在状态不是 downloaded 时更新
//     status.value = "downloaded";
//     downloadedFilePath.value = data?.filePath;
//     console.log("已保存下载文件路径:", downloadedFilePath.value);
//     showMessage("success", "更新已下载完成，可以安装更新");
//   }
//   downloadProgress.value = 100;
// });

ipcRenderer.on("download-started", () => {
  status.value = "downloading";
  downloadProgress.value = 0;
  showMessage("info", getI18nPath("startLoading"));
});

// 添加标志位，防止重复提示
let updateDownloadedNotified = false;
const downloadedFilePath = ref("");
// 修复 update-downloaded 事件监听器
// ipcRenderer.on("update-downloaded", (event, data) => {
//   // if (!updateDownloadedNotified) {
//     status.value = "downloaded";
//     // 确保从事件数据中获取文件路径
//     downloadedFilePath.value = data?.filePath;
//     showMessage("success", "更新已下载完成，可以安装更新");
//     updateDownloadedNotified = true;
//   // }
// });

// 修改 nowUpdate 方法中的相关部分

// 在组件卸载时重置标志位
onUnmounted(() => {
  ipcRenderer.removeAllListeners("update-downloaded");
  ipcRenderer.removeAllListeners("download-progress");
  ipcRenderer.removeAllListeners("update-error");
});

ipcRenderer.on("update-available", (event, info) => {
  status.value = "available";
});

// 处理对话框点击事件
const handleDialogClick = () => {
  if (status.value !== "downloading") {
    cancle();
  }
};

// 添加对话框关闭前的处理函数
const handleClose = (done) => {
  if (status.value === "downloading" || status.value == "downloaded") {
    ElMessageBox.confirm(getI18nPath("interruptTips"), getI18nPath("tips"), {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
      type: "warning",
    })
      .then(() => {
        // 用户确认关闭，先停止下载
        status.value = "cancelling"; // 添加取消中状态，防止用户再次点击
        downloadProgress.value = 0;
        downloadedFilePath.value = "";
        // 发送取消下载的信号
        console.log("发送取消下载信号");
        ipcRenderer.send("cancel-download");
        visible.value = false;
        cancle();
        done();
        emit("update-later");
      })
      .catch(() => {
        // 用户取消关闭，不执行任何操作
      });
  } else {
    // 正常关闭
    visible.value = false;
    cancle();
    done();
    // 发送事件通知父组件可以继续进入应用
    emit("update-later");
  }
};

defineExpose({
  checkForUpdate,
});
// 监听打开文件错误
ipcRenderer.on("open-file-error", (event, error) => {
  ElMessage.error(error.message);
});
// 在其他事件监听器附近添加
ipcRenderer.on("download-canceled", () => {
  if (status.value === "downloading" || status.value === "cancelling") {
    status.value = "available";
    downloadProgress.value = 0;
    updateDownloadedNotified = false;
    // showMessage("info", "取消更新成功");
    showMessage("success", getI18nPath("cancelUpdate"));
    // visible.value = false
    // 发送事件通知父组件可以继续进入应用
    emit("update-later");
  }
});
</script>

<style scoped lang="less">
.content {
  line-height: 1.5;
  margin-top: 10px;
}
.content_footer {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  margin-top: 10px;
  align-items: flex-end;
  span {
    margin-bottom: 5px;
  }
}
.update-notification {
  padding: 30px;
  .update-content {
    text-align: center;
    padding: 30px 0;
  }

  .error-message {
    color: #f56c6c;
    margin-top: 10px;
    font-size: var(--global-font-size);
  }
}
.dialog-footer {
  display: flex;
  justify-content: center;
}
.btn-default {
  width: 40%;
  height: 40px;
  border-radius: 20px;
}

.download-progress {
  margin-top: 20px;
  .progress-text {
    margin-top: 8px;
    text-align: center;
    color: #606266;
    font-size: var(--global-font-size);
  }
}
pre {
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.5;
}
.content_logo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  img {
    width: 200px;
    height: 200px;
  }
}
.updatetitle {
  color: #000;
  text-align: center;
  font-family: "PingFang SC";
  font-size: var(--global-font-size);
  font-style: normal;
  font-weight: 600;
  line-height: 1.5;
  margin-top: 10px;
}
.updatedec {
  color: #838993;
  text-align: center;
  font-family: "PingFang SC";
  font-size: calc(var(--global-font-size));
  font-weight: 400;
  margin-top: 4px;
}
.updateContent {
  max-height: 165px;
  overflow-y: auto;
  border-radius: 12px;
  background: #f1f1f1;
  padding: 10px 20px;
  font-size: calc(var(--global-font-size) * 0.9);
  margin-top: 5px;
  color: #000;

  .formatted-content {
    white-space: pre-wrap;
    word-break: break-all;
    line-height: 1.5;
    margin: 0;
  }
}
.updateCOntentTtitle {
  font-size: calc(var(--global-font-size) * 0.9);
}
:deep(.el-progress__text) {
  text-align: center !important;
}
</style>
<style>
.update-dialog-contain {
  app-region: no-drag;
}
</style>
