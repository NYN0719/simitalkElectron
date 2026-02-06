<script setup>
import { formatTimestamp } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
import { getState, setState, getUserInfo } from "@/store";
import { setUserState, getUserState } from "@/store/userStore";
import { useAsyncData } from "@/api";
import { changeSessionTable } from "@/common/utils/ipcRendererEvents";
import playvoice from "@/components/playvoice.vue";
import SessionAvatar from "@/components/SessionAvatar.vue";
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from "vue";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import SessionMenu from "./sessionMenu.vue";
import SessionListItem from "@/components/sessionListItem.vue";
import icon_btn_fold from '@/assets/images/icon_btn_fold.png';
import {getHistoryChat} from "@/common/utils/ipcRender/ipcRenderChat";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { getAllUtilsTransData } from "@/common/utils/translate";
import useTranslate from "@/hook/useTranslate";
const props = defineProps({
  groupDetail: {
    type: Object,
  }
});



const allUtilsTransData = ref(getAllUtilsTransData())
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
  // return ref(chatStore.sessionList).value
  const list = JSON.parse(JSON.stringify(chatStore.sessionList));
  const draftList = chatStore.draftList;
  draftList.forEach(item=>{
    const a = list.find(l=> l.thirdID === item.thirdID && l.thirdType === item.thirdType);
    if(a){
      a.draft = item;
    }else{
      chatStore.delSessionDraft({thirdID:item.thirdID,thirdType: item.thirdType})
    }

  })

  const draftMap = new Map(draftList.map(d => [`${d.thirdID}_${d.thirdType}`, d.time]));

  list.sort((a, b) => {
    // 计算优先级
    const aPriority = (a.isSpecial && a.unreadNum >0) || (a.isCallShow && !a.isCallAll) ? 1 : 0;
    const bPriority = (b.isSpecial && b.unreadNum >0) || (b.isCallShow && !b.isCallAll) ? 1 : 0;

    // // 如果优先级不同，按优先级降序排序
    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }

    // 优先级相同，按时间降序排序
    const aTime = draftMap.get(`${a.thirdID}_${a.thirdType}`) || a.sessionTime;
    const bTime = draftMap.get(`${b.thirdID}_${b.thirdType}`) || b.sessionTime;
    if(aTime === bTime) return a.thirdID - b.thirdID;
    return bTime - aTime;
  });
  
  return ref(list).value;
});

watch(()=>props.groupDetail?.groupType,()=>{
  if(!props.groupDetail?.groupType){
    chatStore.delSessionDraft({thirdID:nowSession.value.thirdID,thirdType: nowSession.value.thirdType})
  }
})

