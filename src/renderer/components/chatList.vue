<template>
  <div class="chat-list" id="chat-list">
    <LoadingComponent v-if="loading" style="position:absolute;width:100%" />
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj"
      :minSize="50"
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
    <div class="unread-reminder">未读消息</div>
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

// 处理媒体加载完成事件
const handleMediaLoaded = () => {
  // 如果是最新消息，滚动到底部
  if (chatStore.chatListIsScrolledToBottom) {
    nextTick(() => {
      scrollToBottom();
    });
  }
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
  document.getElementById('chat-list-vir').scrollTop = 9999999

  // scroller.value.scrollToBottom();
  // chatStore.chatListIsScrolledToBottom = true;
  // 添加延迟，确保媒体内容已加载
  setTimeout(() => {
    scroller.value?.scrollToBottom();
    document.getElementById('chat-list-vir').scrollTop = 9999999
    chatStore.chatListIsScrolledToBottom = true;
  },50)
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

    const msgTime = type==="after"?chatListObj.value[chatListObj.value.length-1].msgTime:chatListObj.value[0].msgTime;
    const list = await chatStore.getChaList({
      msgTime,
      thirdID: nowSession.value.thirdID,
      beforeOrAfter: type
    });

    if (type != "after" && list?.length && scroller.value) {
      await nextTick();
      // 不用组件scrollToIndex，因为组件会计算位置，导致多选消息跳转位置上移
      // scroller.value.scrollToIndex(list.length);
      if(list.length > 0){
        const last = chatListObj.value[list.length-1]
        document.getElementById(last.clientMsgID).scrollIntoView({ block: 'start',inline: 'nearest' })
      }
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
  if(!isMounted.value) return;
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
const scrollToMessage = (clientMsgID) => {
  const message = chatListObj.value.find(item => item.clientMsgID === clientMsgID);
  if(message){
    nextTick(() => {
      document.getElementById(message.clientMsgID).scrollIntoView({ block: 'start',inline: 'nearest' })
    })
  }
}
onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
  eventBus.on("scrollToMessage", scrollToMessage);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        console.log('元素进入视口');
      } else {
        console.log('元素离开视口');
      }
    });
  }, {
    threshold: 0 // 0表示只要有像素进入视口就触发
  });

  const target = document.querySelectorAll('.chat-item-box');
  // observer.observe(target);

  // 初始化时滚动到底部
  nextTick(() => {
    scrollToBottom(true);
  });
});

onBeforeUnmount(() => {
  eventBus.off("scrollToBottom", scrollToBottom);
  eventBus.off("scrollToMessage", scrollToMessage);
});

watch(() => chatStore.locateClientMsgId, (newVal, oldVal) => {
  if(newVal && newVal !== oldVal) {
    console.log("定位到消息ID:", newVal);
    nextTick(() => {
      setTimeout(() => {
        document.getElementById(newVal).scrollIntoView({ block: 'center',inline: 'nearest' });  
        setTimeout(()=>{
          chatStore.locateClientMsgId = null; // 清除定位ID
        },1000)
      }, 100);
    });
  }
});

function scrollerItemResize(){
    if(chatStore.locateClientMsgId){
      setTimeout(() => {
        document.getElementById(chatStore.locateClientMsgId).scrollIntoView({ block: 'center',inline: 'nearest' });
      },10)
    }
}
const isMounted = ref(false);
// 是否渲染完成，用于判断是否可以监听滚动
watch(()=>chatStore.isGetChatListFinish,(val)=>{
  if(val){
    isMounted.value = false;
    setTimeout(()=>{
      isMounted.value = true;
    },100)
  }
},{
  immediate: true
})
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

.unread-reminder {
  position: absolute;
  top: 16px;
  right: 24px;
  background: rgba(22, 119, 255, 0.18);
  color: #1677ff;
  padding: 6px 16px;
  border-radius: 16px;
  font-size: 14px;
  font-weight: 500;
  z-index: 10;
  box-shadow: 0 2px 8px rgba(22,119,255,0.12);
  border: 2px solid #1677ff;
}
</style>
