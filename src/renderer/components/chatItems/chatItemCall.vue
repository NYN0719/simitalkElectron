<template>
  <div>
    <!-- 语音通话/视频通话消息 -->
    <div class="content-call">
      {{ getI18nPath('cllMsgType') }}
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
});
</script>

<style scoped lang="less">
.content-call {
  font-size: var(--global-font-size);
  color: #1a1a1a;
  line-height: 20px;
}
</style> 