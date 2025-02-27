<template>
    <div class="textMsg">
        [暂不支持消息类型]
    </div>
  </template>
  <script setup>
  import { ref, computed } from "vue";
  const props = defineProps({
    msg: {
      type: Object,
    },
  });
  </script>
  <style scoped lang="less">
  .textMsg{
    margin:10px 0;
  }
  </style>
  