<!--
 * @Author: your name
 * @Date: 2024-11-25 16:55:09
 * @LastEditTime: 2024-11-25 17:30:50
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/LoadingComponent.vue
-->
<template>
  <div class="loading-wrapper">
    <div class="loading-spinner"></div>
  </div>
</template>

<script setup>
// 使用CSS动画替代GIF图片，减少资源加载
</script>
<style lang="less" scoped>
.loading-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
  transform-style: preserve-3d;
  will-change: transform;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(243, 243, 243, 0.3);
  border-top: 2px solid #3498db;
  border-radius: 50%;
  animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  backface-visibility: hidden;
  perspective: 1000px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
