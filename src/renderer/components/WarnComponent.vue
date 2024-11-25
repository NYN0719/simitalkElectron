<!--
 * @Author: your name
 * @Date: 2024-11-25 17:34:08
 * @LastEditTime: 2024-11-25 17:39:16
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/warnComponent.vue
-->
<template>
  <div @click="reStart">
    <img src="@/assets/warn.jpg" alt="" />
  </div>
</template>
<script>
const reStart = () => {
  //   window.location.reload();
};
</script>
<style lang="less" scoped>
img {
  width: 20px;
  margin-right: 10px;
}
</style>
