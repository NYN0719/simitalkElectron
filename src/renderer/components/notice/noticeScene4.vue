<script setup>
import { ref, watch, defineProps } from "vue";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
import defaultAvatar from "@/assets/images/default_avatar.png";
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

const bindInfo = ref(null);
const loading = ref(false);

// 获取群聊绑定详情
const fetchBindInfo = async () => {
  const extraFieldJson = typeof props.noticeData.extraField === 'string' ? JSON.parse(props.noticeData.extraField) : {};
  const logId = extraFieldJson?.logId 
  loading.value = true;
  try {
    const res = await useAsyncData("groupBindCommunityInfo", {
      logId: logId,
    });
    
    if (res.resultCode === '200' && res.content?.data) {
      bindInfo.value = res.content.data;
    } else {
      bindInfo.value = null;
    }
  } catch (error) {
    console.error('获取群聊绑定详情失败:', error);
    bindInfo.value = null;
  } finally {
    loading.value = false;
  }
};

// 监听弹框打开，获取绑定详情
watch(() => props.visible, (newVal) => {
  if (newVal) {
    fetchBindInfo();
  }
}, { immediate: true });

// 处理头像加载失败
const handleAvatarError = (event) => {
  event.target.src = defaultAvatar;
};
</script>

<template>
  <div class="notice-scene4" v-loading="loading">
    <div v-if="bindInfo" class="bind-info">
      <!-- 群组信息 -->
      <div class="group-header">
        <img 
          :src="bindInfo.groupHeadUrl" 
          class="group-avatar" 
          alt=""
          @error="handleAvatarError"
        >
        <div class="group-info">
          <div class="group-name">{{ bindInfo.groupName }}</div>
          <div class="group-member">{{ bindInfo.groupCurrenPersonNum }}{{ getI18nPath('noticeScene4Members') }}</div>
        </div>
      </div>

      <!-- 创建时间 -->
      <div class="info-row">
        <span class="label">{{ getI18nPath('noticeScene4CreateTime') }}</span>
        <span class="value">{{ bindInfo.createTime }}</span>
      </div>

      <!-- 群聊介绍 -->
      <div class="info-section">
        <div class="section-title">{{ getI18nPath('noticeScene4GroupIntro') }}</div>
        <div class="section-content">
          {{ bindInfo.groupIntroduction  }}
        </div>
      </div>

      <!-- 群主 -->
      <div class="info-section">
        <div class="section-title">{{ getI18nPath('noticeScene4GroupOwner') }}</div>
        <div class="owner-info">
          <img 
            :src="bindInfo.groupMasterHeadUrl" 
            class="owner-avatar" 
            alt=""
            @error="handleAvatarError"
          >
          <div>
            <p class="owner-name">{{ bindInfo.userName }}</p>
            <p class="owner-id">ID: {{ bindInfo.groupUserId }}</p>
          </div>
        </div>
      </div>

      <!-- 申请时间 -->
      <div class="info-row">
        <span class="label">{{ getI18nPath('noticeScene4ApplyTime') }}</span>
        <span class="value">{{ bindInfo.applyTime }}</span>
      </div>

      <!-- 申请绑定原因 -->
      <div class="info-section">
        <div class="section-title">{{ getI18nPath('noticeScene4ApplyReason') }}</div>
        <div class="section-content">
          {{ bindInfo.applyReason  }}
        </div>
      </div>

      <!-- 申请结果（拒绝原因） -->
      <div class="info-section result-section">
        <div class="section-title">{{ getI18nPath('noticeScene4Result') }}</div>
        <div class="section-content refuse-reason">
          {{ bindInfo.refuseReason  }}
        </div>
      </div>
    </div>

    <!-- 暂无数据 -->
    <div v-if="!loading && !bindInfo" class="no-data">
      {{ getI18nPath('noticeScene4NoData') }}
    </div>
  </div>
</template>

<style scoped lang="less">
.notice-scene4 {
  .bind-info {
    .group-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 8px;
      margin-bottom: 16px;

      .group-avatar {
        width: 50px;
        height: 50px;
        border-radius: 8px;
        object-fit: cover;
      }

      .group-info {
        flex: 1;

        .group-name {
          font-size: 16px;
          font-weight: 600;
          color: #333;
          margin-bottom: 4px;
        }

        .group-member {
          font-size: 13px;
          color: #999;
        }
      }
    }

    .info-row {
      display: flex;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #f0f0f0;

      .label {
        font-size: 14px;
        color: #666;
      }

      .value {
        font-size: 14px;
        color: #333;
      }
    }

    .info-section {
      margin-top: 16px;

      .section-title {
        font-size: 14px;
        font-weight: 600;
        color: #333;
        margin-bottom: 8px;
      }

      .section-content {
        font-size: 14px;
        line-height: 1.6;
        color: #666;
        word-break: break-word;
        white-space: pre-wrap;
      }

      .owner-info {
        display: flex;
        align-items: center;
        gap: 8px;

        .owner-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          object-fit: cover;
        }

        .owner-name {
          font-size: 14px;
          color: #333;
        }

        .owner-id {
          margin-top: 4px;
          font-size: 12px;
          color: #999;
        }
      }
    }

    .result-section {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #f0f0f0;

      .refuse-reason {
        padding: 12px;
        background: #fff3f3;
        border-radius: 6px;
        border: 1px solid #ffccc7;
        color: #ff4d4f;
      }
    }
  }

  .no-data {
    padding: 40px 0;
    text-align: center;
    font-size: 14px;
    color: #999;
  }
}
</style>
