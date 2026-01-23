<script setup>
import { ref, watch, computed } from "vue";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.components.notificationDrawer');
import { reasonIdList } from "@/constants";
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

// 日志详情数据
const logInfo = ref(null);
const loading = ref(false);

// 解析 extraField 获取 logId
const logId = computed(() => {
  try {
    const extraField = JSON.parse(props.noticeData.extraField || '{}');
    return extraField.logId;
  } catch (error) {
    console.error('解析 extraField 失败:', error);
    return null;
  }
});

// 获取日志详情
const fetchLogInfo = async () => {
  if (!logId.value) return;
  
  loading.value = true;
  try {
    const { content } = await useAsyncData("getCommunityLogInfo", {
      logId: logId.value
    });
    
    if (content?.data) {
      logInfo.value = content.data;
    }
  } catch (error) {
    console.error('获取日志信息失败:', error);
  } finally {
    loading.value = false;
  }
};

// 监听弹窗显示，获取数据
watch(
  () => props.visible,
  (newVal) => {
    if (newVal && !logInfo.value) {
      fetchLogInfo();
    }
  },
  { immediate: true }
);

// 处理图片加载错误
const handleImageError = (e) => {
  e.target.src = new URL("@/assets/images/common/default_avatar.png", import.meta.url).href;
};

// 解析 fileUrl 字段（图片列表）
const kickOutImages = computed(() => {
  if (!logInfo.value?.fileUrl) return [];
  try {
    // fileUrl 可能是 JSON 字符串数组或逗号分隔的字符串
    if (typeof logInfo.value.fileUrl === 'string') {
      // 尝试解析为 JSON
      try {
        const parsed = JSON.parse(logInfo.value.fileUrl);
        return Array.isArray(parsed) ? parsed : [logInfo.value.fileUrl];
      } catch {
        // 如果不是 JSON，按逗号分割
        return logInfo.value.fileUrl.split(',').filter(url => url.trim());
      }
    }
    return Array.isArray(logInfo.value.fileUrl) ? logInfo.value.fileUrl : [];
  } catch (error) {
    console.error('解析图片列表失败:', error);
    return [];
  }
});
const getReasonText = (reasonId) => {
  const reasonItem = reasonIdList.find(item => item.value == reasonId);
  return reasonItem ? reasonItem.name : '';
};
</script>

<template>
  <div v-loading="loading" class="notice-scene10">
    <!-- 无数据 -->
    <div v-if="!loading && !logInfo" class="no-data">
      {{ getI18nPath('noticeScene10NoData') }}
    </div>

    <!-- 有数据 -->
    <template v-else-if="logInfo">
      <!-- 标题 -->
      <div class="kick-title">
        {{ getI18nPath('noticeScene10Title', { communityName: noticeData.communityName }) }}
      </div>

      <!-- 原因标签 -->
      <div class="reason-row">
        <span class="label">{{ getI18nPath('noticeScene10ReasonLabel') }}</span>
        <span class="reason-id">{{ getReasonText(logInfo.reasonId) }}</span>
      </div>

      <!-- 详细拒绝原因 -->
      <div v-if="logInfo.extendReason" class="extend-reason">
        {{ logInfo.extendReason }}
      </div>

      <!-- 图片列表 -->
      <div v-if="kickOutImages.length" class="image-section">
        <div class="image-grid">
          <img 
            v-for="(img, index) in kickOutImages" 
            :key="index"
            :src="img"
            class="kick-image"
            @error="handleImageError"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="less">
.notice-scene10 {
  padding: 4px 0;
  min-height: 100px;
  
  .no-data {
    text-align: center;
    color: #999;
    padding: 40px 0;
    font-size: 14px;
  }

  // 标题
  .kick-title {
    font-size: 16px;
    font-weight: 500;
    color: #333;
    margin-bottom: 16px;
    line-height: 1.5;
  }

  // 原因行
  .reason-row {
    margin-bottom: 8px;

    .label {
      font-size: 14px;
      font-weight: 500;
      color: #333;
    }
  }

  // 原因ID
  .reason-id {
    font-size: 14px;
    color: #666;
    margin-bottom: 12px;
    line-height: 1.6;
    font-weight: 500;
  }

  // 详细原因
  .extend-reason {
    font-size: 14px;
    color: #666;
    line-height: 1.8;
    margin-bottom: 16px;
    word-break: break-word;
    white-space: pre-wrap;
  }

  // 图片区域
  .image-section {
    margin-top: 16px;

    .image-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 12px;

      .kick-image {
        width: 100%;
        height: 120px;
        object-fit: cover;
        border-radius: 8px;
        cursor: pointer;
        transition: transform 0.2s;
        border: 1px solid #e8e8e8;

        &:hover {
          transform: scale(1.05);
        }
      }
    }
  }
}
</style>
