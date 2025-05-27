<script setup>
import { formatTimestamp } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
import { getState, setState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { changeSessionTable } from "@/common/utils/ipcRendererEvents";
import playvoice from "@/components/playvoice.vue";
import SessionAvatar from "@/components/SessionAvatar.vue";
import { getFriendListAndGroupList } from "@/common/utils/init";
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from "vue";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import SessionMenu from "./sessionMenu.vue";
import SessionListItem from "@/components/sessionListItem.vue";
import icon_btn_fold from '@/assets/images/icon_btn_fold.png';

const { ipcRenderer } = window.electron;
const chatStore = useChatStore();
// 右键菜单的对象
const contextItem = ref(null);
const contextPosition = ref({x:0,y:0});
const isTopListFold = ref(false);
const currSessionPos = ref('topUnreadList');

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const sessionCallIds = computed(() => {
  return ref(chatStore.sessionCallIds).value;
});
const sessionList = computed(() => {
  return ref(chatStore.sessionList).value;
});
watch(
  () => sessionList.value.length,
  async (newLength, oldLength) => {
    await getFriendListAndGroupList();
    // 在这里可以执行其他操作，比如更新 UI 或者发送请求
  }
);

const emit = defineEmits(["getList","getUserOrGroupInfo"]);
const lastSelectedTime = ref(0);
const selectedThirdID = ref(null); // 新增状态标志
// 设置会话列表用户最后读取时间
const setSssionListUserReadTime = async (items) => {
  const now = Date.now();
  const sessionListMap = await getState('sessionListMap') ??{}
  sessionListMap[items.thirdID]=JSON.parse(JSON.stringify(items))
  sessionListMap[items.thirdID].userLastReadTime = now
  // console.log('------------设置会话列表用户最后读取时间:', now, new Date(now).toLocaleString())
  setState(sessionListMap,"sessionListMap")
}
const currentUnreadNum = ref(0)
const selectSession = async (items,type) => {
  currentUnreadNum.value = items.unreadNum??0
 
  const now = Date.now();
  // 更新用户最后读取时间
  setSssionListUserReadTime(items)
  if (now - lastSelectedTime.value <= 300) return; // 防抖
  if(items.isTop){
      if(items.unreadNum>0) currSessionPos.value = "topUnreadList";
      if(items.unreadNum==0) currSessionPos.value = "topCanFoldList";
  }else{
      currSessionPos.value = "topUnreadList";
  }
  chatStore.setQuoteContent({});
  if (chatStore.lastSelectedThirdID === items.thirdID) {
    // items.unreadNum = 0;
    const newItems = JSON.parse(JSON.stringify(items))
    newItems.unreadNum = 0;
    updateSessionobj(newItems);
    // 同一会话只清除未读消息
    chatStore.clearsessionCallIds(items.thirdID);
    return;
  }
  // 更新会话状态
  chatStore.setNowSession(items);
  lastSelectedTime.value = now;
  chatStore.setLastSelectedThirdID(items.thirdID);

  chatStore.setMultiSelect(false);
  // 处理群组信息
  if (items.thirdType === 1) {
    const groupList = (await getState("groupList")) || [];
    if (groupList.length > 0) {
      const nowGroup = groupList
        .flatMap((group) => group.data)
        .find((item) => item.id === items.thirdID);
      chatStore.setNowGroup(nowGroup);
    }
  }
  
  // 加载消息列表
  try {
     await chatStore.getChaList({ 
      thirdID: items.thirdID, 
      isFirst: true,
      keepPosition: true // 添加标记以保持滚动位置
    });
    // 更新未读状态
    emit("getList");
    chatStore.clearsessionCallIds(items.thirdID);
    
  } catch (err) {
    console.error("获取消息列表失败:", err);
  } finally {
    setSssionListUserReadTime(items)
    const newItems = JSON.parse(JSON.stringify(items))
    // items.unreadNum = 0
    newItems.unreadNum = 0;
    updateSessionobj(newItems);
    // console.log('------------更新未读状态:', new Date().getTime(), new Date().toLocaleString())
    emit('getUserOrGroupInfo')
  }
}


// 添加滚动到选中会话的方法
const scrollToSelectedSession = (thirdID) => {
  const sessionElement = document.querySelector(
    `[data-session-id="${thirdID}"]`
  );
  if (sessionElement) {
    sessionElement.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
};
// 右键左侧会话列表弹出menu
const showSessionMenu = (event, item) => {
  return false;
  contextItem.value = item;
  contextPosition.value = {x:event.pageX,y:event.pageY};
};

const searchText = ref(""); // 搜索
// 过滤左侧消息列表
const filterSession = computed(() => {
  // 过滤会话
  return sessionList.value.filter((item) => {
    return !item.isTop && item.sessionName
      ?.toLowerCase()
      .includes(searchText.value.toLowerCase())
      
  });
  
});
const topSessionList = computed(()=>{
  return sessionList.value.filter((item) => {
    return !!item.isTop && item.sessionName
      ?.toLowerCase()
      .includes(searchText.value.toLowerCase())
      
  });
})

const topSessionCanFoldList = computed(()=>{
  return topSessionList.value.filter(item=> {
    if(item.ID === nowSession.value.ID){
        return currSessionPos.value =="topCanFoldList" && item.unreadNum == 0
    }
    return item.unreadNum == 0
  })
})

const topSessionUnReadList = computed(()=>{
  return topSessionList.value.filter(item=> {
      if(item.ID === nowSession.value.ID && currSessionPos.value =="topUnreadList"){
          return true;
      }
      return item.unreadNum > 0
  })
})


const setDefaultAvatar = (event) => {
  event.target.src = "../assets/images/mrPoto.png";
};
// 在组件的 mounted 钩子中添加事件监听
onMounted(async () => {
  isTopListFold.value = await getState('sessionListFoldStatus');
  window.electron.ipcRenderer.on("scrollToSession", (event, thirdID) => {
    scrollToSelectedSession(thirdID);
  });
});

// 在组件的 unmounted 钩子中移除事件监听
onUnmounted(() => {
  window.electron.ipcRenderer.removeAllListeners("scrollToSession");
});
const filterSessionList = computed(()=>{
  return sessionList.value.filter(item=>{
    return item.sessionName?.toLowerCase().includes(searchText.value.toLowerCase())
  })
})

defineExpose({currentUnreadNum})
</script>
<template>
  <div class="sidebar-top">
    <el-input
      v-model="searchText"
      class="sidebar-top-search"
      placeholder="搜索"
    >
      <template #prefix>
        <el-icon class="el-input__icon"><search /></el-icon>
      </template>
    </el-input>
  </div>

  <template v-if="searchText">
    <ul class="session-list ">
      <SessionListItem
        v-for="item in filterSessionList"
        :key="item.thirdType+'_'+item.thirdID"
        :item="item"
        :nowSession="nowSession"
        :sessionCallIds="sessionCallIds"
        :showSessionMenu="showSessionMenu"
        :selectSession="selectSession"
        type="unReadList"
    />
    </ul>
  </template>
  <template v-else>
  <ul class="session-list topList" v-if="false">
    <SessionListItem
      v-for="item in topSessionUnReadList"
      :key="item.thirdType+'_'+item.thirdID"
      :item="item"
      :nowSession="nowSession"
      :sessionCallIds="sessionCallIds"
      :showSessionMenu="showSessionMenu"
      :selectSession="selectSession"
      type="unReadList"
    />
  </ul>
  <ul class="session-list topList" v-if="!isTopListFold">
    <SessionListItem
      v-for="item in topSessionUnReadList.concat(topSessionCanFoldList)"
      :key="item.thirdType+'_'+item.thirdID"
      :item="item"
      :nowSession="nowSession"
      :sessionCallIds="sessionCallIds"
      :showSessionMenu="showSessionMenu"
      :selectSession="selectSession"
      type="canFoldList"
    />
  </ul>
  <div class="foldButton" v-if="topSessionList.length>5" @click="()=> {isTopListFold = !isTopListFold; setState(isTopListFold,'sessionListFoldStatus')}">
    <div>
      <img height="25" width="25" src="../assets/images/icon_btn_fold.png">
      {{!isTopListFold?'折叠置顶聊天':`${topSessionCanFoldList.length}个置顶聊天` }}
    </div>
    
    <el-icon>
      <ArrowDown style="color:#7b7b7b;" v-if="isTopListFold" />
      <ArrowUp style="color:#7b7b7b;" v-else />
    </el-icon>
  </div>
  <ul class="session-list">
    <SessionListItem
      v-for="item in filterSession"
      :key="item.thirdType+'_'+item.thirdID"
      :item="item"
      :nowSession="nowSession"
      :sessionCallIds="sessionCallIds"
      :showSessionMenu="showSessionMenu"
      :selectSession="selectSession"
      type="normalList"
    />
  </ul>
  </template>
  <playvoice></playvoice>
  <SessionMenu 
    v-if="!!contextItem" 
    :contextItem="contextItem" 
    :contextPosition="contextPosition"
    @hide="()=>{contextItem = null;}"
    >
  </SessionMenu>
</template>
<style scoped lang="less">
.sessionMsg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .miandarao {
    width: 24px;
    height: 20px;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
    }
  }
}

