<template>
  <div class="quote-node-display">
    {{ msgContent.text }}
  </div>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));

</script>

<style scoped lang="less">
.quote-node-display {
  .quote-content {
    padding: 8px 12px;
    background-color: #f5f5f5;
    border-radius: 4px;
    border-left: 3px solid #409eff;

    .quote-header {
      display: flex;
      align-items: center;
      margin-bottom: 4px;

      .quote-name {
        font-size: calc(var(--global-font-size) * 0.875);
        color: #409eff;
        margin-right: 8px;
      }

      .quote-type {
        font-size: calc(var(--global-font-size) * 0.75);
        color: #999;
      }
    }

    .quote-text {
      font-size: calc(var(--global-font-size) * 0.875);
      color: #333;
      line-height: 1.4;
      word-break: break-all;
    }
  }
}
</style> 