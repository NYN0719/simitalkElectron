<template>
  <div class="chat-list" id="chat-list" :class="{paddingLeft:nowSession.thirdType==2}">
    <LoadingComponent v-if="loading" style="position:absolute;width:100%" />
    <VirtList
      itemKey="clientMsgID"
      :list="chatListObj.concat({msgType:'system',clientMsgID:'system',msgTime:Date.now()})"
      :minSize="50"
      ref="scroller"
      @scroll="handleScroll"
      :buffer="300"
      id="chat-list-vir"
      @itemResize="scrollerItemResize"
    >
      <template #default="{ itemData, index }">
        <chatItemSystemNotice
          v-if="itemData.sessionID === 'system'"
          :chatItem="itemData"
        />
        <chatItem
          v-else
          :key="itemData.clientMsgID"
          :chatItem="itemData"
          :lastItemTime="getLastItemTime(index)"
          @addFriend="addFriend"
        />
        <SensitiveWordsCheck :msg="itemData" />
      </template>
    </VirtList>
    <div v-if="nowSession.thirdType != 2 && chatStore.unreadInfo.unreadCount > 4" class="unread-reminder" @click="locateUnreadMsg">
      <img src="@/assets/doubleArrow.svg" />
      {{unreadInfo.unreadCount>99?'99+':unreadInfo.unreadCount}} {{ getI18nPath("unreadMsg") }}
    </div>
    <div v-if="nowSession.thirdType != 2 && unreadInfo.unreadNewMsgCount > 0" class="newMsg-reminder" @click="locateNewMsg">
      <img src="@/assets/doubleArrow.svg" />
      {{unreadInfo.unreadNewMsgCount>99?'99+':unreadInfo.unreadNewMsgCount}} {{ getI18nPath("newMsg") }}
    </div>
    <div v-if="nowSession.thirdType == 2 && chatStore.unreadInfo.unreadCount > 1" class="system-notice-reminder" @click="readAllSystemNotice">
      {{ getI18nPath("systemNoticeAllRead") }}
    </div>
    <AddFriendReqDialog v-if="nowSession.thirdType != 2" v-model:visible="addFriendShow" :userId="nowSession.thirdID" />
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
import { delay } from "../common/utils";
import chatItem from "./chatItem.vue";
import LoadingComponent from "./LoadingComponent.vue";
import SensitiveWordsCheck from "./sensitiveWordsCheck.vue";
import eventBus from "../common/utils/eventBus.js";
import { VirtList } from "vue-virt-list";
import useI18nPath from "@/hook/useI18n";
import AddFriendReqDialog from "./addFriendReqDialog.vue";
import chatItemSystemNotice from "./chatItems/chatItemSystemNotice.vue";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const scroller = ref(null);
const chatStore = useChatStore();
const chatListObj = computed(() => chatStore.chatList);
const nowSession = computed(() => chatStore.nowSession);
const unreadInfo = computed(() => chatStore.unreadInfo);
const observer = ref(null);
const addFriendShow = ref(false);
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
    chatStore.updateUnreadInfo({
        unreadNewMsg: "",
        unreadNewMsgCount: 0,
    })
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
        let last = chatListObj.value[list.length-1]
        if(last.sessionID === "system"){
          last = chatListObj.value.findLast(item => item.sessionID === "system")
        }
        document.getElementById(last.clientMsgID)?.scrollIntoView({ block: 'start',inline: 'nearest' })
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
const addFriend = () => {
  addFriendShow.value = true
}
onMounted(() => {
  eventBus.on("scrollToBottom", scrollToBottom);
  eventBus.on("scrollToMessage", scrollToMessage);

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
    console.log("定位消息ID:", newVal);
        // 循环检测直到页面上出现要查找的节点，然后滚动到视口内
    const scrollToTarget = () => {
      const targetElement = document.getElementById(newVal);
        if (targetElement) {
            console.log("定位到消息ID:", newVal);
            setTimeout(()=>{
                targetElement.scrollIntoView({inline: 'nearest',block:"center"});
              setTimeout(()=>{
                chatStore.locateClientMsgId = null; // 清除定位ID
              },1000)
            },50)

        } else {
          // 如果没有找到目标元素，100ms后再次尝试
          setTimeout(scrollToTarget, 20);
        }
    };

    // 开始检测
    setTimeout(scrollToTarget, 20);
  }
});