.session-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  height: calc(100% - 56px);
  width: 100%;
  &.topList{
    height: auto;
    transition: height 0.3s ease;
  }
  li.act {
    background-color: #dedede;
  }
  li.act1 {
    background-color: #eaeaea;
  }
  li {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    height: 74px;
    min-height: 74px;
    box-sizing: border-box;
    padding: 10px 15px;
    .img-head {
      width: 39px;
      height: 39px;
      margin-right: 10px;
      position: relative;
      img {
        width: 100%;
        height: 100%;
        border-radius: 13px;
      }
      .session-list-info-unread {
        position: absolute;
        top: 0;
        right: 0;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background-color: #ff0000;
        color: #fff;
        font-size: 10px;
        text-align: center;
        line-height: 16px;
        transform: translate(50%, -50%);
      }
    }
    .session-list-box {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: space-between;
      width: calc(100% - 49px);
      height: 39px;
      .session-list-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        .session-list-info-name {
          width: calc(100% - 70px);
          line-height: 20px;
          font-size: 16px;
          color: #1a1a1a;
          font-weight: 500;
          text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap; /*让文字不换行*/
          overflow: hidden; /*超出要隐藏*/
        }
        .session-list-info-time {
          width: 70px;
          font-size: 11px;
          color: #737373;
          text-align: right;
        }
      }
      .session-list-msg {
        width: 90%;
        line-height: 16px;
        font-size: 13px;
        color: #737373;
        text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
        white-space: nowrap; /*让文字不换行*/
        overflow: hidden; /*超出要隐藏*/
      }
    }
  }
  li.act:hover {
    background-color: #dedede;
  }
  li:hover {
    background-color: #eeeeee;
  }
}
.foldButton{
  height: 50px; width: 100%; padding: 10px 15px; position: sticky; bottom: 0; box-sizing: border-box; display: flex; align-items: center; background-color: #eaeaea; justify-content: space-between; cursor: pointer;
    border-top: 1px solid #E0E0E0;
  &>div{display: flex; gap: 15px; align-items: center; color: #737373; }
}
.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 15px;
  box-sizing: border-box;
  position: sticky;
  top: 0;
  z-index: 1;
  background: #fff;
  .el-icon-menu {
    width: 1.5em;
    height: 1.5em;
    cursor: pointer;
  }
}
:deep(.el-input__wrapper) {
  background: #eaeaea !important;
  border-radius: 6px !important;
  outline: none !important;
}
</style>
