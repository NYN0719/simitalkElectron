<template>
  <div class="session-title-wrapper">
    <div class="session-title" >
      <div
        class="session-title__system"
        v-if="session.thirdID === 'system'"
      >
        <div class="session-title__name" @click="$emit('show-more')">
          {{ session.sessionName || '...' }}
          <img
            v-if="systemNoticeConfig?.iconUrl"
            class="session-title__system-icon"
            :src="systemNoticeConfig.iconUrl"
            alt=""
          />
        </div>
        <div class="session-title__system-info" v-if="systemNoticeConfig?.info">
          {{ systemNoticeConfig.info }}
        </div>
      </div>
      <div class="session-title__regular" v-else >
        <authBadge
          :nickname="session.sessionName || '...'"
          :userId="session.thirdType === 0 ? session.thirdID : null"
          :groupId="session.thirdType === 1 ? session.thirdID : null"
          :type="session.thirdType === 0 ? 'user' : 'group'"
          :afterText="
            session.thirdType === 1 &&
            nowGroup?.groupCurrenPersonNum > 0 &&
            groupDetail?.groupType
              ? `(${nowGroup.groupCurrenPersonNum})`
              : null
          "
          :showAuthText="true"
          class="session-title__name"
          @click="$emit('show-more')"
        />
        <div class="session-title__actions">
          <!-- 查看历史按钮 -->
          <img
            v-if="session.thirdType != 2"
            src="@/assets/images/chat.png"
            alt=""
            class="session-title__history"
            :style="{ marginTop: !isMac ? '10px' : '0px' }"
            @click="openHistory"
            title="查看历史"
          />
          <img
            v-if="session.thirdType != 2"
            src="@/assets/images/icon_more.png"
            alt=""
            class="session-title__more"
            :style="{ marginTop: !isMac ? '10px' : '0px' }"
            @click="$emit('show-more')"
          />
        </div>
      </div>
    </div>

    <!-- 置顶消息和群公告 -->
    <div class="topmessageAndNotice" v-if="session.thirdType === 1">
      <!-- 群邀请确认横幅 -->
      <div
        class="group-invite-tips"
        v-if="chatStore.isGroupInviteBannerVisible(session.thirdID)"
        @click="handleBannerClick"
        @touchstart="handleBannerClick"
        @touchend="handleBannerClick"
        style="app-region: no-drag"
      >
        <img
          src="../assets/images/group-invite.png"
          class="group-invite-icon"
        />
        <span>{{ getI18nPathHome("newInviteGroup") }}</span>
      </div>

      <!-- 多条置顶消息（带 tooltip） -->
      <el-tooltip
        effect="tooltip_customized"
        placement="bottom"
        popper-class="sub-poper-class"
        v-if="chatStore.pinnedMessages?.length > 1"
      >
        <div class="topmessage">
          <div
            style="background: #fff"
            v-for="(item, index) in chatStore.pinnedMessages"
            :key="index"
            v-show="index === chatStore.pinnedMessages.length - 1"
          >
            <img src="../assets/images/session/icon_message.png" alt="" />
            <span>{{ formatPinnedMessageDisplay(item) }}</span>
            <span class="pinnedCount">{{ getI18nPathHome('all') }}{{ chatStore.pinnedMessages.length }}{{ getI18nPathHome('tiao') }}</span>
          </div>
        </div>
        <template #content>
          <div class="topmessage topmessageList">
            <div 
              class="tipItem" 
              v-for="(item, index) in [...chatStore.pinnedMessages].reverse()"
              :key="item.messageId"
              @click="locateMsg(item)"
            >
              <img src="../assets/images/session/icon_message.png" alt="" />
              <span >{{ formatPinnedMessageDisplay(item) }}</span>
              <span 
                class="remove" 
                @click="removePinnedMessage($event, item)"
                v-if="chatStore.hasRevokePermission"
              >{{getI18nPathHome('remove')}}</span>
            </div>
          </div>
        </template>
      </el-tooltip>

      <!-- 单条置顶消息 -->
      <div class="topmessage" v-else-if="chatStore.pinnedMessages?.length === 1">
        <div
          style="background: #fff"
          v-for="(item, index) in chatStore.pinnedMessages"
          :key="index"
          @click="locateMsg(item)"
        >
          <img src="../assets/images/session/icon_message.png" alt="" />
          <span>{{ formatPinnedMessageDisplay(item) }}</span>
          <span 
            class="remove" 
            style="margin-left: auto; color: #3988ff;" 
            @click="removePinnedMessage($event, item)"
            v-if="chatStore.hasRevokePermission"
          >{{getI18nPathHome('remove')}}</span>
        </div>
      </div>

      <!-- 群公告 -->
      <el-tooltip
        effect="tooltip_customized"
        placement="bottom"
        popper-class="sub-poper-class"
        v-if="groupLog?.length > 0"
      >
        <div class="notice">
          <div
            style="background: #fff"
            v-for="(item, index) in groupLog"
            :key="index"
            v-show="index < 1"
          >
            <img src="../assets/images/session/icon_notice.png" alt="" />
            <span class="noticeMsg">
              {{ item.groupNotice.replace(/\\n/g, "\n") }}</span
            >
            <span class="sumNotice"
              >{{   getI18nPathHome("all") }}{{ groupLog.length }}{{ getI18nPathHome("number") }}</span
            >
          </div>
        </div>
        <template #content>
          <div class="notice noticeList" style="margin-bottom: 10px">
            <div
              v-for="(item, index) in groupLog"
              :key="index"
              class="tipItem"
              @click="announcementClick(2, item)"
            >
              <img src="../assets/images/session/icon_notice.png" alt="" />
              <span> {{ item.groupNotice.replace(/\\n/g, "\n") }}</span>
            </div>
          </div>
        </template>
      </el-tooltip>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import authBadge from '@/components/authBadge.vue';
