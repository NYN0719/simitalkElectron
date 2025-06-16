<template>
  <div>
    <!-- 语音通话/视频通话消息 -->
    <div class="content-call">
      {{ $t('message.render.components.chatItems.chatItemCall.cllMsgType') }}
    </div>
  </div>
</template>

<script setup>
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
  font-size: 14px;
  color: #1a1a1a;
  line-height: 20px;
}
</style> 