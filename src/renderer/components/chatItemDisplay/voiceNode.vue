<template>
  <div>
    {{ getI18nPath('voiceMsg') }}
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
</script>

<style scoped lang="less">

</style> 