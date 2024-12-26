<!--
 * @Author: your name
 * @Date: 2024-12-26 11:57:56
 * @LastEditTime: 2024-12-26 11:57:57
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/chatList copy 2.vue
-->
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
          :size-dependencies="[item]"
          class="message"
        >
          <!-- {{ item }} -->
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
    // console.log("scroller is not null");
    // scroller.value.scrollToBottom();
    // console.log('chatListObj.value.length',chatListObj.value.length)
    nextTick(() => {
      setTimeout(() => {
        console.log("11111");
        console.log("chatListObj.value.length", chatListObj.value.length);
        console.log("scroller.value");
        const virtualScroller = document.getElementById("virtualScroller");
        console.log("virtualScroller", virtualScroller);
        console.log("virtualScroller scrollTop", virtualScroller.scrollTop);
        console.log(
          "virtualScroller scrollHeight",
          virtualScroller.scrollHeight
        );
        virtualScroller.scrollTop = virtualScroller.scrollHeight + 5000;
      }, 0);

      // scroller.value.scrollToItem(chatListObj.value.length);
    });
  } else {
    console.error("scroller is null");
  }
};

const scrollToBottomNext = () => {
  scrollToBottom();
};

onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
  eventBus.on("scrollToBottomNext", scrollToBottomNext);
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
  eventBus.off("scrollToBottomNext", scrollToBottomNext);
});

const handleScroll = (event) => {
  const { scrollTop, scrollHeight, clientHeight } = event.target;
  console.log("scrollTop", scrollTop);
  console.log("scrollHeight", scrollHeight);
  console.log("clientHeight", clientHeight);
  console.log("event.target", event.target);
  if (scrollTop <= 5) {
    console.log("上滑动加载更多");
    // loadMore();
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

const onUpdate = (
  viewStartIndex,
  viewEndIndex,
  visibleStartIndex,
  visibleEndIndex
) => {
  // 处理更新事件
  console.log(
    "onUpdate",
    viewStartIndex,
    viewEndIndex,
    visibleStartIndex,
    visibleEndIndex
  );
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

  .scroller {
    height: 100%;
    box-sizing: border-box;
    overflow-y: auto;
    // scroll-behavior: auto; /* 默认平滑过渡 */
    border: 1px solid green;
  }
  .message {
    // display: flex;
    // height: 100px;
    // overflow: hidden;
    // padding: 12px 0;
    box-sizing: border-box;
    border: 1px solid red;
    // height: 300px;
  }
}
</style>
