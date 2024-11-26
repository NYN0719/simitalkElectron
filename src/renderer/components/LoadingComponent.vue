<!--
 * @Author: your name
 * @Date: 2024-11-25 16:55:09
 * @LastEditTime: 2024-11-25 17:30:50
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/LoadingComponent.vue
-->
<template>
  <div v-if="showComponent">
    <img src="../assets/loading.gif" alt="" />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";

const showComponent = ref(false);

onMounted(() => {
  setTimeout(() => {
    showComponent.value = true;
  }, 3000);
});
</script>
<style lang="less" scoped>
img {
  width: 20px;
  margin-right: 10px;
//   height: 40px;
}
</style>
