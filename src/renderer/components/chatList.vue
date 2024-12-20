<!--
 * @Author: your name
 * @Date: 2024-12-20 10:39:46
 * @LastEditTime: 2024-12-20 11:23:17
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/chatList copy.vue
-->
<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  reactive,
  watchEffect,
  onUnmounted,
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
console.log("xixi");
//绑定 scroll
const scroller = ref(null);
const updateParts = reactive({
  viewStartIdx: 0,
  viewEndIdx: 0,
  visibleStartIdx: 0,
  visibleEndIdx: 0,
});

const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);
const navInd = computed(() => chatStore.navInd);
// 处理滚动事件
// let lastScrollTop = 0;
let timeoutId = null; // 用于存储 setTimeout 的 ID

// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  console.log("滚动到最底部");
  scroller.value.scrollToBottom();
  console.log("scroller.value", scroller.value);
};
//watch 如何监听nowSession.value.thirdID 和chatListObj.value.length 的变化
// watch(
//   [() => nowSession.value.thirdID, () => chatListObj.value.length],
//   ([newThirdID, newChatListLength], [oldThirdID, oldChatListLength]) => {
//     console.log("xixi", newThirdID, oldThirdID, newChatListLength);
//     if (newThirdID != oldThirdID ) {
//       scrollToBottom();
//     }
//   }
// );

watch(
  () => nowSession.value.thirdID,
  (newThirdID, oldThirdID) => {
    console.log("newThirdID", newThirdID);
    console.log("oldThirdID", oldThirdID);
    setTimeout(() => {
      if (newThirdID != oldThirdID) {
        scrollToBottom();
      }
    }, 100);
  }
);

onMounted(() => {
  //   let virtualScroller = document.getElementById("virtualScroller");
  //   virtualScroller
  //     ? virtualScroller.addEventListener("scroll", handleScroll)
  //     : "";
});
// onMounted(async () => {
//   if (navInd.value === 1) {
//     await nextTick();
//     scroller.value.scrollToBottom();
//   }
// });

// 清理监听器和定时器
onBeforeUnmount(() => {
  // chatListWatcher(); // 停止监听 chatListObj
});
const onResize = () => {
  console.log("111");
  // scrollToBottom();
};
const onUpdate = (
  viewStartIndex,
  viewEndIndex,
  visibleStartIndex,
  visibleEndIndex
) => {
  // updateParts.viewStartIdx = viewStartIndex;
  // updateParts.viewEndIdx = viewEndIndex;
  // updateParts.visibleStartIdx = visibleStartIndex;
  // updateParts.visibleEndIdx = visibleEndIndex;
};
const changeMessage = () => {};

const handleScroll = (event) => {
  const { scrollTop, scrollHeight, clientHeight } = event.target;
  console.log("scrollTop", scrollTop);
  console.log("scrollHeight", scrollHeight);
  console.log("clientHeight", clientHeight);
  if (scrollTop <= 5) {
    console.log("上滑动加载更多");
    loadMore();
  }
  // console.log("lastScrollTop", lastScrollTop);
  // console.log("scrollTop", scrollTop);
  // if (scrollTop < lastScrollTop) {

  // } else {
  //   console.log("哈哈");
  // }
  // lastScrollTop = scrollTop <= 5 ? 0 : scrollTop; // For Mobile or negative scrolling
  // 检查是否滚动到达顶部
};

const loadMore = async () => {
  if (chatListObj?.value[0]?.msgTime) {
    const msgTime = chatListObj.value[0].msgTime;
    const list = await chatStore.setChatList({
      msgTime,
      thirdID: nowSession.value.thirdID,
    });
    scroller.value.scrollToItem(list.length - 1);
  }
};
const handleStart = () => {
  console.log("开始");
};
const handleEnd = () => {
  console.log("结束");
};
</script>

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
          :title="`Click to change message ${index}`"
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

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: hidden;
  border: 1px solid red;
  box-sizing: border-box;

  .scroller {
    height: 100%;
    border: solid 1px #42b983;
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
    padding: 12px;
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
