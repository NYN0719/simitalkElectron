<template>
  <div class="call-node-display">
    <div class="call-content">
      <el-icon class="call-icon" :class="{ 'missed': chatItem.callStatus === 2 }">
        <component :is="getCallIcon" />
      </el-icon>
      <div class="call-info">
        <div class="call-type">{{ getCallTypeText(chatItem.callType) }}</div>
        <div class="call-status">{{ getCallStatusText(chatItem.callStatus) }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Phone, VideoCamera } from '@element-plus/icons-vue';
import { computed } from 'vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const getCallIcon = computed(() => {
  return props.chatItem.callType === 1 ? Phone : VideoCamera;
});

const getCallTypeText = (type) => {
  return type === 1 ? getI18nPath('voiceCall') : getI18nPath('audioCall');
};

const getCallStatusText = (status) => {
  const statusMap = {
    0: getI18nPath('noUserAnswered'),
    1: userAnswered('userAnswered'),
    2: getI18nPath('rejected'),
    3: getI18nPath('cancelCall'),
    4: getI18nPath('callTimeout')
  };
  return statusMap[status] || getI18nPath('noType');
};
</script>

<style scoped lang="less">
.call-node-display {
  .call-content {
    display: flex;
    align-items: center;
    padding: 12px;
    background-color: #f5f5f5;
    border-radius: 4px;
    width: fit-content;
    min-width: 160px;

    .call-icon {
      font-size: calc(var(--global-font-size) * 1.5);
      color: #409eff;
      margin-right: 12px;

      &.missed {
        color: #f56c6c;
      }
    }

    .call-info {
      .call-type {
        font-size: calc(var(--global-font-size) * 0.875);
        color: #333;
        margin-bottom: 4px;
      }

      .call-status {
        font-size: calc(var(--global-font-size) * 0.75);
        color: #999;
      }
    }
  }
}
</style> 