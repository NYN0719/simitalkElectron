<template>
  <div class="chat-list" id="chat-list">
    <LoadingComponent v-if="loading" style="position:absolute;width:100%" />
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj"
      :minSize="20"
      ref="scroller"
      @scroll="handleScroll"
      :buffer="300"
      id="chat-list-vir"
      @itemResize="scrollerItemResize"
    >
      <template #default="{ itemData, index }">
        <chatItem
          :key="itemData.clientMsgID"
          :chatItem="itemData"
          :lastItemTime="getLastItemTime(index)"
          @media-loaded="handleMediaLoaded"
        />

        <SensitiveWordsCheck :msg="itemData" />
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
  watch
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
import LoadingComponent from "./LoadingComponent.vue";
import SensitiveWordsCheck from "./sensitiveWordsCheck.vue";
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

// 监听聊天室切换，切换后递归多次滚动到底
watch(() => nowSession.value.thirdID, (newVal, oldVal) => {
  if (newVal && newVal !== oldVal) {
    setTimeout(() => forceScrollToBottom(15, 120), 50);
  }
});

// 强制滚动到底部，只滚动一次
const forceScrollToBottom = () => {
  if (scroller.value) scroller.value.scrollToBottom();
  chatStore.chatListIsScrolledToBottom = true;
};

// 处理媒体加载完成事件
const handleMediaLoaded = () => {
  if (scroller.value && typeof scroller.value.forceUpdate === 'function') {
    scroller.value.forceUpdate();
  }
  setTimeout(() => forceScrollToBottom(10, 100), 50);
};
// 点击聊天框清除未读数及@人标识
// const clearUnderNum = async() => {
//   // 清除未读数
//   await changeSessionTable(nowSession.value);
//   // 清除@人标识
//   chatStore.clearsessionCallIds(nowSession.value.thirdID);
// };
// 判断是否滚动到底部

// 优化的滚动到底部方法
const scrollToBottom = async (force = false) => {
  if (!scroller.value) {
    console.error("scroller is null");
    return;
  }
  
  lastScrollTop = 0;
  loading.value = false;
  await nextTick();
  
  // 添加延迟，确保媒体内容已加载
  setTimeout(() => {
    scroller.value.scrollToBottom();
    chatStore.chatListIsScrolledToBottom = true;
  }, 50);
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

/**
 * 
 * @param type after | before 默认before
 */
const loadMore = async (type) => {
  if (loading.value) return;
  try {
    loading.value = true;
    if (!chatListObj?.value[0]?.msgTime) return;

    const msgTime = type === "after"
      ? chatListObj.value[chatListObj.value.length - 1].msgTime
      : chatListObj.value[0].msgTime;
    const list = await chatStore.getChaList({
      msgTime,
      thirdID: nowSession.value.thirdID,
      beforeOrAfter: type
    });

    if (type !== "after" && list?.length && scroller.value) {
      await nextTick();
      // 用虚拟列表API滚动到新加载的第一条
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
  const { scrollTop, scrollHeight, clientHeight } = event.target;
  const scrollDiff = lastScrollTop - scrollTop;
  
  // 检测是否滚动到底部
  chatStore.chatListIsScrolledToBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
  
  if (scrollDiff > 0 && scrollDiff < 200 && scrollTop <= 50) {
    debouncedLoadMore("before");
  }else if(scrollDiff<0 && scrollDiff > -100 && chatStore.chatListIsScrolledToBottom){
    debouncedLoadMore("after");
  }
  
  lastScrollTop = scrollTop;
};

onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
  
  // 初始化时滚动到底部
  nextTick(() => {
    scrollToBottom(true);
  });
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
});

watch(() => chatStore.locateClientMsgId, (newVal, oldVal) => {
  if (newVal && newVal !== oldVal) {
    nextTick(() => {
      setTimeout(() => {
        // 找到目标消息的 index
        const idx = chatListObj.value.findIndex(item => item.clientMsgID === newVal);
        if (idx !== -1 && scroller.value) {
          scroller.value.scrollToIndex(idx);
        }
        setTimeout(() => {
          chatStore.locateClientMsgId = null; // 清除定位ID
        }, 1000);
      }, 100);
    });
  }
});

function scrollerItemResize() {
  if (chatStore.locateClientMsgId) {
    setTimeout(() => {
      const idx = chatListObj.value.findIndex(item => item.clientMsgID === chatStore.locateClientMsgId);
      if (idx !== -1 && scroller.value) {
        scroller.value.scrollToIndex(idx);
      }
    }, 10);
  }
}

</script>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  padding: 0 12px;
  overflow: hidden;
  box-sizing: border-box;
  position: relative;
}
</style>
