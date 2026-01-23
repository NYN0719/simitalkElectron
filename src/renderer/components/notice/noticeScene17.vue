<script setup>
import { ref, computed, watch, defineProps } from "vue";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.components.notificationDrawer');

const props = defineProps({
  noticeData: {
    type: Object,
    default: () => ({}),
  },
  visible: {
    type: Boolean,
    default: false,
  },
});

const banEndTime = ref(null); // 禁言结束时间戳
const loading = ref(false);

// 格式化倒计时显示
const formattedCountdown = computed(() => {
  if (!banEndTime.value) return '';
  const now = Date.now();
  const diff = banEndTime.value - now;
  if (diff <= 0) return '';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  // 如果大于等于1天，显示天数
  if (days >= 1) {
    return `${days}${getI18nPath('noticeDialogBanDays')}`;
  }
  
  // 小于1天，显示小时和分钟
  return `${hours}${getI18nPath('noticeDialogBanHours')}${minutes}${getI18nPath('noticeDialogBanMinutes')}`;
});

// 获取禁言时间
const fetchBanTime = async () => {
  loading.value = true;
  try {
    const res = await useAsyncData("friendBanTime", {
      userId: props.noticeData.userId || props.noticeData.otherUserId,
    });
    
    if (res.resultCode === '200' && res.content?.data) {
      banEndTime.value = res.content.data;
    } else {
      banEndTime.value = null; // 已解禁
    }
  } catch (error) {
    console.error('获取禁言时间失败:', error);
    banEndTime.value = null;
  } finally {
    loading.value = false;
  }
};

// 监听弹框打开，获取禁言时间
watch(() => props.visible, (newVal) => {
  if (newVal) {
    fetchBanTime();
  }
}, { immediate: true });
</script>

<template>
  <div class="notice-scene17" v-loading="loading">
    <div class="content-text">
      {{ getI18nPath('noticeDialogBanFriendContent') }}
    </div>
    
    <!-- 显示解禁倒计时 -->
    <div v-if="banEndTime" class="ban-countdown">
      <div class="countdown-label">{{ getI18nPath('noticeDialogBanCountdown') }}</div>
      <div class="countdown-value">{{ formattedCountdown }}</div>
    </div>
    
    <!-- 已解禁提示 -->
    <div v-if="!loading && !banEndTime" class="ban-released">
      {{ getI18nPath('noticeDialogBanReleased') }}
    </div>
  </div>
</template>

<style scoped lang="less">
.notice-scene17 {
  .content-text {
    font-size: 14px;
    line-height: 1.6;
    color: #333;
    word-break: break-word;
    white-space: pre-wrap;
  }
  
  .ban-countdown {
    margin-top: 20px;
    padding: 16px;
    background: #fff3f3;
    border-radius: 8px;
    border: 1px solid #ffccc7;
    display: flex;
    align-items: center;
    .countdown-label {
      font-size: 13px;
      color: #666;
    }
    
    .countdown-value {
      display: flex;
      align-items: center;
      font-size: 18px;
      font-weight: 600;
      color: #ff4d4f;
    }
  }
  
  .ban-released {
    margin-top: 20px;
    padding: 12px;
    background: #f6ffed;
    border-radius: 8px;
    border: 1px solid #b7eb8f;
    color: #52c41a;
    font-size: 14px;
    text-align: center;
  }
}
</style>
