<template>
  <div class="chat-list" id="chat-list">
    <LoadingComponent v-if="loading" />
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj"
      :minSize="20"
      ref="scroller"
      @scroll="handleScroll"
      :buffer="300"
      :estimateSize="80"
      :keeps="40"
      id="chat-list-vir"
    >
      <template #default="{ itemData, index }">
        <chatItem
          :key="itemData.clientMsgID"
          :chatItem="itemData"
          :lastItemTime="getLastItemTime(index)"
          @media-loaded="handleMediaLoaded"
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
  watch
} from "vue";
import { useChatStore } from "@/store/pinia";
import chatItem from "./chatItem.vue";
import LoadingComponent from "./LoadingComponent.vue";
import eventBus from "../common/utils/eventBus.js";
import { VirtList } from "vue-virt-list";
import { changeSessionTable } from "@/common/utils/ipcRendererEvents";
import { useAsyncData } from "@/api";
import { setOrUpdateGroupUserAll } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { getUserInfo, getState, setState } from "@/store";
const { ipcRenderer } = window.electron;
const userInfoList = ref([]);

const scroller = ref(null);
const chatStore = useChatStore();
const chatListObj = computed(() => {
    const list = chatStore.chatList;
    const userList = userInfoList.value;
    // 查询用户信息
    list .forEach(item=>{
        const user = userList.find(u=> u.userId === item.senderId);
        if(user) item.userName = user.userName;
    })
    return list;
});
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
  if (isScrolledToBottom.value) {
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
const isScrolledToBottom = ref(true);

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
    isScrolledToBottom.value = true;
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
  const { scrollTop, scrollHeight, clientHeight } = event.target;
  const scrollDiff = lastScrollTop - scrollTop;
  
  // 检测是否滚动到底部
  isScrolledToBottom.value = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
  
  if (scrollDiff > 0 && scrollDiff < 200 && scrollTop <= 50) {
    debouncedLoadMore();
  }
  
  lastScrollTop = scrollTop;
};

// 监听聊天列表变化，自动滚动到底部
// watch(() => chatListObj.value.length, (newVal, oldVal) => {
//   if (newVal > oldVal && isScrolledToBottom.value) {
//     nextTick(() => {
//       scrollToBottom();
//     });
//   }
// }, { flush: 'post' });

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

watch(()=> nowSession.value.ID,async ()=>{
  //查找群主用户列表
  // 1为群组
  if(nowSession.value.thirdType != 1) return;
  let userList = await ipcRenderer.invoke("getGroupUserByGroupId",nowSession.value.thirdID);
  if(userList.length > 0){
      userInfoList.value = userList;
  }else{
    console.log("群用户信息未找到本地数据,从远端查询");
    const userInfo = await getUserInfo();
    useAsyncData("groupGroupInfo", {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
    }).then((res) => {
      if (res.resultCode == 200) {
        setOrUpdateGroupUserAll({
          groupInfo: res.content.groupInfo,
          thirdID: nowSession.value.thirdID,
        });
        userList = res.content.groupInfo.userList;
        userInfoList.value = userList;
      }
    })
  }

},{immediate:true})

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
