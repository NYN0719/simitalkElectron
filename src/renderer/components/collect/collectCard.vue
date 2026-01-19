<template>
  <div class="collect-card">
    <slot></slot>
    <div class="item-info">
      <div class="sender-name">
        <template v-if="isSystemForward">
          <img :src="systemNoticeConfig.iconUrl" class="brand-icon" v-if="systemNoticeConfig.iconUrl" />
          <span>{{ systemNoticeConfig.name || 'SimiTalk' }}</span>
        </template>
        <template v-else>
          {{ item.sendUserName || getI18nPath('unknownUser') }}
        </template>
      </div>
      <div class="create-time">{{ formatDay(item.createTime) }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from "vue";
import { formatDay } from "@/common/utils/time";
import useI18nPath from "@/hook/useI18n";
import { getState } from "@/store";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const locale = localStorage.getItem('language');
const systemNoticeConfig = ref({});

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const isSystemForward = computed(() => props.item.fileType === '14');

onMounted(async () => {
  const config = await getState("systemNoticeConfig") || {};
  systemNoticeConfig.value = config[locale] || {};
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
      display: flex;
      align-items: center;
    }
    .brand-icon{
      width: 16px;
      height: 16px;
      margin: 4px;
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
