<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  reactive,
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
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
const shouldScrollToBottom = ref(false);
let timeoutId = null; // 用于存储 setTimeout 的 ID

// 定义一个方法，将滚动条滚动到最底端
// const scrollToBottom = () => {
//   const scrollable = document.getElementById("chat-list");
//   if (scrollable) {
//     scrollable.scrollTop = scrollable.scrollHeight; // 滚动到最底部
//   }
// };

// 监听 nowSession 的变化
const nowSessionWatcher = watch(
  () => nowSession.value.thirdID,
  async (newValue) => {
    await nextTick();
    timeoutId = setTimeout(() => {
      // scrollToBottom();
      scroller.value.scrollToBottom()
    }, 0);
  }
);

// 监听 chatListObj 的变化
const chatListWatcher = watch(
  () => chatListObj.value.length,
  async () => {
    await nextTick();
    timeoutId = setTimeout(() => {
      // scrollToBottom();
      scroller.value.scrollToBottom()
    }, 0);
  }
);

onMounted(async () => {
  if (navInd.value === 1) {
    await nextTick();
    // scrollToBottom();
    scroller.value.scrollToBottom()
  }
});

// 清理监听器和定时器
onBeforeUnmount(() => {
  nowSessionWatcher(); // 停止监听 nowSession
  chatListWatcher(); // 停止监听 chatListObj
  clearTimeout(timeoutId); // 清理定时器
});
const onResize = () => {
  console.log('111')
  scroller.value.scrollToBottom()

};
const onUpdate = (
  viewStartIndex,
  viewEndIndex,
  visibleStartIndex,
  visibleEndIndex
) => {
  // scroller.value.scrollToBottom()
  updateParts.viewStartIdx = viewStartIndex;
  updateParts.viewEndIdx = viewEndIndex;
  updateParts.visibleStartIdx = visibleStartIndex;
  updateParts.visibleEndIdx = visibleEndIndex;
};
const changeMessage = () => {};
</script>

<template>
  <div class="chat-list" id="chat-list">
    <div class="dynamic-scroller-demo">
      <div class="toolbar">
        <span
          >({{ updateParts.viewStartIdx }} - [{{
            updateParts.visibleStartIdx
          }}
          - {{ updateParts.visibleEndIdx }}] -
          {{ updateParts.viewEndIdx }})</span
        >
      </div>
      <DynamicScroller
        :items="chatListObj"
        :min-item-size="20"
        :emit-update="true"
        class="scroller"
        ref="scroller"
        @resize="onResize"
        @update="onUpdate"
        
        key-field="clientMsgID"
      >
        <template #before>
          <div class="notice">The message heights are unknown.</div>
        </template>
        <!-- <template #after>
          <div class="notice">You have reached the end.</div>
        </template> -->
        <template #default="{ item, index, active }">
          <DynamicScrollerItem
            :item="item"
            :active="active"
            :data-index="index"
            :data-active="active"
            :title="`Click to change message ${index}`"
            class="message"
            @click="changeMessage(item)"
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
  </div>
</template>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 12px;
  overflow-y: scroll;
  .dynamic-scroller-demo {
    height: 100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .scroller {
    flex: auto 1 1;
  }

  .scroller {
    border: solid 1px #42b983;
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
