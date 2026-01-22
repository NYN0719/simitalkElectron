<template>
  <div class="collect-card">
    <slot></slot>
    <div class="item-info">
      <div class="sender-name">{{ item.sendUserName || getI18nPath('unknownUser') }}</div>
      <div class="create-time">{{ formatDay(item.createTime) }}</div>
    </div>
  </div>
</template>

<script setup>
import { formatDay } from "@/common/utils/time";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});
</script>
<style lang="less" scoped>
.collect-card {
  flex: 1;
  min-width: 0;
  background-color: initial;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  padding: 20px;
  display: flex;
  flex-direction: column;
  cursor: pointer;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
  .item-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 12px;
    .sender-name {
      font-size: 15px;
      color: #333;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.1;
      max-width: calc(100vw - 600px);
    }

    .create-time {
      font-size: 15px;
      color: #333;
      margin-left: 8px;
      flex-shrink: 0;
    }
  }
}
</style>
