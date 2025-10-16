<template>
  <div class="report-window">
    <div class="toolbar">
      <div class="toolbar-center">
        <span class="title">{{ getI18nPath("title") }}</span>
      </div>
    </div>
    <reportItem
      :reportShow="true"
      :nowSession="nowSession"
      @update:reportShow="handleClose"
      @close="handleClose"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import reportItem from "@/components/reportItem.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

// 从 URL 查询参数获取会话数据
const nowSession = ref({
  thirdType: 0, // 0: 用户, 1: 群组
  thirdID: "", // 用户ID或群组ID
  sessionName: "",
  sessionPic: ""
});

onMounted(() => {
  // 在 Vue Router hash 模式下，查询参数在 # 之后
  // 需要从 hash 中提取查询参数
  const hash = window.location.hash;
  const queryStart = hash.indexOf('?');
  
  if (queryStart !== -1) {
    const queryString = hash.substring(queryStart + 1);
    
    // 从查询字符串获取数据
    const urlParams = new URLSearchParams(queryString);
    const thirdType = urlParams.get('thirdType');
    const thirdID = urlParams.get('thirdID');
    const sessionName = urlParams.get('sessionName');
    const sessionPic = urlParams.get('sessionPic');
    
    if (thirdType && thirdID) {
      nowSession.value = {
        thirdType: parseInt(thirdType),
        thirdID: thirdID,
        sessionName: sessionName || '',
        sessionPic: sessionPic || ''
      };
    }
  }
});

const handleClose = () => {
  // 关闭窗口的逻辑
  // 可以在这里添加关闭窗口的 IPC 调用
  window.electron.ipcRenderer.send('close-report-window');
};
</script>

<style scoped>
.report-window {
  height: 100vh;
  background-color: #f5f5f5;

}
.toolbar {
    height: 40px;
    width: 100%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: drag;
    background: transparent;
    border-bottom: 1px solid #e5e5e5;

    .toolbar-center {
      display: flex;
      align-items: center;
      justify-content: center;

      .title {
        font-size: 16px;
        font-weight: 500;
        color: #333;
      }
    }
  }
</style>
