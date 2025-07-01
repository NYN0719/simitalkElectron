<template>
  <div class="card-node-display">
    <div class="card-content">
      <div class="card-header">
        <el-icon class="card-icon"><User /></el-icon>
        <span class="card-title">{{ getI18nPath('userCard') }}</span>
      </div>
      <div class="card-info">
        <img
          :src="chatItem.userHeadUrl"
          alt=""
          class="card-avatar"
        />
        <div class="card-details">
          <div class="card-name">{{ chatItem.userNick }}</div>
          <div class="card-id">ID: {{ chatItem.userID }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { User } from '@element-plus/icons-vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});
</script>

<style scoped lang="less">
.card-node-display {
  .card-content {
    padding: 12px;
    background-color: #f5f5f5;
    border-radius: 4px;
    width: fit-content;
    min-width: 200px;

    .card-header {
      display: flex;
      align-items: center;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e0e0e0;

      .card-icon {
        font-size: 16px;
        color: #666;
        margin-right: 8px;
      }

      .card-title {
        font-size: 14px;
        color: #333;
        font-weight: 500;
      }
    }

    .card-info {
      display: flex;
      align-items: center;

      .card-avatar {
        width: 40px;
        height: 40px;
        border-radius: 4px;
        margin-right: 12px;
      }

      .card-details {
        .card-name {
          font-size: var(--global-font-size);
          color: #333;
          margin-bottom: 4px;
        }

        .card-id {
          font-size: calc(var(--global-font-size) * 0.75);
          color: #999;
        }
      }
    }
  }
}
</style> 