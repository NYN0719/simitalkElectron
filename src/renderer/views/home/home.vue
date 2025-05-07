<script setup>
import { ref, computed, watch, onMounted } from "vue";
import draggableRegion from "@/components/draggableRegion.vue";
import homeMain from "@/components/homeMain.vue";
import friendList from "@/components/friendList.vue";
import contextMenu from "@/components/contextMenu.vue";
import userInfoCard from "@/components/userInfoCard.vue";
import prviewDialong from "@/components/prviewDialong.vue";
import { useChatStore } from "@/store/pinia";
import { useWhiteListStore } from "@/store/whiteList";
const whiteListStore = useWhiteListStore();
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
import refreshToken from "@/common/utils/refreshToken";

//切换nav
const navIndex = computed(() => {
  return ref(chatStore.navInd).value;
});

whiteListStore.init();
let lastTime = Date.now();
ipcRenderer.on('refreshToken', () => {
  // 多次触发，只执行一次
  if (Date.now() - lastTime < 500) {
    return;
  }
  lastTime = Date.now();
  console.log('401:refreshToken')
  refreshToken()
})

</script>
<!-- 修改 -->

<template>
  <div class="home">
    <draggable-region></draggable-region>
    <home-main v-if="navIndex === 1"></home-main>
    <friend-list v-if="navIndex === 2"></friend-list>
    <context-menu></context-menu>
    <user-info-card></user-info-card>
    <prviewDialong></prviewDialong>
  </div>
</template>

<style scoped lang="less">
.home {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  background-color: rgba(245, 245, 245, 1);
  overflow: hidden;
}
</style>
