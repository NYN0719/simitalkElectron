<template>
  <div class="mute-management">
    <!-- 空白容器，后续添加具体内容 -->
    <div class="container">
      <p>此页面用于管理群成员禁言功能</p>
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath(__I18N_PATH__);

// 接收父组件传递的群组ID
defineProps({
  groupId: {
    type: String,
    required: true
  }
});
</script>

<style scoped lang="less">
.mute-management {
  min-height: 400px;
}
</style>