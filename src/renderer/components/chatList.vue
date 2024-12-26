<template>
  <div class="chat-list" id="chat-list">
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj"
      :minSize="20"
      ref="scroller"
      @scroll="handleScroll"
      :buffer="100"
    >
      <template #default="{ itemData, index }">
        <chatItem
          :key="itemData.clientMsgID"
          :chatItem="itemData"
          :lastItemTime="index === 0 ? false : chatListObj[index - 1]"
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
  reactive,
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
import eventBus from "../common/utils/eventBus.js";
import { VirtList } from "vue-virt-list";

const scroller = ref(null);
const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);

// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  if (scroller.value) {
    lastScrollTop = 0;
    scroller.value.scrollToBottom();
  } else {
    console.error("scroller is null");
  }
};

onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
});

// const handleScroll = (event) => {
//   const { scrollTop, scrollHeight, clientHeight } = event.target;
//   console.log("scrollTop", scrollTop);
//   console.log("scrollHeight", scrollHeight);
//   console.log("clientHeight", clientHeight);
//   console.log("event.target", event.target);
//   if (scrollTop <= 5) {
//     console.log("上滑动加载更多");
//     // loadMore();
//   }
// };

// const loadMore = async () => {
//   if (chatListObj?.value[0]?.msgTime) {
//     const msgTime = chatListObj.value[0].msgTime;
//     const list = await chatStore.getChaList({
//       msgTime,
//       thirdID: nowSession.value.thirdID,
//     });
//     if (scroller.value) {
//       scroller.value.scrollToItem(list.length - 1);
//       // scrollToBottom(); // 确保加载更多后滚动到底部
//     }
//   }
// };

// 定义一个变量来存储上一个 scrollTop 值
let lastScrollTop = 0;

// 防抖函数
function debounce(func, delay) {
  let timeout;
  return function (...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      func.apply(context, args);
    }, delay);
  };
}

// 加载更多的函数
const loadMore = async () => {
  if (chatListObj?.value[0]?.msgTime) {
    const msgTime = chatListObj.value[0].msgTime;
    const list = await chatStore.getChaList({
      msgTime,
      thirdID: nowSession.value.thirdID,
    });
    if (scroller.value) {
      scroller.value.scrollToIndex(list.length);
      // scrollToBottom(); // 确保加载更多后滚动到底部
    }
  }
};

// 使用防抖处理 loadMore 函数
const debouncedLoadMore = debounce(loadMore, 300);

const handleScroll = (event) => {
  const { scrollTop } = event.target;
  console.log("滑动");
  console.log("scrollTop", scrollTop);
  console.log("lastScrollTop", lastScrollTop);
  // 判断是上滑还是下滑
  if (
    scrollTop < lastScrollTop &&
    lastScrollTop !== 0 &&
    lastScrollTop - scrollTop < 200
  ) {
    if (scrollTop <= 5) {
      console.log("下拉加载更多");
      // 调用防抖后的加载更多函数
      debouncedLoadMore();
    }

    // 更新 lastScrollTop
  }
  lastScrollTop = scrollTop;
};
</script>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: hidden;
  box-sizing: border-box;
  border: 1px solid blue;
}
</style>
