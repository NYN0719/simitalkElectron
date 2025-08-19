<template>
  <div class="group-settings">
    <!-- 空白容器，后续添加具体内容 -->
    <div class="container">
      <p>此页面用于管理群组设置功能</p>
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
.group-settings {
  min-height: 400px;
}
</style>