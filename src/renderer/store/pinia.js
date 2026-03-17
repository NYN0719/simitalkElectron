// store.js
import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import {
  getChat,
  getGroupChat,
  getHistoryChat,
  getUnReadInfo,
  getSystemNotice
} from "@/common/utils/ipcRender/ipcRenderChat";
import eventBus from "@/common/utils/eventBus";
import { updateSessionobj, updateSessionTable } from "@/common/utils/ipcRendererEvents";
import { getState } from "@/store";
import { getUserState, setUserState } from "@/store/userStore";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE, MESSAGE_TRANSLATE_STATUS, PIN_MESSAGE_CONFIG, isSuccessCode } from "@/constants";
import { useAsyncData } from "@/api";
const { getI18nPath } = useI18nPath("message.renderer.store.pinia");
import { updateChatMsgToTable } from "@/common/utils/ipcRender/ipcRenderChat";
import { FORWARD_MSG_TYPE } from "@/constants";
const { ipcRenderer } = window.electron;
import { getFriendList } from "@/common/utils/init";
import { createMessage } from '@/common/plugins/globalMessage'
import { getChatItemContent } from "@/common/utils/index";
import { getUserInfo } from "@/store";

export const useChatStore = defineStore("SimiTalk", () => {
  const translateMsgMap = ref({});
  const userInfo = ref({});
  const sessionCallIds = ref(new Set());
  const sessionList = ref([]);
  const silentUpdateUnread = ref(false); // 标志位：静默更新未读数，不播放提示音
  const chatList = ref([]);
  const locateClientMsgId = ref(null); //需要定位的消息ID
  const nowSession = ref({}); //当前选择的会话
  const nowGroup = ref({}); //当前选择的群组，用于获取群组成员头像和名称
  const navInd = ref(1); //当前的导航栏索引
  
  const contextMenu = ref({
    //聊天记录右键菜单是否展示和坐标
    show: false,
    x: 0,
    y: 0,
  });
  const chatItem = ref({}); //聊天框右键时选中的聊天记录
  const friendRequestNum = ref(0); //好友请求数量
  const historyEmoji = ref([]); //历史表情
  const reEditChatItem = ref(null); //重新编辑内容
  const userInfoCard = ref({
    //用户信息卡片
    show: false, //是否展示
    x: 0, //坐标
    y: 0,
    userInfo: {}, //用户信息
  });
  const voiceObj = ref({
    isPlay: false, //是否播放
    voiceUrl: "", //语音地址
    voiceTime: 0, //语音时长
  });
  const voiceClientMsgID = ref(""); //语音消息clientMsgID
  const quoteContent = ref({}); // 引用消息
  const forwardMsgList = ref([]); // 转发消息
  const callListArr = ref([]); // 存储艾特人的信息
  const chatPrviewObj = ref({}); // 预览消息的视频或者图片
  const lastSelectedThirdID = ref(null); //最后一次选中的会话id
  const updateAvatarList = ref(new Set()); //头像更新列表
  const chatListIsScrolledToBottom = ref(true); // 聊天列表虚拟列表组件引用
   const suppressForwardAutoScroll = ref(false); // 转发时暂时禁止自动滚动到底部
  const draftList = ref([]) // 草稿列表
  const checkSessionStatusId = ref(null); // 需要检查会话状态的id
  const hasRevokePermission = ref(false) //当前会话的角色 0普通,1管理员,2群主
  const isGetChatListFinish = ref(true) // 获取聊天列表是否完成
   const setSuppressForwardAutoScroll = (val) => {
     suppressForwardAutoScroll.value = !!val;
   }
  const systemNoticeConfig = ref({}); // 系统通知配置
  const pinnedMessages = ref([]); // 置顶消息列表
  const revokedPinnedMessageIdsByGroup = ref(new Map()); // groupId -> Set(messageId)
  const deletedMessageIdsByGroup = ref(new Map()); // groupId -> Set(messageId)
  const unreadInfo = ref({
    unreadNewMsg: "", // 最新未读消息ID
    unreadNewMsgCount: 0, // 未读消息数量
  }); // 未读消息信息

  // 合并消息查看
  const hebingMsgData = ref({
    show: false,
    messages: [],
  });
  // 版本信息
  const versionInfo = ref({
    show: false,
  });

  const multiSelect = ref(false); // 多选
  const multiSelectMessages = ref([]); // 多选列表
  
  // 群邀请横幅状态 - 使用 Map 来管理每个群组的横幅状态
  const groupInviteBanners = ref(new Map()); // key: groupId, value: { show: boolean, data: object }
  
  // 新消息会话ID列表 - 存储软件打开后接收到新消息的sessionID
  const newMessageSessionIds = ref(new Set()); // 存储有新消息的sessionID

  let pinnedRefreshTimeout = null;
  const PIN_MESSAGE_SWITCH_DELAY = 120;

  const filterByRevokedSet = (list, revokedSet) => {
    return list.filter(it => {
      const messageId = String(it.messageId);
      const pinId = String(it.pinId || '');
      return !revokedSet.has(messageId) && (!pinId || !revokedSet.has(pinId));
    });
  };

  const loadPinnedFromLocal = async (groupId) => {
    if (!groupId && groupId !== 0) return;
    const groupKey = String(groupId);
    const sessionListMap = (await getUserState('sessionListMap')) || {};
    const cached = sessionListMap[groupKey]?.pinnedMessages;
    if (Array.isArray(cached)) {
      const revokedSet = revokedPinnedMessageIdsByGroup.value.get(groupKey) || new Set();
      const filtered = filterByRevokedSet(cached, revokedSet);
      pinnedMessages.value = filtered;
    }
  };

  const savePinnedToLocal = async (groupId, list) => {
    if (!groupId && groupId !== 0) return;
    const groupKey = String(groupId);
    const sessionListMap = (await getUserState('sessionListMap')) || {};
    let safeList = [];
    if (Array.isArray(list)) {
      try {
        safeList = JSON.parse(JSON.stringify(list));
      } catch (_) {
        safeList = [];
      }
    }
    sessionListMap[groupKey] = {
      ...(sessionListMap[groupKey] || {}),
      pinnedMessages: safeList
    };
    await setUserState('sessionListMap', sessionListMap);
  };

  const arePinnedListsEqual = (nextList) => {
    if (!Array.isArray(nextList)) return false;
    if (pinnedMessages.value.length !== nextList.length) return false;
    return nextList.every((item, index) => {
      const prev = pinnedMessages.value[index];
      if (!prev) return false;
      const prevMsgId = String(prev.messageId || '');
      const prevPinId = String(prev.pinId || '');
      const nextMsgId = String(item.messageId || '');
      const nextPinId = String(item.pinId || '');
      return prevMsgId === nextMsgId && prevPinId === nextPinId;
    });
  };
  
  // 群成员缓存：groupId -> 成员列表（统一数据源）
  const groupUsersByGroupId = ref({});
  
  // Getters
  const unreadNumber = computed(() => {
    const total = sessionList.value.reduce((acc, cur) => {
      if (cur.disturbSetting != 1 && cur.sessionPic && cur.sessionName) {
        return acc + cur.unreadNum;
      }
      return acc;
    }, 0);
    return total;
  });

  // 监听未读数变化，只在非静默模式时发送 IPC 消息
  watch(unreadNumber, (newTotal) => {
    if (!silentUpdateUnread.value) {
      ipcRenderer.send("setUnreadNum", newTotal);
    }
  });


  async function setSessionList(list) {
    const sessionListMap = (await getUserState("sessionListMap")) || {};
    const systemNoticeConfigState = await getState("systemNoticeConfig")||{};
    list.forEach(async (ele,index) => {
      ele.disturbSetting = Number(ele.disturbSetting || 0);
      ele.isTop = Number(ele.isTop || 0);
      ele.isSpecial = ele.isSpecial || false;
      if (ele.sessionContent) {
        ele.sessionContent = ele.sessionContent
          .replace(/\*\\n/g, "")
          .replace(/<br\s*\/?>/gi, "");
      }
      if (ele.thirdType == 1) {
        if (ele.isCallShow) {
          sessionCallIds.value.add(ele.thirdID);
        }
      }
      if (nowSession.value && ele.thirdID == nowSession.value.thirdID) {
        setNowSession(ele);
      }
      // 最后点击时间大于sessionTime
      // 注意：unreadNum 以主进程/数据库为准；userLastReadTime 只做“兜底”
      // 避免因为本机时间偏差导致把真实未读覆盖为 0（托盘会显示未读，但应用内看不到）
      const unreadNum = Number(ele.unreadNum || 0);
      const lastReadTime = Number(sessionListMap?.[ele.thirdID]?.userLastReadTime || 0);
      const sessionTime = Number(ele.sessionTime || 0);
      if (unreadNum <= 0 && lastReadTime > 0 && lastReadTime >= sessionTime && ele.thirdType != 2) {
        ele.unreadNum = 0;
      }

      const locale = localStorage.getItem('language');
      systemNoticeConfig.value = systemNoticeConfigState[locale];
      if(ele.thirdID === 'system' && systemNoticeConfigState && systemNoticeConfigState[locale]){
        ele.sessionName = systemNoticeConfigState[locale].name;
        ele.sessionPic = systemNoticeConfigState[locale].head_url;
        ele.iconUrl = systemNoticeConfigState[locale].iconUrl;
      }
    });

    for(const item of list){
      if(item.thirdType == 0){
        const checkIsSpecial = await ipcRenderer.invoke('checkIsSpecial',item.thirdID)
        if(checkIsSpecial){
          item.isSpecial = true;
        }
      }
    }
    sessionList.value = list;
  }

  async function getChaList(data) {
    isGetChatListFinish.value = false
    const { thirdID, thirdType } = nowSession.value;
    if (data.thirdID == thirdID) {
      const msgTime = data.msgTime ? data.msgTime : new Date().getTime();
      const params = {
        thirdID,
        msgTime,
        pageSize: 20,
        locateMsgId: data.locateMsgId,
        beforeOrAfter: data.beforeOrAfter,
        latest: data.latest,
        isFirst: data.isFirst,
      };
      if (data.watchOnline) {
        params.pageSize = chatList.value.length;
      }
      const prevChatList = data.locateMsgId ? [...chatList.value] : null;

      if (data.isFirst && !data.locateMsgId) {
        chatList.value = [];
      } else if (data.locateMsgId) {
        // 修复：定位消息时不清空现有列表，而是尝试在现有列表中查找
      }

      let list = [];
      if (thirdType === 0) {
        list = await getChat(params);
      } else if (thirdType === 1) {
        list = await getGroupChat(params);
      }else if(thirdType === 2){
        list = await getSystemNotice(params);
      }
      if(data.locateMsgId && list.length == 0){
        if (prevChatList) {
          chatList.value = prevChatList;
        }
        createMessage(getI18nPath("messageNotExist"), "warning");
        removePinnedMessage(data.locateMsgId);
        await savePinnedToLocal(thirdID, pinnedMessages.value);
        return;
      }
      if(data.isFirst ){
        getUnReadInfo({...params,thirdType}).then((unreadInfo) => {
          if(unreadInfo.thirdID == nowSession.value.thirdID){
            updateUnreadInfo(unreadInfo);
          }
        });
      }
      

      if (list && list.length) {
        if (data.isFirst) {
          if (data.thirdID == nowSession.value.thirdID) {
            chatList.value = list;
          }
        } else if (data.locateMsgId) {
          // 修复：定位消息模式，保留现有列表并合并新消息
          if (data.thirdID == nowSession.value.thirdID) {
            let merged = [...chatList.value, ...list];
            const unique = Array.from(
              new Map(merged.map((item) => [item.clientMsgID, item])).values()
            );
            // 排序防止数据错乱
            chatList.value = unique.sort((a,b)=>a.msgTime-b.msgTime)
          }
        } else {
          if (data.thirdID == nowSession.value.thirdID) {
            let merged = [];
            if (data.beforeOrAfter === "after") {
              merged = [...chatList.value, ...list];
            } else {
              merged = [...list, ...chatList.value];
            }
            const unique = Array.from(
              new Map(merged.map((item) => [item.clientMsgID, item])).values()
            );
            // 排序防止数据错乱
            chatList.value = unique.sort((a,b)=>a.msgTime-b.msgTime)
          }
        }

        if (data.isFirst || data.isScrollToBottom) {
          eventBus.emit("scrollToBottom");
        }
      }
      isGetChatListFinish.value = true
      return list;
    }
  }

  async function getNowSessionLatestChatList() {
    const { thirdID, thirdType } = nowSession.value;
    const params = {
      thirdID,
      latest:true,
      pageSize: chatList.value.length + 1 > 30 ? 20 : Math.max(20,chatList.value.length + 1),
      beforeOrAfter: "before",
      forcePage: true,
    };

    let list = [];
    
    if (thirdType === 0) {
      list = await getChat(params);
    } else if (thirdType === 1) {
      list = await getGroupChat(params);
    }
    if (list && list.length) {
      chatList.value = [...list];
      eventBus.emit("scrollToBottom");
    }
  }


  function clearChatList(data) {
    const { thirdID } = nowSession.value;
    if (data.thirdID == thirdID) {
      chatList.value = [];
    }
  }

  function updateChatList(data) {
    if (!data) return;
    chatList.value = data;
  }
 function checkScrollToBottom(){
   //检查滚动高度
   const chatListNode = document.getElementById("chat-list-vir");
   if (
     chatListNode &&
     chatListNode.children[0].clientHeight -
       chatListNode.clientHeight -
       chatListNode.scrollTop <
       50
   ) {
     eventBus.emit("scrollToBottom");
   }
 }
  function pushDataChat(data) {
    const { thirdID, msgData, isSelf } = data;
    if (thirdID !== "system" && String(nowSession.value.thirdID) === String(thirdID)) {
      chatList.value.push(msgData);
      checkScrollToBottom()
      if (data.msgBelong !== 0) {
        chatList.value = Array.from(
          new Map(chatList.value.map((item) => [item.msgTime, item])).values()
        ).sort((a, b) => a.msgTime - b.msgTime);
      }

      if (isSelf) {
        // eventBus.emit("scrollToBottom");
        // 当用户在群聊中发送消息时，清除该群的@提醒状态
        // if (sessionCallIds.value.has(thirdID)) {
        //   sessionCallIds.value.delete(thirdID);
        // }
      }
    }else if(thirdID === "system" && String(nowSession.value.thirdID) === String(thirdID)){
      chatList.value.push(msgData);
      checkScrollToBottom()
    }
    
    // 如果不是自己发送的消息，并且不是当前正在查看的会话，则添加到新消息sessionID列表
    if (!isSelf && String(nowSession.value.thirdID) !== String(thirdID)) {
      addNewMessageSessionId(thirdID);
      // 通知主进程添加新消息sessionID到托盘状态
      ipcRenderer.send('add-new-message-session', thirdID);
    }
  }

  async function updateDataChat(data) {
    const { thirdID, clientMsgID, ...otherData } = data;
    if (thirdID !== "system" && Number(nowSession.value.thirdID) === Number(thirdID)) {
      let updated = false;

      const removePinnedOnRevoke = () => {
        const revokedMessageId = String(clientMsgID);
        const revokedServerId = String(otherData.serverMsgID || '');
        const groupKey = String(thirdID);
        if (!revokedPinnedMessageIdsByGroup.value.has(groupKey)) {
          revokedPinnedMessageIdsByGroup.value.set(groupKey, new Set());
        }
        const revokedSet = revokedPinnedMessageIdsByGroup.value.get(groupKey);
        revokedSet.add(revokedMessageId);
        if (revokedServerId) {
          revokedSet.add(revokedServerId);
        }
        pinnedMessages.value = pinnedMessages.value.filter(item => {
          const messageId = String(item.messageId);
          const pinId = String(item.pinId || '');
          return messageId !== revokedMessageId && pinId !== revokedMessageId && (!revokedServerId || (messageId !== revokedServerId && pinId !== revokedServerId));
        });
      };
      if (data.msgType === 9 || data.msgType === 29) {
        removePinnedOnRevoke();
      }
      for (let i = 0; i < chatList.value.length; i++) {
        const item = chatList.value[i];
        if (data.clientMsgID === item.clientMsgID) {
          if (data.msgType === 9 || data.msgType === 29) {
            Object.assign(item, {
              otherData,
              msgType: otherData.msgType,
              qutamsg: getI18nPath(data.msgType === 9?"disappearMsg":"managerRevoke")
            });
            removePinnedOnRevoke();
            if(data.clientMsgID === quoteContent.value.clientMsgID){
              setQuoteContent({})
            }
            updated = true;
          }
        }
        if (item.msgType === 25) {
          if (item.quotedMsgInfo?.clientMsgID === clientMsgID) {
            if (data.msgType === 9 || data.msgType === 29) {
              Object.assign(item, {
                revoked: true,
                qutamsg: getI18nPath(data.msgType === 9?"disappearMsg":"managerRevoke")
              });
              removePinnedOnRevoke();
              if(data.clientMsgID === quoteContent.value.clientMsgID){
                setQuoteContent({})
              }
              // 撤回时重新检查风险词
              try {
                const itemToCheck = {
                  msgType: item.msgType,
                  msgContent: item.msgContent || "",
                  text: item.text || "",
                  messageType: item.messageType,
                  senderID: item.senderID || "",
                  isRevoke: true, //撤回
                };
                item.msgRiskInfo = await ipcRenderer.invoke(
                  "sensitiveWordsCheck",
                  itemToCheck
                );
              } catch (error) {
                console.error("敏感词检查失败:", error);
              }
            } else {
              Object.assign(item.quotedMsgInfo, otherData);
            }
            updated = true;
          }
          if (item.clientMsgID === clientMsgID) {
            Object.assign(item, otherData);
            updated = true;
          }
        } else if (item.msgType === 30) {
          // 转发
          if (data.clientMsgID === item.clientMsgID) {
            if(data.msgContent){
              item.msgContent = data.msgContent;
            }
            const copyHebingData = JSON.parse(
              JSON.stringify(hebingMsgData.value)
            );
            // 修改转发消息的msgContentJson
            copyHebingData.messages.forEach((e) => {
              Object.keys(data).forEach((k) => {
                if (
                  data[k]._id === e._id &&
                  e.msgContentJson &&
                  data[k].msgContent
                ) {
                  e.msgContentJson = JSON.parse(data[k].msgContent);
                }
              });
            });
            setHebingMsgData(copyHebingData);
          }
        } else if (item.clientMsgID === clientMsgID) {
          Object.assign(item, otherData);
          if (data.msgType === 9 && sessionCallIds.value.has(thirdID)) {
            sessionCallIds.value.delete(thirdID);
          }
          updated = true;
        }
      }
      if (updated) {
        chatList.value = chatList.value.filter(item => item.clientMsgID !== 123)  ;
        chatList.value = [...chatList.value,{clientMsgID:123}];
        
      }
    }else if(thirdID === "system"){
      const old = chatList.value.find(item => item.clientMsgID === data.clientMsgID);
      if(old){
        Object.assign(old, data);
      }
      chatList.value = chatList.value.filter(item => item.clientMsgID !== 'system')  ;
      chatList.value = [...chatList.value,{clientMsgID:Date.now()}];
    }
  }

  function deleteDataChat(data) {
    const { thirdID, clientMsgID } = data;
    if (nowSession.value.thirdID === thirdID) {
      const groupKey = String(thirdID || '');
      if (!deletedMessageIdsByGroup.value.has(groupKey)) {
        deletedMessageIdsByGroup.value.set(groupKey, new Set());
      }
      deletedMessageIdsByGroup.value.get(groupKey).add(String(clientMsgID));
      chatList.value = chatList.value.filter(
        (item) => item.clientMsgID !== clientMsgID
      );
      for (let i = 0; i < chatList.value.length; i++) {
        const item = chatList.value[i];
        if (item.msgType == 25) {
          if (item.quotedMsgInfo?.clientMsgID === clientMsgID) {
            Object.assign(item, { qutamsg: getI18nPath("disappearMsg") });
          }
        }
      }

      // 更新左侧会话内容（以当前会话剩余最新消息为准）
      const validList = chatList.value.filter(
        (item) => item.clientMsgID && item.clientMsgID !== 'system'
      );
      const lastMsg = validList[validList.length - 1];
      const nextContent = lastMsg ? getChatItemContent(lastMsg) : "";
      const nextTime = lastMsg?.msgTime || 0;
      updateSessionTable({
        thirdID: nowSession.value.thirdID,
        thirdType: nowSession.value.thirdType,
        sessionContent: nextContent,
        sessionTime: nextTime,
      });
      const target = sessionList.value.find(
        (s) => String(s.thirdID) === String(nowSession.value.thirdID) && Number(s.thirdType) === Number(nowSession.value.thirdType)
      );
      if (target) {
        target.sessionContent = nextContent;
        target.sessionTime = nextTime;
      }
    }
  }

  /**
   * 加载群置顶消息
   * @param {number} groupId - 群组ID
   */
  async function loadGroupPinnedMessages(groupId) {
    if (!groupId) {
      pinnedMessages.value = [];
      return;
    }
    
    const targetGroupId = String(groupId);
    // 先加载本地缓存
    await loadPinnedFromLocal(targetGroupId);
    
    // 清除之前的定时器
    if (pinnedRefreshTimeout) {
      clearTimeout(pinnedRefreshTimeout);
    }
    
    // 延迟刷新，避免频繁切换时重复请求
    pinnedRefreshTimeout = setTimeout(async () => {
      try {
        const result = await useAsyncData('checkGroupPinMsg', {
          groupId
        });
        // 更新置顶消息列表
        // 注意：resultCode 可能是字符串 "200" 或数字 200
        if ((result?.resultCode === 200 || result?.resultCode === '200') && result?.content?.list) {
          // 检查是否还在当前群聊
          if (String(nowSession.value?.thirdID) !== targetGroupId) return;
          
          const revokedSet = revokedPinnedMessageIdsByGroup.value.get(targetGroupId) || new Set();
          const filtered = filterByRevokedSet(result.content.list, revokedSet);
          
          if (!arePinnedListsEqual(filtered)) {
            pinnedMessages.value = filtered;
          }
          await savePinnedToLocal(targetGroupId, filtered);
        } else if (String(nowSession.value?.thirdID) === targetGroupId) {
          pinnedMessages.value = [];
          await savePinnedToLocal(targetGroupId, []);
        }
      } catch (error) {
        console.error('刷新置顶消息列表失败:', error);
        // 保留本地缓存，避免切换闪烁
      }
    }, PIN_MESSAGE_SWITCH_DELAY);
  }

  async function setNowSession(item, options = {}) {
    nowSession.value = item;
    
    // 当切换到某个会话时，从新消息列表中移除该sessionID
    if (item.thirdID) {
      removeNewMessageSessionId(item.thirdID);
      // 通知主进程移除新消息sessionID从托盘状态
      ipcRenderer.send('remove-new-message-session', item.thirdID);
    }
    // 如果切换到非群聊，清空群置顶消息列表，避免私聊也展示群置顶气泡
    if (item.thirdType !== 1) {
      pinnedMessages.value = [];
    }
  }

  function setNowGroup(item) {
    nowGroup.value = item;
  }

  function setNavInd(ind) {
    navInd.value = ind;
  }

  function setContextMenu(item) {
    contextMenu.value = item;
  }

  function setChatItem(item) {
    chatItem.value = item;
  }

  function setFriendRequestNum(num) {
    friendRequestNum.value = num;
  }

  function clearPinia() {
    sessionList.value = [];
    chatList.value = [];
    nowSession.value = {};
    nowGroup.value = {};
    navInd.value = 1;
    lastSelectedThirdID.value = null;
    multiSelect.value = false;
    multiSelectMessages.value = [];
    pinnedMessages.value = [];
    revokedPinnedMessageIdsByGroup.value = new Map();
    deletedMessageIdsByGroup.value = new Map();
    // 清空新消息sessionID列表
    clearNewMessageSessionIds();
    // 通知主进程清空托盘状态
    ipcRenderer.send('clear-new-message-sessions');
  }

  function setHistoryEmoji(emoji) {
    const existingIndex = historyEmoji.value.indexOf(emoji);
    if (existingIndex !== -1) {
      historyEmoji.value.splice(existingIndex, 1);
    }
    if (historyEmoji.value.length >= 12) {
      historyEmoji.value.shift();
    }
    historyEmoji.value.push(emoji);
  }

  function setReEditChatItem(chatItem) {
    reEditChatItem.value = chatItem;
  }

  function setUserInfoCard(item) {
    userInfoCard.value = item;
  }

  function setVoiceObj(item) {
    voiceObj.value = item;
  }

  function setVoiceClientMsgID(id) {
    voiceClientMsgID.value = id;
  }
  // 引用消息
  function setQuoteContent(msg) {
    // console.log("setQuoteContent", msg);
    quoteContent.value = {};
    if (msg.msgContent && msg.msgContent) {
      msg.msgContent = msg.msgContent.replace(/<br\s*\/?>/gi, "");
      quoteContent.value = msg;
    }
  }
  const mergeContentAndTranslateContent = (msgContent, item) => {
    let orgContent = msgContent;
    let translateContent = "";
    if (item.messageTranslateStatus === MESSAGE_TRANSLATE_STATUS.TRANSLATED) {
      translateContent = item.messageTranslateContent;
    }
    if (item.msgType === MESSAGE_TYPE.TEXT) {
      orgContent = msgContent;
      return translateContent ? orgContent + "\n\n" + translateContent : orgContent;
    } else if (item.msgType === MESSAGE_TYPE.QUOTE) {
      const parseContent = JSON.parse(item.msgContent);
      if(translateContent){
        parseContent.text = parseContent.text + "\n\n" + translateContent;
      }
      return JSON.stringify(parseContent);
    }
    return msgContent;
  };
  function setForwardMsgList(list, type) {
    const copyList = JSON.parse(JSON.stringify(list));
    if (copyList.length > 0) {
      copyList.forEach((item, index) => {
        const originalItem = list[index];
        item.msgContent = item.msgContent.replace(/<br\s*\/?>/gi, "");
        // 单条转发时，合并翻译内容，合并转发时，不合并翻译内容
        if (type === 'single') {
          item.msgContent = mergeContentAndTranslateContent(
            item.msgContent,
            item
          );
        }
        // 确保 messageOrigin / messageOriginAuthor 字段在合并转发时被保留
         if (originalItem.messageOrigin || originalItem.messageOriginAuthor) {
           item.messageOrigin = originalItem.messageOrigin || originalItem.messageOriginAuthor;
         }
      });
      forwardMsgList.value = copyList;
    } else {
      forwardMsgList.value = [];
    }
  }
  const forwardMsgType = ref(FORWARD_MSG_TYPE.SINGLE); // 转发消息类型 single 单条, 逐条转发，oneByone  合并转发 merged
  // 设置转发消息类型
  function setForwardMsgType(type) {
    forwardMsgType.value = type;
  }

  function clearsessionCallIds(id) {
    sessionCallIds.value.delete(id);
  }

  function setAddCallItem(item) {
    callListArr.value.push(item);
  }

  function removeCallItem(userId) {
    callListArr.value = callListArr.value.filter(
      (item) => item.userId !== userId
    );
  }

  function clearCallListArr() {
    callListArr.value = [];
  }

  function setPrivewChat(obj) {
    chatPrviewObj.value = obj;
  }

  function setLastSelectedThirdID(val) {
    lastSelectedThirdID.value = val;
  }
  function setHebingMsgData(data) {
    hebingMsgData.value = data;
  }
  function setVersionInfo(data) {
    // console.log(data)
    versionInfo.value = data;
  }

  /**
   *
   * @param thirdID
   * @param chartType
   * @param locateMsgId 需要定位的信息ID
   */
  async function changeNowSession({
    thirdID,
    chartType,
    sessionPic,
    sessionName,
    locateMsgId,
  }) {
    const existingSession = sessionList.value.some(
      (session) => session.thirdID === thirdID
    );
    const localData = await window.electron.ipcRenderer.invoke(
      "getSessionByThirIdFromTable",
      { thirdID }
    );
    let sessionItem = {};
    if (localData && localData.length > 0 && localData[0].thirdID !== 'system') {
      sessionItem = {
        ...localData[0],
        sessionTime: existingSession ? localData[0].sessionTime : Date.now(),
        unreadNum: 0,
      };
    } else {
      const userSessionSettiongs = await getState("userSessionSettiongs");
      let disturbSetting = false,
        isTop = false;
        
      try {
        if (chartType == 0) {
          disturbSetting =
            userSessionSettiongs.disturbSetting.openDisturbFriends.includes(
              Number(thirdID)
            );
          isTop =
            userSessionSettiongs.topChatSetting.topChatFriends.includes(
              Number(thirdID)
            );
        } else {
          disturbSetting =
            userSessionSettiongs.disturbSetting.openDisturbGroups.includes(
              Number(thirdID)
            );
          isTop =
            userSessionSettiongs.topChatSetting.topChatGroups.includes(Number(thirdID));
        }
      } catch (e) {
      }

      sessionItem = {
        thirdID: thirdID,
        thirdType: chartType,
        sessionPic,
        sessionName,
        // isTop: data.isTop,
        sessionContent: thirdID==='system'?localData[0].sessionContent:"",
        sessionTime: existingSession ? localData[0].sessionTime : Date.now(),
        unreadNum: thirdID==='system'?localData[0].unreadNum:0,
        show: 0,
        disturbSetting,
        isTop,
      };
    }
    window.electron.ipcRenderer.send(
      "insertOrReplaceSessionToTable",
      sessionItem
    );
    if (!locateMsgId) {
      chatList.value = [];
    }
    setNowSession(Object.assign({ ID: 9999 }, sessionItem), { skipPinnedRefresh: !!locateMsgId });
    setNavInd(1);
    //当前会话
    if (chartType === 1) {
      let nowGroup = await window.api.getGroupByGroupId(thirdID)
      // 如果本地没有群信息，则调用接口获取
      if(!nowGroup){
        const userInfoData = await getUserInfo();
        const reData = { userId: userInfoData.id, groupId: thirdID };
        const res = await useAsyncData("simpleGroupInfo", reData)
        nowGroup = res?.content?.groupInfo
      }
      setNowGroup(nowGroup);
      sessionItem.sessionName = nowGroup.groupName;
      
      // checkGroupPinMsg 接口已在 setNowSession 中调用，这里不需要重复调用
    }

    // sessionList.value.forEach((ele) => {
    //   if (thirdID == ele.thirdID) {
    //     ele.sessionName = sessionName;
    //   }
    // });
    updateSessionobj(sessionItem);
    if(locateMsgId){
      // 修复：不要直接清空聊天列表，而是保存当前列表作为备份
      // chatList.value = []; // 注释掉这行，避免清空整个聊天列表
    }
    await getChaList({ thirdID, isFirst: !locateMsgId, locateMsgId });
    setLastSelectedThirdID(thirdID);
    locateClientMsgId.value = locateMsgId;
    setTimeout(() => {
      const sessionElement = document.querySelector(`[data-session-id="${thirdID}"]`);
      if (sessionElement) {
        sessionElement.scrollIntoView({behavior:"smooth",block:"center"});
      }
    }, 100);
  }

  function setMultiSelect(val) {
    multiSelect.value = val;
    chatList.value = chatList.value.map((item) => {
      item.isSelected = false;
      return item;
    });
  }
  function setMultiSelectMessages(val) {
    multiSelectMessages.value = val;
    const multiSelectMessagesClientMsgIDs = val.map((item) => item.clientMsgID);
    chatList.value = chatList.value.map((item) => {
      item.isSelected = multiSelectMessagesClientMsgIDs.includes(
        item.clientMsgID
      );
      return item;
    });
  }
  // 翻译消息 0 未翻译 1 翻译中 2 翻译完成 3 翻译失败
  function setTranslateMsg(messageId, status, content) {
    const copyChatList = chatList.value.map((item) => {
      if (item.clientMsgID === messageId) {
        item.messageTranslateContent = content;
        item.messageTranslateStatus = status;
      }
      return item;
    });
    chatList.value = copyChatList;
    // 更新数据表
    const params = {
      thirdType: nowSession.value.thirdType,
      thirdID: nowSession.value.thirdID,
      clientMsgID: messageId,
      messageTranslateContent: content,
      messageTranslateStatus: status,
    };
    updateChatMsgToTable(params);
    // 最后一条消息翻译完成，滚动到底部
    if (messageId === chatList.value[chatList.value.length - 1].clientMsgID) {
      eventBus.emit("scrollToBottom");
    }
  }
  // 设置翻译消息map
  function setTranslateMsgMap(map) {
    translateMsgMap.value = map;
  }
  // 保持翻译消息状态
  const keepTranslateMsg = () => {
    chatList.value = chatList.value.map((item) => {
      if (translateMsgMap.value[item.clientMsgID]) {
        item.messageTranslateContent =
          translateMsgMap.value[item.clientMsgID].messageTranslateContent;
        item.messageTranslateStatus =
          translateMsgMap.value[item.clientMsgID].messageTranslateStatus;
      }
      return item;
    });
  };
  const clearTranslateMsgMap = () => {
    translateMsgMap.value = {};
    chatList.value = chatList.value.map((item) => {
      item.messageTranslateStatus = 0;
      item.messageTranslateContent = "";
      return item;
    });
  };
  // 会话自动翻译开关
  const autoTranslate = ref(false);

  function setChatAutoTranslate(val) {
    autoTranslate.value = val;
  }

  function updateSessionDraft(data){
    const list = draftList.value.filter(item=> !(item.thirdID === data.thirdID && item.thirdType === data.thirdType));
    list.push(data);
    draftList.value = list;
  }

  function delSessionDraft(data){
    draftList.value = draftList.value.filter(item=> !(item.thirdID === data.thirdID && item.thirdType === data.thirdType));
  }

  // 清除所有会话的翻译状态
  async function clearTableMsgTranslateStatus(onlyCurrent = false) {
    // 当onlyCurrent 为true时，只清除当前会话的翻译状态否则全部清除
    //  重置数据表翻译状态为 未翻译
    const params = {
      onlyCurrent: onlyCurrent,
      thirdType: nowSession.value.thirdType,
      thirdID: nowSession.value.thirdID,
      messageTranslateStatus: MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE,
    };
    // 更新pinia
    chatList.value = chatList.value.map((item) => {
      item.messageTranslateStatus = MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE;
      return item;
    });
    return ipcRenderer.invoke("clearTableMsgTranslateStatus", params);
  }
  
  // 头像图片版本号
  const userAvatarMap = new Map()
  const setAvatarImgV = (name) => {
    if(!name)return;
    if(userAvatarMap.has(name)){
      const oldV = userAvatarMap.get(name);
      userAvatarMap.set(name,oldV+1);
    }else{
      userAvatarMap.set(name,1);
    }
  };
  const getAvatarImgV = (name) => {
    return userAvatarMap.get(name) ?? 1;
  };
  const setCheckSessionStatusId = (id)=>{
    checkSessionStatusId.value = id;
  }
  const setHasRevokePermission = (value)=>{
    hasRevokePermission.value = !!value;
  }
  const updateUnreadInfo = (data) => {
    // console.log("updateUnreadInfo", data);
    if(data.checkThirdID && data.thirdID != unreadInfo.value.thirdID) return;
    unreadInfo.value = { ...unreadInfo.value, ...data };
  };
  const clearUnreadInfo = (thirdID) => {
    // console.log("clearUnreadInfo");
    if(thirdID === unreadInfo.value.thirdID){
      unreadInfo.value = {};
    }

  };

  // 群邀请横幅相关方法
  const setGroupInviteBanner = async (data) => {
    const groupId = String(data.groupId); // 统一转换为字符串
    // 读取本地已处理的 messageId，避免重复展示
    try {
      const sessionListMap = (await getUserState('sessionListMap')) || {};
      const lastHandledId = sessionListMap[groupId]?.lastInviteBannerMessageId;
      const incomingId = data?.messageId != null ? String(data.messageId) : 'PENDING';
      if (lastHandledId && String(lastHandledId) === incomingId) {
        // 已处理过该条请求，更新数据但不展示
        if (!groupInviteBanners.value.has(groupId)) {
          groupInviteBanners.value.set(groupId, { show: false, data: { groupId: data.groupId, sendUserId: data.sendUserId, userIdList: data.userIdList || [], messageId: data.messageId } });
        } else {
          const existingHidden = groupInviteBanners.value.get(groupId);
          existingHidden.show = false;
          existingHidden.data = { groupId: data.groupId, sendUserId: data.sendUserId, userIdList: data.userIdList || [], messageId: data.messageId };
        }
        return;
      }
    } catch (_) {}

    const next = {
      show: true,
      data: {
        groupId: data.groupId,
        sendUserId: data.sendUserId,
        userIdList: data.userIdList || [],
        messageId: data.messageId
      }
    };
    groupInviteBanners.value = new Map(groupInviteBanners.value).set(groupId, next);
    
  };

  // 隐藏指定群组的横幅
  const hideGroupInviteBanner = async (groupId) => {
    const key = String(groupId); // 统一转换为字符串
    if (groupInviteBanners.value.has(key)) {
      const banner = groupInviteBanners.value.get(key);
      // 记录已处理的 messageId 到本地，避免后续重复展示
      try {
        const sessionListMap = (await getUserState('sessionListMap')) || {};
        sessionListMap[key] = { ...(sessionListMap[key] || {}), lastInviteBannerMessageId: banner?.data?.messageId != null ? String(banner.data.messageId) : sessionListMap[key]?.lastInviteBannerMessageId };
        await setUserState('sessionListMap', sessionListMap);
      } catch (_) {}
      const next = { show: false, data: banner.data };
      groupInviteBanners.value = new Map(groupInviteBanners.value).set(key, next);
    }
  };

  // 获取指定群组的横幅状态
  const getGroupInviteBanner = (groupId) => {
    const key = String(groupId); // 统一转换为字符串
    return groupInviteBanners.value.get(key) || { show: false, data: null };
  };

  // 检查指定群组是否显示横幅
  const isGroupInviteBannerVisible = (groupId) => {
    const key = String(groupId); // 统一转换为字符串
    const banner = groupInviteBanners.value.get(key);
    return banner ? banner.show : false;
  };

  // 新消息sessionID管理方法
  // 添加新消息的sessionID
  const addNewMessageSessionId = (sessionId) => {
    newMessageSessionIds.value.add(String(sessionId));
  };

  // 移除新消息的sessionID
  const removeNewMessageSessionId = (sessionId) => {
    newMessageSessionIds.value.delete(String(sessionId));
  };

  // 清空所有新消息sessionID
  const clearNewMessageSessionIds = () => {
    newMessageSessionIds.value.clear();
  };

  // 获取有新消息的会话列表
  const getNewMessageSessions = computed(() => {
    return sessionList.value.filter(session => 
      newMessageSessionIds.value.has(String(session.thirdID))
    );
  });
  
  // 设置群成员缓存
  const setGroupUsers = (groupId, list) => {
    const key = String(groupId);
    groupUsersByGroupId.value[key] = Array.isArray(list) ? list : [];
    // 触发响应式
    groupUsersByGroupId.value = { ...groupUsersByGroupId.value };
  };
  
  // 更新群成员备注（实时更新 UI）
  const updateUserRemark = (groupId, userId, remark) => {
    const key = String(groupId);
    const users = groupUsersByGroupId.value[key];
    if (!Array.isArray(users) || !users.length) return;
    const idx = users.findIndex(u => String(u.userId) === String(userId));
    if (idx === -1) return;
    const updated = { ...users[idx], userMarkName: remark };
    const next = [...users];
    next.splice(idx, 1, updated);
    groupUsersByGroupId.value = { ...groupUsersByGroupId.value, [key]: next };
  };

  // 获取群成员显示名称，优先级：备注 -> 昵称 -> userId
  const getGroupUserName = (groupId, userId) => {
    if (userId === undefined || userId === null) return '';
    const key = String(groupId);
    const users = groupUsersByGroupId.value[key] || [];
    const u = users.find((it) => String(it.userId) === String(userId));
    if (u) {
      return u.userMarkName || u.userNick || String(userId);
    }
    return String(userId);
  };
  const isFriend = ref(true);
  const setIsFriend = (value) => {
    isFriend.value = value;
  };
  // 检测是否是好友方法
  const getIsFriendFn = async (friendUserId) => {
    const global = await getState();
    if(!friendUserId||friendUserId==global.userInfo.id)return;
    setIsFriend(true)
    const sessionListMap = await getUserState('sessionListMap') ?? {}
    const currentSession = sessionListMap[friendUserId]
    // 0 不是好友 1 是好友  默认是好友
    let isFriendOld = currentSession?.isFriend??1
    let isFriendNew = null
    const data = await useAsyncData('isFriend', {friendUserId, userId: global.userInfo.id})
    if(data?.resultCode == 2){
      setIsFriend(false)
      // 不是好友
      isFriendNew = 0
    }else{
      isFriendNew = 1
    }
   
    if(currentSession){
      sessionListMap[friendUserId] = {
        ...currentSession,
        isFriend: isFriendNew
      }
      setUserState("sessionListMap",sessionListMap)
    }
    // 状态改变
    if(isFriendOld != isFriendNew){
      // 更新通讯录好友
      getFriendList()
    }
    return isFriendNew==1;
  };
  
  // ========== 置顶消息相关公共函数 ==========
  
  /**
   * 刷新置顶消息列表
   * @param {number} groupId - 群组ID
   */
  const refreshPinnedMessages = async (groupId) => {
    try {
      // console.log('[pin][switch] refreshPinnedMessages start:', { groupId });
      const result = await useAsyncData('checkGroupPinMsg', { groupId });
      
      if (isSuccessCode(result?.resultCode) && result?.content?.list) {
        const revokedSet = revokedPinnedMessageIdsByGroup.value.get(String(groupId)) || new Set();
        const filtered = filterByRevokedSet(result.content.list, revokedSet);
        pinnedMessages.value = filtered;
        // console.log('[pin][switch] refreshPinnedMessages applied:', {
        //   groupId,
        //   resultLength: result.content.list.length,
        //   filteredLength: filtered.length,
        // });
      } else {
        pinnedMessages.value = [];
        // console.log('[pin][switch] refreshPinnedMessages empty:', { groupId });
      }
    } catch (error) {
      console.error('刷新置顶消息列表失败:', error);
      pinnedMessages.value = [];
    }
  };
  
  /**
   * 添加置顶提示消息到聊天列表
   * @param {string} action - 操作类型: 'pin' | 'unpin'
   * @param {object} userInfo - 用户信息
   * @param {number} thirdID - 会话ID
   * @param {number} thirdType - 会话类型
   */
  const addPinTipMessage = (action, userInfo, thirdID, thirdType) => {
    const msgContent = action === 'pin' ? getI18nPath('youPinTips') : getI18nPath('youRemovePinTips');
    
    const tipMessage = {
      clientMsgID: `${action}_tip_${Date.now()}`,
      msgType: MESSAGE_TYPE.PIN_MESSAGE,
      msgContent,
      msgTime: Date.now(),
      msgBelong: 0, // 自己发送
      msgState: 2,
      sessionID: thirdID,
      chatType: thirdType,
      senderID: userInfo.id,
    };
    
    // 通过 IPC 保存到数据库（这会触发主进程的 setSession，更新 sessionContent）
    ipcRenderer.send('save-pin-tip-message', {
      tipMessage,
      thirdID,
      thirdType
    });
    
    // 添加到聊天列表
    pushDataChat({
      thirdID,
      msgData: tipMessage,
      isSelf: true
    });
  };

  const markPinnedRemoved = (groupId, messageId, pinId) => {
    const groupKey = String(groupId || '');
    if (!groupKey) return;
    if (!revokedPinnedMessageIdsByGroup.value.has(groupKey)) {
      revokedPinnedMessageIdsByGroup.value.set(groupKey, new Set());
    }
    const revokedSet = revokedPinnedMessageIdsByGroup.value.get(groupKey);
    if (messageId) revokedSet.add(String(messageId));
    if (pinId) revokedSet.add(String(pinId));
  };

  const restorePinnedMessage = (groupId, messageId, pinId) => {
    const groupKey = String(groupId || '');
    if (!groupKey) return;
    const revokedSet = revokedPinnedMessageIdsByGroup.value.get(groupKey);
    if (!revokedSet) return;
    if (messageId) revokedSet.delete(String(messageId));
    if (pinId) revokedSet.delete(String(pinId));
    if (revokedSet.size === 0) {
      revokedPinnedMessageIdsByGroup.value.delete(groupKey);
    }
  };

  const isMessageDeleted = (groupId, messageId) => {
    const groupKey = String(groupId || '');
    if (!groupKey || !messageId) return false;
    const deletedSet = deletedMessageIdsByGroup.value.get(groupKey);
    return deletedSet ? deletedSet.has(String(messageId)) : false;
  };
  
  /**
   * 从置顶消息列表中移除指定消息
   * @param {string} messageId - 消息ID
   */
  const removePinnedMessage = (messageId) => {
    markPinnedRemoved(nowSession.value?.thirdID, messageId);
    const targetId = String(messageId);
    pinnedMessages.value = pinnedMessages.value.filter(item => {
      const itemMessageId = String(item.messageId);
      const itemPinId = String(item.pinId || '');
      return itemMessageId !== targetId && itemPinId !== targetId;
    });
  };
  
  return {
    // State
    userInfo,
    sessionCallIds,
    sessionList,
    silentUpdateUnread,
    chatList,
    locateClientMsgId,
    nowSession,
    nowGroup,
    navInd,
    contextMenu,
    chatItem,
    friendRequestNum,
    historyEmoji,
    reEditChatItem,
    userInfoCard,
    voiceObj,
    voiceClientMsgID,
    quoteContent,
    forwardMsgList,
    callListArr,
    chatPrviewObj,
    lastSelectedThirdID,
    updateAvatarList,
    groupUsersByGroupId,
    // Getters
    unreadNumber,
    hebingMsgData,
    versionInfo,
    multiSelect,
    multiSelectMessages,
    forwardMsgType,
    chatListIsScrolledToBottom,
    draftList,
    checkSessionStatusId,
    autoTranslate,
    hasRevokePermission,
    isGetChatListFinish,
    isFriend,
    systemNoticeConfig,
    pinnedMessages,
    // Actions
    setHasRevokePermission,
    setCheckSessionStatusId,
    setSessionList,
    getChaList,
    clearChatList,
    updateChatList,
    pushDataChat,
    updateDataChat,
    deleteDataChat,
    setNowSession,
    setNowGroup,
    setNavInd,
    setContextMenu,
    setChatItem,
    setFriendRequestNum,
    clearPinia,
    setHistoryEmoji,
    setReEditChatItem,
    setUserInfoCard,
    setVoiceObj,
    setVoiceClientMsgID,
    setQuoteContent,
    setForwardMsgList,
    clearsessionCallIds,
    setAddCallItem,
    removeCallItem,
    clearCallListArr,
    setPrivewChat,
    setLastSelectedThirdID,
    setHebingMsgData,
    setVersionInfo,
    setMultiSelect,
    setMultiSelectMessages,
    setForwardMsgType,
    changeNowSession,
    getNowSessionLatestChatList,
    updateSessionDraft,
    delSessionDraft,
    setTranslateMsg,
    keepTranslateMsg,
    setTranslateMsgMap,
    setChatAutoTranslate,
    clearTranslateMsgMap,
    clearTableMsgTranslateStatus,
    setAvatarImgV,
    getAvatarImgV,
    suppressForwardAutoScroll,
    setSuppressForwardAutoScroll,
    unreadInfo,
    updateUnreadInfo,
    clearUnreadInfo,
    // 群成员缓存相关
    setGroupUsers,
    updateUserRemark,
    getGroupUserName,
    // 群邀请横幅相关
    groupInviteBanners,
    setGroupInviteBanner,
    hideGroupInviteBanner,
    getGroupInviteBanner,
    isGroupInviteBannerVisible,
    // 新消息sessionID相关
    newMessageSessionIds,
    addNewMessageSessionId,
    removeNewMessageSessionId,
    clearNewMessageSessionIds,
    getNewMessageSessions,
    setIsFriend,
    getIsFriendFn,
    // 置顶消息相关
    loadGroupPinnedMessages,
    refreshPinnedMessages,
    savePinnedToLocal,
    addPinTipMessage,
    markPinnedRemoved,
    restorePinnedMessage,
    isMessageDeleted,
    removePinnedMessage,
  };
});