import { useChatStore } from '@/store/pinia';
import useI18nPath from '@/hook/useI18n';
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { formatPinnedMessageContent } from "@/utils/pinnedMessageFormatter";
import { broadcastPinnedMessagesRefresh } from "@/utils/pinnedMessageBroadcast";
import { ElMessageBox } from "element-plus";
import { createMessage } from "@/common/plugins/globalMessage";
import { isSuccessCode } from "@/constants";
import { setUserState, getUserState } from "@/store/userStore";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
const { ipcRenderer } = window.electron;
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { getI18nPath:getI18nPathHome } = useI18nPath('message.renderer.components.homeMain');
const chatStore = useChatStore();

const props = defineProps({
  session: {
    type: Object,
    default: () => ({}),
  },
  nowGroup: {
    type: Object,
    default: () => ({}),
  },
  groupDetail: {
    type: Object,
    default: () => ({}),
  },
  systemNoticeConfig: {
    type: Object,
    default: () => ({}),
  },
  isMac: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(['show-more']);

// ========== 置顶消息相关 ==========
const isRemovingPin = ref(false);
const pinnedUserCache = ref(new Map());

// 获取置顶消息的用户名缓存
const getCachedPinnedUserName = (groupId, userId) => {
  if (!groupId || !userId) return null;
  const key = `${groupId}_${userId}`;
  return pinnedUserCache.value.get(key);
};

// 获取并缓存置顶消息的用户名
const getPinnedMessageUserName = async (userId, groupId) => {
  if (!userId || !groupId) return '';
  
  const cacheKey = `${groupId}_${userId}`;
  const cached = pinnedUserCache.value.get(cacheKey);
  if (cached) return cached;
  
  try {
    const groupUsers = await ipcRenderer.invoke('getGroupAllUsersByGroupId', groupId);
    const user = groupUsers?.find(u => String(u.userId) === String(userId));
    const userName = user?.userMarkName || user?.userNick || '';
    
    if (userName) {
      pinnedUserCache.value.set(cacheKey, userName);
    }
    return userName;
  } catch (error) {
    console.error('获取置顶消息用户名失败:', error);
    return '';
  }
};

// 格式化置顶消息显示（包含用户名）
const formatPinnedMessageDisplay = (item) => {
  if (!item) return "";

  const content = formatPinnedMessageContent(item.messageContent);
  const groupId = props.session?.thirdID;
  
  // 如果已有缓存，直接返回
  const cachedName = item._userName || getCachedPinnedUserName(groupId, item?.targetUserId);
  if (cachedName) {
    item._userName = cachedName;
    return `${cachedName}：${content}`;
  }

  // 异步获取并缓存
  getPinnedMessageUserName(item.targetUserId, groupId).then((userName) => {
    if (userName) {
      item._userName = userName;
    }
  });

  return content;
};

const prefetchPinnedUserNames = (list) => {
  const groupId = props.session?.thirdID;
  if (!groupId || !Array.isArray(list) || list.length === 0) return;
  list.forEach((item) => {
    if (!item || item._userName || !item.targetUserId) return;
    getPinnedMessageUserName(item.targetUserId, groupId).then((userName) => {
      if (userName) {
        item._userName = userName;
      }
    });
  });
};

watch(
  () => chatStore.pinnedMessages,
  (list) => {
    prefetchPinnedUserNames(list);
  },
  { deep: true, immediate: true }
);

// 定位到置顶消息
const locateMsg = async (itemOrId) => {
  const msgId = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.messageId : itemOrId;
  const pinId = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.pinId : undefined;
  const locateId = pinId || msgId;
  const { thirdID, thirdType, sessionPic, sessionName } = props.session;
  
  // 先检查消息是否已经在当前聊天列表中
  const candidates = [locateId, msgId].filter(Boolean);
  const loadedMsg = chatStore.chatList.find((item) =>
    candidates.some((id) => item.clientMsgID === id || item.serverMsgID === id)
  );
  const isDeleted = chatStore.isMessageDeleted?.(thirdID, locateId) || false;
  
  if (loadedMsg) {
    // 消息已加载，直接定位
    chatStore.locateClientMsgId = loadedMsg.clientMsgID || locateId;
  } else if (isDeleted) {
    createMessage(getI18nPathHome("messageNotExist"), "warning");
    chatStore.removePinnedMessage?.(locateId);
    chatStore.savePinnedToLocal?.(thirdID, chatStore.pinnedMessages);
    return;
  } else {
    // 消息未加载，需要重新加载聊天记录
    chatStore.changeNowSession({
      thirdID,
      chartType: thirdType,
      sessionPic,
      sessionName,
      locateMsgId: locateId,
    });
  }
  
  // 只有普通群成员点击置顶消息时才调用已读接口
  if (thirdType === 1 && thirdID && !chatStore.hasRevokePermission) {
    const pinnedMsg = chatStore.pinnedMessages.find(item => 
      String(item.messageId) === String(msgId) || String(item.pinId) === String(msgId)
    );
    
    if (pinnedMsg) {
      try {
        const res = await useAsyncData('readPinMsg', {
          groupId: thirdID,
          messageId: msgId
        });
        
        if (res?.resultCode === 200 || res?.resultCode === '200') {
          chatStore.markPinnedRemoved(thirdID, pinnedMsg.messageId, pinnedMsg.pinId);
          
          const removeIndex = chatStore.pinnedMessages.findIndex(item => 
            item === pinnedMsg
          );
          
          if (removeIndex !== -1) {
            chatStore.pinnedMessages.splice(removeIndex, 1);
          }
        }
      } catch (error) {
        console.error('标记置顶消息已读失败:', error);
      }
    }
  }
};

// 移除置顶消息
const removePinnedMessage = async (event, item) => {
  event.stopPropagation();
  
  if (isRemovingPin.value) return;
  
  try {
    await ElMessageBox.confirm(getI18nPathHome('deletPinMsg'), getI18nPathHome('confirmRemovePin'), {
      confirmButtonText: getI18nPathHome('confirm'),
      cancelButtonText: getI18nPathHome('cancel'),
      type: 'warning',
      center: true,
      customClass: 'group-name-confirm-dialogFriendList',
      lockScroll: false,
      modal: true,
      distinguishCancelAndClose: true,
      dangerouslyUseHTMLString: false,
      showClose: false,
    });
    
    isRemovingPin.value = true;
    
    const userInfo = await getUserInfo();
    
    const res = await useAsyncData("unpinGroupMsg", {
      groupId: props.session.thirdID,
      messageId: item.messageId
    });
    
    if (!res) {
      createMessage(getI18nPathHome('deletPinMsgFail'));
      return;
    }
    
    if (isSuccessCode(res?.resultCode)) {
      createMessage(getI18nPathHome('deletPinMsgSuccess'));

      chatStore.removePinnedMessage(item.messageId);
      
      chatStore.addPinTipMessage(
        'unpin',
        userInfo,
        props.session.thirdID,
        props.session.thirdType
      );
      
      // 广播置顶消息刷新事件到所有窗口
      await broadcastPinnedMessagesRefresh(props.session.thirdID);
    } else {
      createMessage(getI18nPathHome('deletPinMsgFail'));
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('移除置顶失败:', error);
      createMessage(getI18nPathHome('deletPinMsgFail'));
    }
  } finally {
    isRemovingPin.value = false;
  }
};

// ========== 群公告相关 ==========
const groupLog = ref([]);

const getGroupLogFromLocal = async () => {
  const sessionListMap = (await getUserState("sessionListMap")) || {};
  const session = sessionListMap[props.session.thirdID];
  groupLog.value = session?.groupLog || [];
};

const refreshGroupNotice = async () => {
  if (props.session.thirdType === 1 && props.session.thirdID) {
    try {
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        groupId: props.session.thirdID,
      };
      const getGroupNotice = await useAsyncData("getGroupNotice", reData);
      if (getGroupNotice?.content) {
        groupLog.value = getGroupNotice.content?.data || [];
        
        console.log('[SessionTitle] 刷新群公告:', {
          thirdID: props.session.thirdID,
          groupLogCount: groupLog.value.length
        });

        const sessionListMap = (await getUserState("sessionListMap")) || {};
        if (sessionListMap[props.session.thirdID]) {
          sessionListMap[props.session.thirdID].groupLog =
            getGroupNotice.content?.data || [];
          await setUserState("sessionListMap", sessionListMap);
        }
      }
    } catch (error) {
      console.error("刷新群公告失败:", error);
    }
  }
};

const announcementClick = async (val, item) => {
  const userInfo = await getUserInfo();
  ipcRenderer.send("open-announcement-window", {
    nowSession: {
      thirdID: Number(props.session.thirdID) || 0,
      thirdType: Number(props.session.thirdType) || 0,
      sessionName: String(props.session.sessionName || ""),
      sessionPic: String(props.session.sessionPic || ""),
    },
    userInfoMsg: {
      id: Number(userInfo?.id) || 0,
      userName: String(userInfo?.userName || ""),
      userNick: String(userInfo?.userNick || ""),
    },
    isGroupMaster: chatStore.hasRevokePermission,
    noticeMsg: {
      type: Number(val) || 1,
      obj: {
        groupNotice: String(item?.groupNotice || ""),
        groupNoticeId: String(item?.groupNoticeId || ""),
        noticeCreateTime: String(item?.noticeCreateTime || ""),
      },
    },
    isDeputyGroupMaster: false,
    currentUserId: Number(userInfo?.id) || 0,
  });
};

// ========== 群邀请确认横幅 ==========
const handleBannerClick = () => {
  // 隐藏当前用户的横幅
  chatStore.hideGroupInviteBanner(props.session.thirdID);
  
  // 打开群管理功能
  showGroupManagement();
};

// 显示群组管理
const showGroupManagement = async () => {
  // 发送打开群管理窗口的请求
  const data = {
    groupId: props.session.thirdID,
    groupName: props.session.sessionName,
    isGroupMaster: props.groupDetail?.isGroupMaster || false,
    isDeputyGroupMaster: props.groupDetail?.isDeputyGroupMaster || false,
  };

  ipcRenderer.send("open-group-management", data);
  await syncReplaceGroupUsers(props.session.thirdID);
};

// 监听会话变更，刷新群数据
watch(
  () => props.session?.thirdID,
  async (newThirdID, oldThirdID) => {
    if (newThirdID && props.session.thirdType === 1 && newThirdID !== oldThirdID) {
      await getGroupLogFromLocal();
      await refreshGroupNotice();
      await chatStore.loadGroupPinnedMessages(newThirdID);
      console.log('[SessionTitle] 会话切换，刷新群数据:', {
        thirdID: newThirdID,
        pinnedCount: chatStore.pinnedMessages.length,
        groupLogCount: groupLog.value.length
      });
    }
  },
  { immediate: true }
);
const getMainPiniaData = (dataPath) => {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    ipcRenderer.once(`main-pinia-data-response-${requestId}`, (event, data) => {
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve(data.result);
      }
    });
    ipcRenderer.send("get-main-pinia-data", { dataPath, requestId });
  });
};
watch(()=>props.session.thirdType, async (newType)=>{
  if(newType === 1){
    const groupInviteBannersObj = await getMainPiniaData('groupInviteBanners')
    console.log("从主进程获取群邀请横幅数据:", groupInviteBannersObj);
    
    // 获取当前群组的横幅数据
    const currentGroupId = String(props.session.thirdID);
    if (groupInviteBannersObj && groupInviteBannersObj[currentGroupId]) {
      // 将普通对象数据同步到当前渲染进程的 pinia store
      chatStore.setGroupInviteBanner(groupInviteBannersObj[currentGroupId].data);
    }
  }
},{immediate:true})
// ========== 生命周期：注册 IPC 监听器 ==========
onMounted(async() => {
  // 监听群邀请横幅事件
  ipcRenderer.on("group-invite-banner", (event, data) => {
    // 无论是否为当前会话，均更新到全局 banner 状态
    chatStore.setGroupInviteBanner(data);
  });

  // 测试监听器：监听所有特殊事件
  ipcRenderer.on("execute-special-event", (event, data) => {
    // objectType 为 10 表示群邀请确认事件
    if (data.objectType === 10) {
      chatStore.setGroupInviteBanner({
        groupId: data.groupId,
        sendUserId: data.sendUserId,
        userIdList: [],
        messageId: data.messageId,
      });
    }
  });

  // 监听群公告刷新事件
  ipcRenderer.on("refresh-group-notice", () => {
    refreshGroupNotice();
  });
  
  // 监听置顶消息刷新事件
  ipcRenderer.on("refresh-pinned-messages-from-all-windows", async (event, data) => {
    const { groupId } = data || {};
    // 只刷新当前群组的置顶消息
    if (groupId && String(props.session.thirdID) === String(groupId) && props.session.thirdType === 1) {
      await chatStore.refreshPinnedMessages(groupId);
    }
  });
});

