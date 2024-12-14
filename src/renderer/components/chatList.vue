<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";

const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);
const navInd = computed(() => chatStore.navInd);
const shouldScrollToBottom = ref(false);
let timeoutId = null; // 用于存储 setTimeout 的 ID

// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  const scrollable = document.getElementById("chat-list");
  if (scrollable) {
    scrollable.scrollTop = scrollable.scrollHeight; // 滚动到最底部
  }
};

// 监听 nowSession 的变化
const nowSessionWatcher = watch(
  () => nowSession.value.thirdID,
  async (newValue) => {
    console.log(newValue, '我进来啦');
    await nextTick();
    timeoutId = setTimeout(() => {
      scrollToBottom();
    }, 0);
  }
);

// 监听 chatListObj 的变化
const chatListWatcher = watch(
  () => chatListObj.value.length,
  async () => {
    await nextTick();
    timeoutId = setTimeout(() => {
      scrollToBottom();
    }, 0);
  }
);

onMounted(async () => {
  if (navInd.value === 1) {
    await nextTick();
    scrollToBottom();
  }
});

// 清理监听器和定时器
onBeforeUnmount(() => {
  nowSessionWatcher(); // 停止监听 nowSession
  chatListWatcher(); // 停止监听 chatListObj
  clearTimeout(timeoutId); // 清理定时器
});
</script>

<template>
  <div class="chat-list" id="chat-list">
    <chatItem
      v-for="(item, index) in chatListObj"
      :key="item.ID"
      :chatItem="item"
      :lastItemTime="index === 0 ? false : chatListObj[index - 1]"
    />
  </div>
</template>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 12px;
  overflow-y: scroll;
}
</style>
