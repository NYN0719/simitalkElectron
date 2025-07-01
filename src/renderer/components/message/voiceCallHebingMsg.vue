<template>
    <div class="textMsg">
        {{ getI18nPath('voiceCall') }}
    </div>
  </template>
  <script setup>
  import { ref, computed } from "vue";
  import useI18nPath from "@/hook/useI18n";
  const { getI18nPath } = useI18nPath(__I18N_PATH__);
  const props = defineProps({
    msg: {
      type: Object,
    },
  });
  </script>
  <style scoped lang="less">
  .textMsg {
    padding: 10px 0;
    border-radius: 4px;
    font-size: var(--global-font-size);
    color: #333;
    line-height: 1.5;
    word-break: break-all;
  }
  </style>
  