onUnmounted(() => {
  // 清理 IPC 监听器
  ipcRenderer.removeAllListeners("group-invite-banner");
  ipcRenderer.removeAllListeners("execute-special-event");
  ipcRenderer.removeAllListeners("refresh-group-notice");
  ipcRenderer.removeAllListeners("refresh-pinned-messages-from-all-windows");
});

// 打开聊天历史记录
const openHistory = async () => {
  // 获取当前窗口的 webContentsId 作为标识
  const currentWebContentsId = await ipcRenderer.invoke('get-current-webcontents-id');
  
  // 打开聊天记录；同一会话且窗口已前台时不再刷新
  const status = await ipcRenderer.invoke('history-window-status');
  if (status?.open && status.sessionId === props.session.thirdID) {
    // 即使是同一会话，也要更新调用窗口 ID
    ipcRenderer.send('update-history-caller-window', {
      callerWindowId: currentWebContentsId
    });
    
    if (!status.focused) {
      ipcRenderer.send('focus-history-window');
    }
    return;
  }

  console.log('[SessionTitle] 打开历史记录，传递调用窗口 ID:', currentWebContentsId);
  ipcRenderer.send("open-history-window", {
    sessionId: props.session.thirdID,
    thirdType: props.session.thirdType,
    callerWindowId: currentWebContentsId, // 传递调用窗口的 ID
  });
};
</script>

