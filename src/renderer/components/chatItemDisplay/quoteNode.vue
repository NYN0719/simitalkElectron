<template>
  <div class="quote-node-display">
    <pre v-html="formattedText"></pre>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));

const formattedText = computed(() => {
  return (msgContent.value.text || '')
    .replace(/\*\\n/g, "<br>")
    .replace(/<br\s*\/?>/gi, "<br>");
});

</script>

<style scoped lang="less">
.quote-node-display {
  line-height: 20px;
  
  pre {
    white-space: pre-wrap;
    margin: 0;
  }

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