<template>
  <el-dialog
    v-model="dialogVisible"
    title="聊天记录"
    width="600px"
    :close-on-click-modal="false"
    :show-close="true"
    center
    destroy-on-close
    class="hebing-dialog"
    style="border-radius: 9px;"
  >
    <div class="hebing-messages">
      <div v-for="(msg, index) in messages" :key="index" class="message-item">
        <div class="message-header">
          <span class="user-name">{{ msg.user.userNick || msg.user.name }}</span>
        </div>
        <div class="message-content">
          <template v-if="msg.messageType === 0 || msg.messageType === 25">
            {{ msg.text }}
          </template>
          <template v-else>
            {{ getMessageTypeText(msg.messageType) }}
          </template>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import { useChatStore } from "@/store/pinia";
const dialogVisible = ref(true);
const chatStore = useChatStore();

// 监听 store 中的显示状态
watch(
  () => chatStore.hebingMsgData.show,
  (newVal) => {
    console.log("Dialog visibility changed:", newVal); // 添加调试日志
    dialogVisible.value = newVal;
  },
  { immediate: true }
);
watch(dialogVisible, (newVal) => {
  if (!newVal) {
    handleClose();
  }
});
const messages = computed(() => chatStore.hebingMsgData.messages || []);

const handleClose = () => {
  dialogVisible.value = false;
  chatStore.setHebingMsgData({ show: false, messages: [] });
};

const getMessageTypeText = (msgType) => {
  switch (msgType) {
    case 1:
      return "[图片]";
    case 2:
      return "[语音]";
    case 5:
      return "[文件]";
    case 6:
      return "[名片]";
    case 13:
      return "[视频]";
    case 69:
      return "[文章]";
    default:
      return "暂不支持的消息类型";
  }
};
</script>

<style scoped lang="less">
.hebing-dialog {
  :deep(.el-dialog__header) {
    margin: 0;
    padding: 15px 20px;
    border-bottom: 1px solid #eee;
    .el-dialog__title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }
  }
  :deep(.el-dialog__body) {
    padding: 0;
  }
}

.hebing-messages {
  max-height: 400px;
  overflow-y: auto;
  padding: 16px 20px;

  .message-item {
    padding: 8px 0;

    .message-header {
      margin-bottom: 4px;

      .user-name {
        font-size: 13px;
        color: #999;
      }
    }

    .message-content {
      color: #333;
      font-size: 14px;
      line-height: 1.6;
      word-break: break-all;
      margin: 0;
    }
  }
}
</style>
