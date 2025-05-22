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
  return type === 1 ? '语音通话' : '视频通话';
};

const getCallStatusText = (status) => {
  const statusMap = {
    0: '未接通',
    1: '已接通',
    2: '已拒绝',
    3: '已取消',
    4: '已超时'
  };
  return statusMap[status] || '未知状态';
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
      font-size: 24px;
      color: #409eff;
      margin-right: 12px;

      &.missed {
        color: #f56c6c;
      }
    }

    .call-info {
      .call-type {
        font-size: 14px;
        color: #333;
        margin-bottom: 4px;
      }

      .call-status {
        font-size: 12px;
        color: #999;
      }
    }
  }
}
</style> 