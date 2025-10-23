<template>
  <div style="height: 100vh;overflow: hidden;">
    <div class="toolbar">
      <div class="toolbar-center">
        <span class="title">{{ getI18nPath("title") }}</span>
      </div>
    </div>
    <notificationList class="notification-list" />
  </div>
</template>
<script setup>
import notificationList from "@/components/notificationList.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

</script>
<style scoped>
.toolbar {
  height: 40px;
  width: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-app-region: drag;
  background: transparent;
  border-bottom: 1px solid #e5e5e5;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 9999;
  background: #fff;
}
.toolbar-center {
  display: flex;
  align-items: center;
  justify-content: center;
}
.title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
}
.add-friend-dialog {
  app-region: no-drag;
}
</style>
