<template>
  <div class="chat-list" id="chat-list">
    <LoadingComponent v-if="loading" />
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj"
      :minSize="20"
      ref="scroller"
      @scroll="handleScroll"
      :buffer="200"
      :estimateSize="60"
      :keeps="30"
    >
      <template #default="{ itemData, index }">
        <chatItem
          :key="itemData.clientMsgID"
          :chatItem="itemData"
          :lastItemTime="getLastItemTime(index)"
        />
      </template>
    </VirtList>
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
import LoadingComponent from "./LoadingComponent.vue";
import eventBus from "../common/utils/eventBus.js";
import { VirtList } from "vue-virt-list";

const scroller = ref(null);
const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);
const loading = ref(false);

// 优化获取上一条消息时间的逻辑
const getLastItemTime = (index) => {
  if (index === 0) return false;
  return chatListObj.value[index - 1];
};

// 优化的滚动到底部方法
const scrollToBottom = async () => {
  if (!scroller.value) {
    console.error("scroller is null");
    return;
  }
  
  lastScrollTop = 0;
  loading.value = false;
  await nextTick();
  scroller.value.scrollToBottom();
};

// 优化的防抖函数
const debounce = (func, wait, immediate = false) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      timeout = null;
      if (!immediate) func.apply(this, args);
    };
    const callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func.apply(this, args);
  };
};

// 优化的加载更多函数
const loadMore = async () => {
  if (loading.value) return;
  
  try {
    loading.value = true;
    if (!chatListObj?.value[0]?.msgTime) return;

    const msgTime = chatListObj.value[0].msgTime;
    const list = await chatStore.getChaList({
      msgTime,
      thirdID: nowSession.value.thirdID,
    });

    if (list?.length && scroller.value) {
      await nextTick();
      scroller.value.scrollToIndex(list.length);
    }
  } catch (error) {
    console.error('加载消息失败:', error);
  } finally {
    loading.value = false;
  }
};

// 使用优化后的防抖处理 loadMore 函数
const debouncedLoadMore = debounce(loadMore, 200);

// 优化的滚动处理函数
let lastScrollTop = 0;
const handleScroll = (event) => {
  const { scrollTop } = event.target;
  const scrollDiff = lastScrollTop - scrollTop;
  
  if (scrollDiff > 0 && scrollDiff < 200 && scrollTop <= 50) {
    debouncedLoadMore();
  }
  
  lastScrollTop = scrollTop;
};

onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
});
</script>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: hidden;
  box-sizing: border-box;
}
</style>
