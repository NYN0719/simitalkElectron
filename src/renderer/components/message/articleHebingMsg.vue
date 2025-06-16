<template>
    <div class="textMsg">
        {{ getI18nPath('article') }}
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
  .textMsg{
    margin:10px 0;
  }
  </style>
  