<style scoped lang="less">
.session-title-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.session-title {
  display: flex;
  align-items: center;
  gap: 6px;
  user-select: none;
  width: 99%;
  flex: 1;
  min-width: 0;
  -webkit-app-region: drag;
  box-sizing: border-box;
}

.session-title__regular {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  justify-content: space-between;
}

.session-title__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.session-title__system {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.session-title__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 16px;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.session-title__system-icon {
  width: 18px;
  height: 18px;
}

.session-title__system-info {
  font-size: 12px;
  color: #8d8d8d;
}

.session-title__history {
  width: 28px;
  height: 28px;
  cursor: pointer;
  -webkit-app-region: no-drag;
  opacity: 0.7;
  transition: opacity 0.2s;
  
  &:hover {
    opacity: 1;
  }
}

.session-title__more {
  width: 26px;
  height: 26px;
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.topmessageAndNotice {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 0;
  -webkit-app-region: no-drag;
}

.group-invite-tips {
  display: flex;
  align-items: center;
  background-color: #fff;
  font-family: PingFang SC;
  font-weight: 400;
  font-size: 13px;
  color: #000000;
  border-radius: 8px;
  padding: 5px 15px 5px 5px;
  cursor: pointer;
  /* 触摸设备优化 */
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0.1);
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  touch-action: manipulation;
}

.group-invite-icon {
  width: 24px;
  height: 24px;
  margin-right: 5px;
  margin-left: 6px;
}

.notice,
.topmessage {
  border-radius: 4px;
  max-width: 250px;
  min-width: 180px;
  max-height: 300px;
  overflow-y: auto;
  cursor: pointer;
  flex-grow: 1;

  :deep(::-webkit-scrollbar) {
    width: 8px;
  }

  div {
    display: flex;
    padding: 8px 12px;
    background: #dadada;
    align-items: center;
    font-weight: 400;
    font-size: calc(var(--global-font-size) * 0.8125);
    color: #9e9e9e;

    span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
      padding: 1px 0px;
      margin-right: 10px;
    }

    .noticeMsg {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      width: 74%;
    }

    .pinnedCount {
      margin-left: auto;
      flex-shrink: 0;
      padding-left: 8px;
      flex: none;
    }

    img {
      width: 18px;
      height: 18px;
      margin-right: 10px;
      flex-shrink: 0;
    }

    .remove {
      text-align: right;
      margin-left: 12px;
      flex-shrink: 0;
    }
  }

  .sumNotice {
    display: flex;
    margin-left: auto;
    padding: 0px 25px 0px 10px;
  }

  .tipItem {
    background: #fff;
    border-radius: 4px;
    margin-top: 10px;
    cursor: pointer;
    display: flex;

    span {
      display: inline-block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .remove {
      margin-left: auto;
      color: #3988ff;
      flex-shrink: 0;
      padding-left: 8px;
    }
  }
}

.noticeList,
.topmessageList {
  width: 100%;
}
</style>

<style>
.el-popper.is-tooltip_customized {
  background: #f3f3f3;
  border-radius: 12px;
  box-shadow: 0 0 6px 1px #b0b0b0;
  margin-left: 10px;
}

.el-popper.is-tooltip_customized .el-popper__arrow::before {
  border: 1px solid #c4c1c1;
  background: #f3f3f3 !important;
}

.group-name-confirm-dialogFriendList {
  text-align: center;
  width: 281px;
  border-radius: 10px;
}

.group-name-confirm-dialogFriendList .el-message-box__title {
  text-align: center;
  font-weight: bold;
  margin-top: 10px;
}

.group-name-confirm-dialogFriendList .el-message-box__content {
  text-align: center;
  font-weight: bold;
  color: #000;
  font-size: 16px;
}

.group-name-confirm-dialogFriendList .el-message-box__btns {
  text-align: center;
  padding-bottom: 15px;
  padding-top: 30px;
}

.group-name-confirm-dialogFriendList .el-button {
  margin: 0 10px;
  width: 40%;
}
</style>