function scrollerItemResize(){
    return;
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

watch(chatListObj, (newVal) => {
    observer.value = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting || entry.intersectionRatio > 0) {
          // console.log('元素进入视口',entry.target.id,chatStore.unreadInfo.unreadNewMsg);
          if(entry.target.id === chatStore.unreadInfo.earliestUnreadMsg){
            chatStore.updateUnreadInfo({
              earliestUnreadMsg: "",
              unreadCount: 0
            });
          }
          if(entry.target.id === chatStore.unreadInfo.unreadNewMsg){
            console.log('clear new msg');
            chatStore.updateUnreadInfo({
              unreadNewMsg: "",
              unreadNewMsgCount: 0
            });
          }
        } else {
          // console.log('元素离开视口');
        }
      });
    }, {
      threshold: 0 // 0表示只要有像素进入视口就触发
    });
  
    nextTick(() => {
      const elements = document.querySelectorAll('.chat-item-box');
      elements.forEach(element => observer.value.observe(element));
    });
}, { immediate: true });

function locateUnreadMsg() {
  if (unreadInfo.value.unreadCount > 0) {
    const sessionID = chatStore.nowSession.thirdID;
    const chatList = chatStore.chatList;
    const loadedMsg = chatList.find((item) => item.clientMsgID === unreadInfo.value.earliestUnreadMsg);
    if(loadedMsg){
      chatStore.locateClientMsgId = loadedMsg.clientMsgID;
    }else{
      chatStore.getChaList({ thirdID:chatStore.nowSession.thirdID, isFirst: true, locateMsgId: unreadInfo.value.earliestUnreadMsg});
      chatStore.locateClientMsgId = unreadInfo.value.earliestUnreadMsg;
    }
    setTimeout(()=>{
      chatStore.updateUnreadInfo({
        earliestUnreadMsg: "",
        unreadCount: 0,
        thirdID:sessionID,
        checkThirdID: true
      });
    },1000)
  }
}

function locateNewMsg(){
    
    const chatList = chatStore.chatList;
    const loadedMsg = chatList.find((item) => item.clientMsgID === unreadInfo.value.unreadNewMsg);
    if(loadedMsg){
      chatStore.locateClientMsgId = loadedMsg.clientMsgID;
    }else{
      // chatStore.getChaList({ thirdID:chatStore.nowSession.thirdID, isFirst: true, locateMsgId: unreadInfo.value.unreadNewMsg});
      // chatStore.locateClientMsgId = unreadInfo.value.unreadNewMsg;
      chatStore.changeNowSession({
        thirdID: chatStore.nowSession.thirdID,
        chartType: chatStore.nowSession.thirdType,
        sessionPic: chatStore.nowSession.sessionPic,
        sessionName: chatStore.nowSession.sessionName,
        locateMsgId: unreadInfo.value.unreadNewMsg,
        isFirst: true
      });
    }
  
}

function readAllSystemNotice(){
  chatStore.updateChatList(chatStore.chatList.map(item => {
    if(item.sessionID === "system"){
      return {
        ...item,
        isUnread: 0
      }
    }
    return item;
  }));

  chatStore.updateUnreadInfo({
    unreadCount: 0,
    thirdID: chatStore.nowSession.thirdID,
  });


  chatStore.updateChatList([...chatStore.chatList, {clientMsgID:123}]);
  window.electron.ipcRenderer.send("readAllSystemNotice");
}

</script>

<style scoped lang="less">
.chat-list {
  width: 100%;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  position: relative;
  padding-right: 4px;
}
.paddingLeft{
  padding-left: 40px;
}
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}

.unread-reminder,.newMsg-reminder {
  position: absolute;
  top: 16px;
  right: 0;
  background: #FFF;
  color: #1677ff;
  padding: 8px 10px 8px 20px;
  border-radius: 16px 0 0 16px;
  font-size: 16px;
  font-weight: 400;
  z-index: 10;
  box-shadow: 0 2px 8px rgba(22,119,255,0.12);
  display: flex;
  align-items: center;
  cursor: pointer;
  img{
    width: 20px;
    height: 20px;
  }
}

.newMsg-reminder{
  top: auto;
  bottom: 16px;
}
.newMsg-reminder img{
  transform: rotate(180deg);
}
.system-notice-reminder{
  position: absolute;
  top: 16px;
  right: 0;
  background: #FFF;
  color: #1677ff;
  padding: 8px 10px 8px 20px;
  border-radius: 16px 0 0 16px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(22,119,255,0.12);
}
</style>
