<script setup>
import { ref, computed, watch, nextTick, onMounted } from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";

const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const navInd = computed(() => chatStore.navInd);
const shouldScrollToBottom = ref(false); // 用于标记是否需要滚动到底部
const isLoaing = ref(true);
// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  const scrollable = document.getElementById("chat-list");
  if (scrollable) {
    scrollable.scrollTop = scrollable.scrollHeight; // 滚动到最底部
  } else {
    shouldScrollToBottom.value = true; // 如果 scrollable 为 null，设置标志
  }
};
// 监听聊天列表的变化
watch(
  () => chatListObj.value.length,
  async (newLength) => {
    // 等待 DOM 更新
    await nextTick();
    // 在 DOM 更新后滚动到底部
    scrollToBottom();
  }
);

// 监听 shouldScrollToBottom 标志
watch(shouldScrollToBottom, (newValue) => {
  if (newValue) {
    // 如果需要滚动到底部，等待下次 DOM 更新
    nextTick(() => {
      scrollToBottom();
      shouldScrollToBottom.value = false; // 重置标志
    });
  }
});
onMounted(async () => {
  if (navInd.value === 1) {
    await nextTick(); // 等待 DOM 更新
    scrollToBottom(); // 滚动到底部
  }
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
