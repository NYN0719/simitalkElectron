<template>
  <div class="chat-list" id="chat-list">
    <DynamicScroller
      :items="chatListObj"
      :min-item-size="20"
      :emit-update="true"
      class="scroller"
      ref="scroller"
      @resize="onResize"
      @update="onUpdate"
      key-field="clientMsgID"
      id="virtualScroller"
      @scroll-start="handleStart"
      @scroll-end="handleEnd"
      @scroll="handleScroll"
    >
      <template #default="{ item, index, active }">
        <DynamicScrollerItem
          :item="item"
          :active="active"
          :data-index="index"
          :data-active="active"
          class="message"
        >
          <chatItem
            :key="item.clientMsgID"
            :chatItem="item"
            :lastItemTime="index === 0 ? false : chatListObj[index - 1]"
          />
        </DynamicScrollerItem>
      </template>
    </DynamicScroller>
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

const scroller = ref(null);
const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);

// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  if (scroller.value) {
    setTimeout(() => {
      scroller.value.scrollToBottom();
    }, 100); // 调整延迟时间
  } else {
    console.error("scroller is null");
  }
};

const scrollToBottomNext = () => {
  nextTick(() => {
    setTimeout(() => {
      scrollToBottom();
    }, 100);
  });
};

onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
  eventBus.on("scrollToBottomNext", scrollToBottomNext);
  scrollToBottom(); // 在组件挂载后自动滚动到底部
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
  eventBus.off("scrollToBottomNext", scrollToBottomNext);
});

const handleScroll = (event) => {
  const { scrollTop } = event.target;
  if (scrollTop <= 5) {
    console.log("上滑动加载更多");
    loadMore();
  }
};

const loadMore = async () => {
  if (chatListObj?.value[0]?.msgTime) {
    const msgTime = chatListObj.value[0].msgTime;
    const list = await chatStore.getChaList({
      msgTime,
      thirdID: nowSession.value.thirdID,
    });
    if (scroller.value) {
      scroller.value.scrollToItem(list.length - 1);
      // scrollToBottom(); // 确保加载更多后滚动到底部
    }
  }
};

const handleStart = () => {
  // 处理滚动开始事件
};

const handleEnd = () => {
  // 处理滚动结束事件
};

const onResize = () => {
  // 处理组件大小变化
};

const onUpdate = (viewStartIndex, viewEndIndex, visibleStartIndex, visibleEndIndex) => {
  // 处理更新事件
};
</script>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: hidden;
  box-sizing: border-box;

  .scroller {
    height: 100%;
    box-sizing: border-box;
    overflow-y: auto;
  }

  .toolbar {
    flex: auto 0 0;
    text-align: center;
  }

  .toolbar > *:not(:last-child) {
    margin-right: 24px;
  }

  .notice {
    padding: 24px;
    font-size: 20px;
    color: #999;
  }

  .message {
    display: flex;
    min-height: 32px;
    padding: 12px 0;
    box-sizing: border-box;
  }

  .avatar {
    flex: auto 0 0;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    margin-right: 12px;
  }

  .avatar .image {
    max-width: 100%;
    max-height: 100%;
    border-radius: 50%;
  }

  .index,
  .text {
    flex: 1;
  }

  .text {
    max-width: 400px;
  }

  .index {
    opacity: 0.5;
  }

  .index span {
    display: inline-block;
    width: 160px;
    text-align: right;
  }
}
</style>