const emit = defineEmits(["getList","getUserOrGroupInfo"]);
const lastSelectedTime = ref(0);
// 设置会话列表用户最后读取时间
const setSssionListUserReadTimeAndTranslateAuto = async (items) => {
  const now = Date.now();
  const sessionListMap = await getUserState('sessionListMap') ?? {}
    delete items.draft;
  if(sessionListMap[items.thirdID]){
    sessionListMap[items.thirdID] = {
      ...sessionListMap[items.thirdID],
      ...items,
      userLastReadTime: now
    }
  }else{
    sessionListMap[items.thirdID]=JSON.parse(JSON.stringify(items))
    sessionListMap[items.thirdID].userLastReadTime = now
    // 默认关闭自动翻译，群组调用接口，会更新自动翻译开关
    sessionListMap[items.thirdID].autoTranslate = false
  }
   setUserState("sessionListMap",sessionListMap)
}
const currentUnreadNum = ref(0)
const selectSession = async (items) => {
  currentUnreadNum.value = items.unreadNum??0
  const now = Date.now();
  if (now - lastSelectedTime.value <= 300) return; // 防抖
  const lastSelectedThirdID = chatStore.lastSelectedThirdID;
  if(items.thirdType != 2){
    //清空所有未读消息
    await ipcRenderer.send("clearSessionMsgUnreadStatus", { 
      thirdID: chatStore.nowSession.thirdID, 
      thirdType: chatStore.nowSession.thirdType ,
      clearSessionCount: true,
    });
    chatStore.clearUnreadInfo(chatStore.nowSession.thirdID);
  }
  if(chatStore.nowSession.thirdID == items.thirdID){
    chatStore.setNowSession({})
    chatStore.setLastSelectedThirdID(null);
  }
  if(items.isTop){
      if(items.unreadNum>0) currSessionPos.value = "topUnreadList";
      if(items.unreadNum==0) currSessionPos.value = "topCanFoldList";
  }else{
      currSessionPos.value = "topUnreadList";
  }
  chatStore.setQuoteContent({});
  if (lastSelectedThirdID === items.thirdID) {
    if(items.thirdType != 2) items.unreadNum = 0;
    const copyItems = {...items};
    delete copyItems.draft;
    updateSessionobj(copyItems);
    // 同一会话只清除未读消息
    chatStore.clearsessionCallIds(items.thirdID);
      // 更新用户最后读取时间
    setSssionListUserReadTimeAndTranslateAuto(items)
    return;
  }
  _stat.push("changeSession",`${items.thirdType==1?'group':'friend'}_${items.thirdID}`);
  chatStore.setNowSession(items)
  // console.log('切换',Date.now())
  chatStore.getChaList({
      thirdID: items.thirdID, 
      isFirst: true,
      keepPosition: true, // 添加标记以保持滚动位置
      latest: true
    });
    // console.log('调用pinia',Date.now())
  lastSelectedTime.value = now;
  chatStore.setLastSelectedThirdID(items.thirdID);
  chatStore.setMultiSelect(false);
  
  // 处理群组信息
  if (items.thirdType === 1) {
    chatStore.loadGroupPinnedMessages(items.thirdID)
    const nowGroup = await window.api.getGroupByGroupId(items.thirdID)
    if (nowGroup) {
      chatStore.setNowGroup(nowGroup);
      await nextTick();
    }
  }else if(items.thirdType != 2){
    // 获取是否是好友
    chatStore.getIsFriendFn(items.thirdID)
  }
  // 加载消息列表
  try {
    // await getHistoryChat({ msgTime:Date.now(), thirdID:items.thirdID, thirdType: items.thirdType });
    // 设置会话自动翻译开关
    const { getSessionAutoTranslate } = useTranslate();
    const value = await getSessionAutoTranslate(items.thirdID,items.thirdType);
    chatStore.setChatAutoTranslate(value)
    // 更新未读状态
    emit("getList");
    chatStore.clearsessionCallIds(items.thirdID);
    setSssionListUserReadTimeAndTranslateAuto(items)
  } catch (err) {
    console.error("获取消息列表失败:", err);
  } finally {
    if(items.thirdType != 2) items.unreadNum = 0
    const copyItems = {...items};
    delete copyItems.draft;
    updateSessionobj(copyItems);
     // 获取用户或群组信息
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
  if (!item) return;
  if(item.thirdType == 2) return; // 系统消息不弹菜单
  event.preventDefault();
  event.stopPropagation();
  contextItem.value = item;
  contextPosition.value = { x: event.clientX, y: event.clientY };
};

// 过滤左侧消息列表
const filterSession = computed(() => {
  // 过滤会话
  return sessionList.value.filter((item) => {
    return !item.isTop && item.sessionName
  });

});
const topSessionList = computed(()=>{
  return sessionList.value.filter((item) => {
    return !!item.isTop && item.sessionName
  })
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

const getTopList = ()=>{
 const list = topSessionUnReadList.value.concat(topSessionCanFoldList.value);
  const draftList = chatStore.draftList;
  draftList.forEach(item=>{
    const a = list.find(l=> l.thirdID === item.thirdID && l.thirdType === item.thirdType);
    if(a){
      a.draft = item;
    }

  })

  const draftMap = new Map(draftList.map(d => [`${d.thirdID}_${d.thirdType}`, d.time]));

  list.sort((a, b) => {
    // 计算优先级
    const aPriority = (a.isSpecial && a.unreadNum >0) || (a.isCallShow && !a.isCallAll) ? 1 : 0;
    const bPriority = (b.isSpecial && b.unreadNum >0) || (b.isCallShow && !b.isCallAll) ? 1 : 0;

    // // 如果优先级不同，按优先级降序排序
    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }
    
    // 优先级相同，按时间降序排序
    const aTime = draftMap.get(`${a.thirdID}_${a.thirdType}`) || a.sessionTime;
    const bTime = draftMap.get(`${b.thirdID}_${b.thirdType}`) || b.sessionTime;
    if(aTime === bTime) return a.thirdID - b.thirdID;
    return bTime - aTime;
  });
  
  return list
}


const setDefaultAvatar = (event) => {
  event.target.src = "../assets/images/mrPoto.png";
};
// 在组件的 mounted 钩子中添加事件监听
onMounted(async () => {
  isTopListFold.value = await getState('sessionListFoldStatus');
  window.electron.ipcRenderer.on("scrollToSession", (event, thirdID) => {
    scrollToSelectedSession(thirdID);
  });
  window.electron.ipcRenderer.on("clear-selected-session", () => {
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
  });
});

// 在组件的 unmounted 钩子中移除事件监听
onUnmounted(() => {
  window.electron.ipcRenderer.removeAllListeners("scrollToSession");
  window.electron.ipcRenderer.removeAllListeners("clear-selected-session");
});

defineExpose({currentUnreadNum,selectSession})
</script>
<template>
<div class="sessionListContain" v-custom-scroll>
  <ul class="session-list topList" v-if="isTopListFold">
    <SessionListItem
      v-for="item in topSessionUnReadList"
      :key="item.thirdType+'_'+item.thirdID"
      :item="item"
      :nowSession="nowSession"
      :sessionCallIds="sessionCallIds"
      :showSessionMenu="showSessionMenu"
      :selectSession="selectSession"
      :allUtilsTransData="allUtilsTransData"
      :contextItem="contextItem"
      type="unReadList"
    />
  </ul>
  <ul class="session-list topList" v-if="!isTopListFold">
    <SessionListItem
      v-for="item in getTopList()"
      :key="item.thirdType+'_'+item.thirdID"
      :item="item"
      :nowSession="nowSession"
      :sessionCallIds="sessionCallIds"
      :showSessionMenu="showSessionMenu"
      :selectSession="selectSession"
      :allUtilsTransData="allUtilsTransData"
      :contextItem="contextItem"
      type="canFoldList"
    />
  </ul>
  <div class="foldButton" v-if="topSessionList.length>5" @click="()=> {isTopListFold = !isTopListFold; setState(isTopListFold,'sessionListFoldStatus')}">
    <div>
      <img height="25" width="25" src="../assets/images/icon_btn_fold.png">
      {{!isTopListFold?getI18nPath('foldPinChat'):`${topSessionCanFoldList.length}${getI18nPath('pinChatNumber')}` }}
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
      :allUtilsTransData="allUtilsTransData"
      :contextItem="contextItem"
      type="normalList"
    />
  </ul>
  <playvoice></playvoice>
  <SessionMenu 
    v-if="contextItem" 
    :key="contextItem.thirdType + '_' + contextItem.thirdID"
    :contextItem="contextItem" 
    :contextPosition="contextPosition"
    @hide="()=>{contextItem = null;}"
    />
</div>
</template>
<style scoped lang="less">
.sessionListContain{
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  height: 100%;
  background-color: #f7f7f7;
  overflow-y: scroll;
}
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
  // height: calc(100% - 56px);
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
      width: 36px;
      height: 36px;
      margin-right: 10px;
      position: relative;
      img {
        width: 100%;
        height: 100%;
        border-radius: 12px;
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
        font-size: calc(var(--global-font-size) * 0.625);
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
      height: 36px;
      .session-list-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        .session-list-info-name {
          width: calc(100% - 70px);
          line-height: 20px;
          font-size: var(--global-font-size);
          color: #1a1a1a;
          font-weight: 500;
          text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap; /*让文字不换行*/
          overflow: hidden; /*超出要隐藏*/
        }
        .session-list-info-time {
          width: 70px;
          font-size: calc(var(--global-font-size) * 0.6875);
          color: #737373;
          text-align: right;
        }
      }
      .session-list-msg {
        width: 90%;
        line-height: 16px;
        font-size: calc(var(--global-font-size) * 0.8125);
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

</style>
