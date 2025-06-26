<template>
  <div
    v-if="
      chatItem.translateStatus == 1 ||
      chatItem.translateStatus == 2 ||
      chatItem.translateStatus == 3
    "
    class="translate-content-wrapper"
    :class="{ isRight: chatItem.msgBelong === 0 }"
  >
    <div class="translate-content">
      <div class="translate-status"  v-if="chatItem.translateStatus === 1">
        <span
          class="translate-status-icon"
        >
        </span>
      </div>
      <div class="content-text" v-if="chatItem.translateStatus === 2">
        <div
          class="translate-content-text"
          v-if="chatItem.translateStatus === 2"
        >
          {{ chatItem.translateContent }}
        </div>
      </div>
      <!-- 翻译失败 -->
      <div
        class="translate-content-text translate-content-text-failed"
        @click="handleTranslateRetry"
        v-if="chatItem.translateStatus === 3"
      >
        {{ getI18nPath("translateFailed") }}
        <el-icon><Refresh /></el-icon>
      </div>
      <p class="translate-content-tech-support">
        <el-icon><SuccessFilled /></el-icon>
        {{ getI18nPath("translateSupport") }}
      </p>
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import useTranslate from "@/hook/useTranslate";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
});
const handleTranslateRetry = () => {
  console.log("handleTranslateRetry");
  const { translate } = useTranslate();
  translate({
    messageId: props.chatItem.clientMsgID,
    content: props.chatItem.msgContent,
    nowSession: chatStore.nowSession,
    chatItem: props.chatItem,
  });
};
</script>

<style scoped lang="less">
.translate-content-wrapper {
  display: flex;
}
.translate-content {
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 10px;
  width: auto;
  max-width: 300px;
  padding: 12px;
  margin: 0 0 8px 0;
  .translate-content-text {
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
    font-size: 14px;
  }
  .translate-content-text-failed {
    display: flex;
    align-items: center;
    gap: 4px;
    .el-icon {
      cursor: pointer;
    }
  }
}
.isRight {
  justify-content: flex-end;
}
.translate-content-tech-support {
  font-size: 12px;
  color: #999;
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.translate-status {
  display: flex;
  align-items: center;
  .translate-status-icon {
    // 模拟loading
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid #2a2a2a;
    border-top: 2px solid transparent;
    animation: loading 1s linear infinite;
  }
  @keyframes loading {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
