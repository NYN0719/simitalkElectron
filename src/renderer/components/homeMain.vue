<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  nextTick,
  h,
  onBeforeUnmount,
  onUnmounted,
} from "vue";
import { useAsyncData, UseAsyncDataController } from "@/api";
import { getUserInfo, getState, setState } from "@/store";
import { setUserState, getUserState } from "@/store/userStore";
import { Search } from "@element-plus/icons-vue";
import searchComponent from "@/components/searchComponent.vue";
import sessionList from "@/components/sessionList.vue";
import createChatList from "@/components/createChatList.vue"; // 私聊点击加号创建群聊
import reportItem from "@/components/reportItem.vue"; // 举报
import announcement from "@/components/announcement.vue"; // 群公告
import groupFileList from "@/components/groupFileList.vue"; // 群文件
import forwardSession from "@/components/forwardSession.vue"; // 转发
import hebingMsg from "@/components/message/hebingMsg.vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import editor from "@/components/editor.vue";
import chatList from "@/components/chatList.vue";
import { useChatStore } from "@/store/pinia";
import { ElMessageBox, ElMessage, ElCheckbox } from "element-plus";
import { getGroupList } from "@/common/utils/init";
import {
  showExitGroupConfirm,
  showDeleteSessionConfirm,
  showSimpleConfirm,
} from "@/common/utils/confirmDialog";
import ChatWarning from "./chatWarning.vue";
import { updateSessionStatus } from "@/api/session";
import MultiSelectBar from "@/components/MultiSelectBar.vue";
import SaveFileDialog from "@/components/SaveFileDialog.vue";
import GroupUserList from "@/components/groupUserList.vue";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import startGroupChat from "@/components/startGroupChat.vue";
import protocolModal from "@/components/protocolModal.vue";

const { ipcRenderer } = window.electron;
import {
  setOrUpdateGroupUserAll,
  replaceGroupUsers,
} from "@/common/utils/ipcRender/ipcRenderGroupUser";
import eventBus from "../hook/eventBus.js";
import { createMessage } from "@/common/plugins/globalMessage";
import { PIN_MESSAGE_CONFIG, isSuccessCode } from "@/constants";
import { formatPinnedMessageContent } from "@/utils/pinnedMessageFormatter";
import { broadcastPinnedMessagesRefresh } from "@/utils/pinnedMessageBroadcast";
import {
  updateSessionobj,
  deleteSessionHistory,
  deleteSessionGroud,
  changeSessionTableDist,
  sendMessage,
} from "@/common/utils/ipcRendererEvents.js";
import { useOnline } from "@/store/store";
import useTranslate from "@/hook/useTranslate";
import AddFriendReqDialog from "@/components/addFriendReqDialog.vue";

const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;
const chatStore = useChatStore();
const nowSession = computed(() => chatStore.nowSession);
const nowGroup = computed(() => chatStore.nowGroup);

const chatHistoryloading = ref(false);

// 置顶用户名缓存，避免每次渲染都全量拉群成员
const pinnedUserCache = ref(new Map()); // groupId -> Map<userId, name>
const pinnedUserFetchings = new Map(); // groupId -> Promise

const getCachedPinnedUserName = (groupId, userId) => {
  if (!groupId || !userId) return undefined;
  const groupKey = String(groupId);
  const groupCache = pinnedUserCache.value.get(groupKey);
  return groupCache ? groupCache.get(String(userId)) : undefined;
};

const ensureGroupUserCache = async (groupId) => {
  if (!groupId) return null;
  const groupKey = String(groupId);
  const cached = pinnedUserCache.value.get(groupKey);
  if (cached) return cached;

  if (pinnedUserFetchings.has(groupKey)) {
    return pinnedUserFetchings.get(groupKey);
  }

  const promise = ipcRenderer
    .invoke("getGroupAllUsersByGroupId", groupId)
    .then((groupUsers) => {
      const map = new Map();
      (groupUsers || []).forEach((u) => {
        // 回退到 userMarkName -> userNick -> userId，避免存入空字符串
        const nameFallback = u.userMarkName || u.userNick || String(u.userId || "");
        map.set(String(u.userId), nameFallback);
      });
      pinnedUserCache.value.set(groupKey, map);
      return map;
    })
    .catch((error) => {
      console.error("获取置顶消息用户名失败:", error);
      return null;
    })
    .finally(() => {
      pinnedUserFetchings.delete(groupKey);
    });

  pinnedUserFetchings.set(groupKey, promise);
  return promise;
};

// 获取置顶消息发送者的用户名（带缓存）
const getPinnedMessageUserName = async (targetUserId, groupId = nowSession.value.thirdID) => {
  if (!targetUserId || !groupId) return "";

  const cached = getCachedPinnedUserName(groupId, targetUserId);
  if (cached !== undefined) return cached || "";

  const cache = await ensureGroupUserCache(groupId);
  // 若缓存存在但值为空，回退显示为 userId，避免空字符串
  const found = cache?.get(String(targetUserId));
  return found != null && found !== "" ? found : String(targetUserId);
};

// 格式化置顶消息显示（包含用户名）
const formatPinnedMessageDisplay = (item) => {
  if (!item) return "";

  const content = formatPinnedMessageContent(item.messageContent);
  const groupId = nowSession.value?.thirdID;
  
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
  const groupId = nowSession.value?.thirdID;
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

import useI18nPath from "@/hook/useI18n";
const { getI18nPath,code2Translate } = useI18nPath(__I18N_PATH__);
const groupNameInputRef = ref(null);
const protocolModalRef = ref(null);

watch(
  () => chatStore.pinnedMessages,
  (list) => {
    prefetchPinnedUserNames(list);
  },
  { deep: true, immediate: true }
);

//窗口可拖动
const isDragging = ref(false);
const dragBarwidth = ref(2);
const startX = ref(0);
const startWidth = ref(0);
const sidebarWidth = ref(282);
const startDrag = (event) => {
  isDragging.value = true;
  startX.value = event.pageX || event.touches[0].pageX;
  startWidth.value = sidebarWidth.value;

  document.addEventListener("mousemove", doDrag, { passive: true });
  document.addEventListener("touchmove", doDrag, { passive: true });
  document.addEventListener("mouseup", stopDrag, { passive: true });
  document.addEventListener("touchend", stopDrag, { passive: true });
};
const doDrag = (event) => {
  if (isDragging.value) {
    document.body.style.cursor =
      'url("../assets/images/svg/cursor-left-right.svg") 16 16,move';
    const pageX = event.pageX || event.touches[0].pageX;
    const offset = startX.value - pageX;
    startWidth.value - offset > 400
      ? (sidebarWidth.value = 400)
      : (sidebarWidth.value = Math.max(220, startWidth.value - offset));
  }
};
const stopDrag = () => {
  isDragging.value = false;
  document.body.style.cursor = "default";
  document.removeEventListener("mousemove", doDrag);
  document.removeEventListener("touchmove", doDrag);
  document.removeEventListener("mouseup", stopDrag);
  document.removeEventListener("touchend", stopDrag);
};

// 右侧公告展示
const groupLog = ref([]); // 群名称下的公告展示
const groupDetail = ref({
  groupType: true,
}); //群详情判断当前的群是否存在

// 添加防抖标志
let sessionGGTimeout = null;

const sessionGG = async (nowSession) => {
  // 清除之前的定时器
  if (sessionGGTimeout) {
    clearTimeout(sessionGGTimeout);
  }
  // 设置防抖延迟
  sessionGGTimeout = setTimeout(async () => {
    if (!online.value) {
      groupDetail.value.groupType = true;
      chatHistoryloading.value = false;
      return;
    }
    if (nowSession.thirdType == 2) {
      return;
    }
    // chatHistoryloading.value = true; // 判断当前的loading加载
    if (nowSession.thirdType == 1) {
      groupDetail.value.groupType = true;
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        groupId: nowSession.thirdID,
      };

      try {
        // 获取群详情
        const groupInfo = await apiController.request(
          "simpleGroupInfo",
          reData
        );
        // const groupInfo = await useAsyncData("groupGroupInfo", reData);
        // 非200 不在群
        if (groupInfo.resultCode == 200) {
          // const getGroupNotice = await useAsyncData("getGroupNotice", reData);
          // groupLog.value = getGroupNotice.content?.data;
          // // 获取群公告列表
          // groupDetail.value = groupInfo.content.groupInfo;
          // groupDetail.value.groupType = true;
          // 获取群公告列表
          groupDetail.value = groupInfo.content.groupInfo;
          // 设置群组自动翻译开关
          const { setSessionAutoTranslate } = useTranslate();
          setSessionAutoTranslate(
            nowSession.thirdID,
            groupInfo.content.groupInfo.autoTranslate
          );
          chatStore.setChatAutoTranslate(
            groupInfo.content.groupInfo.autoTranslate
          );
          // 如果不是当前群成员 接口也返回群信息 但是设置为不可操作
          // notThisGroup 为true时 是不在该群
          if(groupDetail.value.notThisGroup){
              groupDetail.value.groupType = false;
              groupLog.value = [];
          }else{
              groupDetail.value.groupType = true;
               apiController
               .request("getGroupNotice", reData)
               .then(async (getGroupNotice) => {
                if (getGroupNotice?.content) {
                groupLog.value = getGroupNotice.content?.data;
                const sessionListMap =
                  (await getUserState("sessionListMap")) || {};
                if (sessionListMap[nowSession.thirdID]) {
                  sessionListMap[nowSession.thirdID].groupLog =
                    getGroupNotice.content?.data;
                  setUserState("sessionListMap", sessionListMap);
                }
              }
            })
            .catch((error) => {
              if (error.code !== "ERR_CANCELED") {
                console.error("sessionGG getGroupNotice error", error);
              }
            });
          }
        } else {
          groupDetail.value.groupType = false;
          groupLog.value = [];
        }
      } catch {
        groupDetail.value.groupType = true;
      }
    } else {
      const thirdID = nowSession.thirdID;
      groupDetail.value.groupType = true;
      if (!thirdID) return;
      // 实时更新好友信息
      apiController
        .request("userUserInfo", {
          userId: thirdID,
        })
        .then(async (userUserInfo) => {
          //更新本地 store
          const fiendInfo = await window.api.getFriendByUserId(thirdID);
          if (!fiendInfo || !userUserInfo?.content) return;
          if (
            fiendInfo.userNick !== userUserInfo.content.data?.userNick ||
            fiendInfo.userHeadUrl !== userUserInfo.content.data?.userHeadUrl ||
            fiendInfo.userNick == fiendInfo.markName
          ) {
            if (fiendInfo.markName === fiendInfo.userNick) {
              fiendInfo.markName = "";
            }
            fiendInfo.userNick = userUserInfo.content.data?.userNick;
            fiendInfo.userHeadUrl = userUserInfo.content.data?.userHeadUrl;
            nowSession.sessionPic = userUserInfo.content.data?.userHeadUrl;
            nowSession.sessionName = fiendInfo.markName || fiendInfo.userNick;
            updateSessionobj(nowSession);
          }
        })
        .catch((error) => {
          if (error.code !== "ERR_CANCELED") {
            console.error("Error fetching user info:", error);
          }
        });
    }
  }, 500);
};
const chatWarningRef = ref(null);
const submitCreateChartSuccess = (nowSession) => {
  sessionGG(nowSession);
  // 操作群成员,再次检查群内白名单
  chatWarningRef.value?.getGroupInfo();
};
const showChatWarning = computed(() => {
  return true
});
sessionGG(nowSession.value);
const moredrawer = ref(false);
const noDrawerTransition = ref(false);
const searchGroupName = ref("");
const moredrawerObj = ref({});
const typeShow = ref(false); //群好友列表展开收缩状态

const communityInfo = computed(() => {
  return {
    communityId: moredrawerObj.value.communityId,
    auditStatus: moredrawerObj.value.auditStatus,
    communityName: moredrawerObj.value.communityName,
  };
});
const communityActionLoading = ref(false);
// auditStatus：0-待审核 1-审核通过已绑定 2-审核拒绝 3-已解绑 4 -撤销绑定 null-已绑定(需配合communityId和communityName判断)
const hasCommunityBound = computed(() => {
  return communityInfo.value.auditStatus === 1 || 
    (communityInfo.value.auditStatus === null && 
     communityInfo.value.communityId && 
     communityInfo.value.communityName);
});
const isCommunityPending = computed(() => communityInfo.value.auditStatus === 0);
const communityDisplayName = computed(() => {
  const status = communityInfo.value.auditStatus;
  let name = communityInfo.value.communityName;
  if (status === 1 || (status === null && communityInfo.value.communityId && name)) {
    return name;
  }
  return getI18nPath("noBindRelation");
});
// 按钮文案：0-撤销 1/null(有communityId和communityName)-解绑 2/3/4-绑定
const communityButtonText = computed(() => {
  const status = communityInfo.value.auditStatus;
  if (status === 0) {
    return getI18nPath("communityRevoke");
  }
  if (status === 1 || (status === null && communityInfo.value.communityId && communityInfo.value.communityName)) {
    return getI18nPath("communityUnbind");
  }
  return getI18nPath("communityBind");
});

const getCommunityIdFromSource = (source = {}) => {
  return (
    source?.communityId ??
    null
  );
};

const openCommunitySelect = () => {
  if (!nowSession.value || nowSession.value.thirdType !== 1) return;
  ipcRenderer.send("open-community-select-window", {
    groupId: nowSession.value.thirdID,
  });
};

const bindCommunity = async (payload = {}) => {
  const targetId = getCommunityIdFromSource(payload);
  if (!targetId) return;
  if (!nowSession.value || nowSession.value.thirdType !== 1) return;
  if (communityActionLoading.value) return;
  communityActionLoading.value = true;
  try {
    const params = {
      groupId: nowSession.value.thirdID,
      communityId: targetId,
      applyReason: payload.reason,
    };
    const res = await useAsyncData("groupBindCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityBindSuccess"));
      refreshMoredrawerObj();
    } else {
     createMessage(code2Translate(res?.resultCode,getI18nPath("communityOperateFailed"),res.content))
    }
  } catch (error) {
    console.error("groupBindCommunity error", error);
    createMessage(getI18nPath("communityOperateFailed"));
  } finally {
    communityActionLoading.value = false;
  }
};

const unbindCommunity = async () => {
  if (!nowSession.value || nowSession.value.thirdType !== 1) {
    return;
  }
  if (communityActionLoading.value) return;

  try {
    await ElMessageBox.confirm(getI18nPath("communityUnbindConfirm"), {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
      center: true,
      customClass: "group-name-confirm-dialogFriendList",
      lockScroll: false,
      modal: true,
      distinguishCancelAndClose: true,
      dangerouslyUseHTMLString: false,
      showClose: false,
    });

    communityActionLoading.value = true;
    const params = {
      groupId: nowSession.value.thirdID,
      communityId: communityInfo.value.communityId
    };
    const res = await useAsyncData("groupUnBindCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityUnbindSuccess"));
      refreshMoredrawerObj();
    } else {
      createMessage(code2Translate(res?.resultCode,getI18nPath("communityOperateFailed")))
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error("groupBindCommunity unbind error", error);
      createMessage(getI18nPath("communityOperateFailed"));
    }
  } finally {
    communityActionLoading.value = false;
  }
};
const revokeBindingCommunity = async () => {
  if (!nowSession.value || nowSession.value.thirdType !== 1) {
    return;
  }
  if (communityActionLoading.value) return;
  communityActionLoading.value = true;

  try {
    const params = {
      groupId: nowSession.value.thirdID,
      communityId: communityInfo.value.communityId
    };
    const res = await useAsyncData("revokeBindingCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityRevokeSuccess"));
      refreshMoredrawerObj();
    } else {
      createMessage(code2Translate(res?.resultCode,getI18nPath("communityOperateFailed")))
    }
  } catch (error) {
    console.error("groupBindCommunity revokeBinding error", error);
    createMessage(getI18nPath("communityOperateFailed"));
  } finally {
    communityActionLoading.value = false;
  }
};
const handleCommunityButtonClick = () => {
  if (communityActionLoading.value) return;
  const status = communityInfo.value.auditStatus;
  // 1 已绑定或 null+有communityId和communityName：走解绑
  if (status === 1 || (status === null && communityInfo.value.communityId && communityInfo.value.communityName)) {
    unbindCommunity();
  } else if (status === 0) {
    revokeBindingCommunity();
  } else {
    // 2/3/4 或其它：视为未绑定，走绑定流程
    openCommunitySelect();
  }
};

const communitySelectedHandler = (_, payload) => {
  bindCommunity(payload || {});
};
// 刷新群信息
const refreshMoredrawerObj= async () => {
  const userInfo = await getUserInfo();
  const reData = {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
    };
    const res = await useAsyncData("simpleGroupInfo", reData);
    if (res.resultCode == 200) {
       Object.assign(moredrawerObj.value, res.content?.groupInfo);
       // 同步游客查看开关状态
       moredrawerObj.value.allowVisitorView = res.content?.groupInfo?.isOpen || 0;
    }
  }

const userInfoMsg = ref({});
const groupDetails = ref(false); // 如果不在群主内展示只展示群主名称及删除群聊按钮
const newGroupName = ref("");
const showMoreLoading = ref(false);
const showGroupUserListDialog = ref(false); // 控制群成员列表弹窗显示
let resizeObserver = null; // ResizeObserver 实例

const showSystemNoticeInfo = () => {
  ipcRenderer.send("open-system-notice-info", {});
};

const showMore = async () => {
  if (nowSession.value.thirdID === "system") {
    return;
  }
  inputMarkName.value = false;
  showEditIcon.value = false;
  typeShow.value = false;
  if (moredrawer.value) {
    moredrawer.value = false;
    return;
  }
  moredrawer.value = true;

  moredrawerObj.value = {
    userList: [],
    groupNoticeLog: {
      noticeContent: "",
    },
    isGroupMaster: false,
    isDeputyGroupMaster: false,
  };
  groupDetails.value = false;
  searchGroupName.value = ""; // 清空筛选条件的值
  nowSession.value.disturbSetting = Number(nowSession.value.disturbSetting);
  nowSession.value.isTop = Number(nowSession.value.isTop);
  const userInfo = await getUserInfo();
  userInfoMsg.value = userInfo;
  // 先判断群聊还是单聊，然后根据thirdID从store中获取fiendList或者groupList信息
  if (nowSession.value.thirdType === 1) {
    showMoreLoading.value = true; // 显示加载中
    //群聊
    // 查询群详情
    const reData = {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
    };

    try {
      let groupInfoCentent = null;
      const res = await useAsyncData("simpleGroupInfo", reData);
      if (res.resultCode == 200) {
        // 获取群成员列表,每次从表查
        const currentGroupUserList = await ipcRenderer.invoke(
          "getGroupAllUsersByGroupId",
          chatStore.nowSession.thirdID
        );

        groupInfoWithUserList.value = Object.assign(
          groupInfoWithUserList.value || {},
          res.content?.groupInfo ?? {}
        );
        if (currentGroupUserList && currentGroupUserList.length) {
          groupInfoWithUserList.value.userList = currentGroupUserList;
        }
        groupInfoCentent = JSON.parse(
          JSON.stringify(groupInfoWithUserList.value)
        );
        //如果在当前群主内
        moredrawerObj.value = groupInfoCentent;
        // 同步游客查看开关状态
        moredrawerObj.value.allowVisitorView = groupInfoCentent.isOpen || 0;
        moredrawerObj.value.isDeputyGroupMaster =
          currentGroupUserList.find((user) => user.userId === userInfo.id)
            ?.isDeputyGroupMaster == 1;
        // groupDetails.value = false;
        if(moredrawerObj.value.notThisGroup){
          groupDetails.value = true;
        }
        showMoreLoading.value = false;
        api.downloadAvatar(
          `group-${nowSession.value.thirdID}`,
          groupInfoCentent?.groupHeadUrl
        );
        setOrUpdateGroupUserAll({
          groupInfo: groupInfoCentent,
          thirdID: nowSession.value.thirdID,
        });

        if (moredrawerObj.value.groupUserId === userInfo.id) {
          moredrawerObj.value.isGroupMaster = true;
        } else {
          moredrawerObj.value.isGroupMaster = false;
        }
      } else {
        groupDetails.value = true;
      }
    } catch (e) {
      showMoreLoading.value = false;
      console.error(e);
    }
  } else if (nowSession.value.thirdType === 0) {
    showMoreLoading.value = false; // 显示加载中
    groupDetails.value = false;
  }
  eventBus.callB = true;
};

// 显示群成员列表
const showGroupUserList = () => {
  searchGroupName.value = "";
  if (nowSession.value.thirdType === 1) {
    showGroupUserListDialog.value = true;
    nextTick(() => {
      const mainBoxTop = document.querySelector(".main-box-top");
      const overlay = document.querySelector(".group-user-list-overlay");

      if (mainBoxTop && overlay) {
        // 创建 ResizeObserver
        resizeObserver = new ResizeObserver(() => {
          const height = mainBoxTop.offsetHeight;
          overlay.style.top = `${height}px`;
        });

        // 开始观察
        resizeObserver.observe(mainBoxTop);

        // 初始设置位置
        const height = mainBoxTop.offsetHeight;
        overlay.style.top = `${height}px`;
      }
    });
  }
};

// 关闭群成员列表
const closeGroupUserList = () => {
  showGroupUserListDialog.value = false;
  // 同时关闭 moredrawer
  moredrawer.value = false;
  typeShow.value = false;
  // 清理观察器
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

// 返回 moredrawer
const backToMoreDrawer = (payload) => {
  showGroupUserListDialog.value = false;
  // 瞬开：临时关闭过渡，直接展示
  if (payload?.instant) {
    noDrawerTransition.value = true;
    nextTick(() => {
      moredrawer.value = true;
      requestAnimationFrame(() => {
        noDrawerTransition.value = false;
      });
    });
  } else {
    // 保持 moredrawer 打开状态
    moredrawer.value = true;
  }
  // 清理观察器
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

// 处理遮罩层点击事件
const handleOverlayClick = (event) => {
  event.stopPropagation();
  event.preventDefault();
  showGroupUserListDialog.value = false;
  // 同时关闭 moredrawer
  moredrawer.value = false;
  typeShow.value = false;
  // 清理观察器
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

const changeGroupUserSetting = (num) => {
  // if (nowSession.value.thirdType == 0) {
  // 私聊
  const updatedSession = { ...nowSession.value };
  if (num == 1) {
    // 置顶聊天
    const changedIsTop = nowSession.value.isTop === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { isTop: changedIsTop }
    );
    updateSessionStatus({ ...nowSession.value }, { isTop: changedIsTop });
    updatedSession.isTop = changedIsTop;
  } else {
    // 消息免打扰
    const changed = nowSession.value.disturbSetting === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { disturbSetting: changed }
    );
    updateSessionStatus({ ...nowSession.value }, { disturbSetting: changed });
    updatedSession.disturbSetting = changed;
  }

  // 本地立即同步当前会话状态，避免 UI 不更新
  chatStore.setNowSession(updatedSession);

  nowSession.value.unreadNum = 0;
  changeSessionTableDist(nowSession.value);
  // chatStore.setNowSession(nowSession.value);

  return;
};
const toggleSpecial = async () => {
  await useAsyncData('setSpecialFriend', { 
    friendId: nowSession.value.thirdID,
    isSpecial: nowSession.value.isSpecial?0:1
  });
  ipcRenderer.send("updateFriendStatus", nowSession.value.thirdID, { isSpecial: !nowSession.value.isSpecial });
}
const changeGroupSetting = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    groupId: nowSession.value.thirdID,
    groupUserReport: moredrawerObj.value.groupUserReport ? 1 : 0,
  };
  const groupUpdateGroupSettingObj = await apiController.request(
    "groupUpdateGroupSetting",
    reData
  );
};

const toggleVisitorView = async () => {
  const userInfo = await getUserInfo();
  const currentStatus = moredrawerObj.value.allowVisitorView || 0;
  const newStatus = currentStatus === 1 ? 0 : 1;

  // 仅在开启操作时弹出确认框
  if (newStatus === 1) {
    try {
      await ElMessageBox.confirm(getI18nPath("openVisitorViewConfirm"), {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
        center: true,
      });
    } catch {
      // 用户取消操作
      return;
    }
  }

  // 先更新 UI，提供即时反馈
  moredrawerObj.value.allowVisitorView = newStatus;

  const reData = {
    userId: userInfo.id,
    groupId: nowSession.value.thirdID,
    isOpen: newStatus
  };

  try {
    const res = await apiController.request("visitorView", reData);

    if (res.resultCode != 200) {
      // 如果失败，回滚状态
      moredrawerObj.value.allowVisitorView = currentStatus;

      // 根据错误码显示不同的提示
      if (res.resultCode === 'ER579') {
        createMessage('已开启邀请确认，不可开启游客查看');
      } else if (res.resultCode === 'ER403' || res.resultCode === 403) {
        createMessage('暂无管理员权限');
      } else {
        createMessage('暂无管理员权限');
      }
    }
  } catch (error) {
    // 如果出错，回滚状态
    moredrawerObj.value.allowVisitorView = currentStatus;
    createMessage('操作失败');
  }
};
// 点击群聊天或私聊加号
const addFriendShow = ref(false);
const addFriendReqDialogShow = ref(false); // 添加好友请求对话框显示状态
const mutualFriend = ref([]);
const addFrientType = ref(0); // 0是群聊添加群成员 1踢群人员
const addFriendClcik = async (val, num) => {
  addFrientType.value = num;
  if (val == 1) {
    // 群聊
    mutualFriend.value = moredrawerObj.value.userList;
  }
  moredrawer.value = false;
  addFriendShow.value = true;
};

const groupQrCodeVisible = computed(() => {
  return nowSession.value.thirdType === 1;
});
// 显示群二维码
const showGroupQrCode = async () => {
  moredrawer.value = false;
  // 获取群信息
  // const groupInfo = nowGroup.value || groupDetail.value;
  let groupInfo = {};
  if (groupDetail.value.id) {
    groupInfo = groupDetail.value;
  } else {
    // 从通讯录进入该群后 群详情接口防抖没有数据所以取pinia的
    groupInfo = nowGroup.value;
  }
  if (!groupInfo || !groupInfo.groupQrcodeUrl) {
    return;
  }
  // 发送打开二维码预览窗口的请求
  ipcRenderer.send("open-qr-code-preview", {
    groupName: nowSession.value.sessionName,
    faceURL: nowSession.value.sessionPic,
    groupQrcodeUrl: groupInfo.groupQrcodeUrl,
    groupUserCount: groupInfo.groupCurrenPersonNum,
    groupUserReport: moredrawerObj.value?.groupUserReport ? 1 : 0,
  });
};

const groupNameCardVisible = computed(() => {
  return nowSession.value.thirdType === 1;
});
// 显示群名片
const showgroupNameCard = async () => {
  moredrawer.value = false;
  // 获取群信息
  let groupInfo = {};
  if (groupDetail.value.id) {
    groupInfo = groupDetail.value;
  } else {
    // 从通讯录进入该群后 群详情接口防抖没有数据所以取pinia的
    groupInfo = nowGroup.value;
  }
  if (!groupInfo) {
    return;
  }
  // 发送打开群名片预览窗口的请求
  ipcRenderer.send("open-group-name-card", {
    type: 'group',
    name: groupInfo.groupName,
    faceURL: groupInfo.groupHeadUrl,
    qrcodeUrl: groupInfo.groupPlacardUrl,
    groupUserCount: groupInfo.groupCurrenPersonNum,
    link: groupInfo.groupPlacardUrlLink,
    groupUserReport: moredrawerObj.value?.groupUserReport ? 1 : 0,
  });
};

const groupManagementVisible = computed(() => {
  return (
    nowSession.value.thirdType === 1 &&
    (moredrawerObj.value.isGroupMaster ||
      moredrawerObj.value.isDeputyGroupMaster)
  );
});
// 显示群组管理
const showGroupManagement = async () => {
  moredrawer.value = false;
  // 发送打开群管理窗口的请求
  const data = {
    groupId: nowSession.value.thirdID,
    groupName: nowSession.value.sessionName,
    isGroupMaster: moredrawerObj.value.isGroupMaster,
    isDeputyGroupMaster: moredrawerObj.value.isDeputyGroupMaster,
  };

  ipcRenderer.send("open-group-management", data);
  await syncReplaceGroupUsers(nowSession.value.thirdID);
};

// 举报
const reportShow = ref(false);
const reportclcik = async () => {
  moredrawer.value = false;

  // 检查当前会话是否存在
  if (!nowSession.value || !nowSession.value.thirdID) {
    createMessage("请先选择一个会话");
    return;
  }
  // 传递当前会话信息给举报窗口
  const reportData = {
    thirdType: nowSession.value.thirdType, // 0: 用户, 1: 群组
    thirdID: nowSession.value.thirdID,
    sessionName: nowSession.value.sessionName,
    sessionPic: nowSession.value.sessionPic,
  };

  window.electron.ipcRenderer.send("open-report-window", reportData);
};
// 清空聊天记录
function clearMsg() {
  moredrawer.value = false;
  ElMessageBox.confirm(getI18nPath("cleanMsgHistoryTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    center: true,
    customClass: "group-name-confirm-dialogFriendList",
    lockScroll: false,
    modal: true,
    distinguishCancelAndClose: true,
    dangerouslyUseHTMLString: false,
    showClose: false,
  }).then(() => {
    deleteSessionHistory(nowSession.value);
    nowSession.value.sessionContent = "";
    updateSessionobj(nowSession.value);
    createMessage(getI18nPath("cleanSuccess"));
  });
}
// 退出群聊
const exitChat = async () => {
  try {
    const result = await showExitGroupConfirm();
    const copyNowSession = { ...nowSession.value };
    if (result.confirmed) {
      moredrawer.value = false;

      // 后续逻辑保持不变
      const userInfo = await getUserInfo();
      const data = {
        userId: userInfo.id,
        groupId: nowSession.value.thirdID,
      };
      const res = await apiController.request("signOutGroup", data);
      if (res?.resultCode == 200) {
        if (result.checkboxValue) {
          try {
            deleteSessionHistory(nowSession.value);
            deleteSessionGroud(nowSession.value);
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
          chatStore.setNowSession({});
          chatStore.setLastSelectedThirdID(null);
          nowSession.value.ID = "";
          nowSession.value.sessionContent = "";
          setState({}, "selectedfriend");
          ipcRenderer.send("close-chat-window", {
            thirdID: copyNowSession.thirdID,
            thirdType: copyNowSession.thirdType,
          });
          // TODO: 清理本地文件的逻辑
        } 
        ipcRenderer.send('messageToMain', {
          type: 'refreshGroupDetail',
        });
        getGroupList();
        // sessionGG(nowSession.value);
      } else {
        createMessage("退出群聊失败");
      }
    }
  } catch (error) {
    console.error("退出群组操作失败:", error);
  }
};
const noticeMsg = ref({
  type: 1,
  obj: {},
});
async function announcementClick(val, item) {
  if (val == 2) {
    const userInfo = await getUserInfo();
    userInfoMsg.value = userInfo;
  }
  noticeMsg.value.type = val;
  noticeMsg.value.obj = item;
  moredrawer.value = false;

  // 打开群公告窗口
  const ipcRenderer = window.electron?.ipcRenderer;
  if (ipcRenderer) {
    // 实时获取当前用户在群中的权限，避免使用可能过时的 ref 值
    let isGroupMasterCalc = false;
    let isDeputyGroupMasterCalc = false;

    try {
      // 从群成员列表中获取当前用户的实时权限
      const groupUsers = await ipcRenderer.invoke(
        "getGroupAllUsersByGroupId",
        nowSession.value.thirdID
      );
      const currentUser = groupUsers?.find(
        (u) => u.userId === chatStore.userInfo?.id
      );
      if (currentUser) {
        isGroupMasterCalc = currentUser.isGroupMaster == 1;
        isDeputyGroupMasterCalc = currentUser.isDeputyGroupMaster == 1;
      }
    } catch (error) {
      console.error("获取群成员权限失败，使用缓存值:", error);
      // 降级方案：使用 ref 中的值
      isGroupMasterCalc = isGroupMasterRef.value || false;
      isDeputyGroupMasterCalc = isDeputyGroupMasterRef.value || false;
    }

    // 只传递可序列化的基础数据
    const announcementData = {
      nowSession: {
        thirdID: Number(nowSession.value.thirdID) || 0,
        thirdType: Number(nowSession.value.thirdType) || 0,
        sessionName: String(nowSession.value.sessionName || ""),
        sessionPic: String(nowSession.value.sessionPic || ""),
      },
      userInfoMsg: {
        id: Number(userInfoMsg.value.id) || 0,
        userName: String(userInfoMsg.value.userName || ""),
        userNick: String(userInfoMsg.value.userNick || ""),
      },
      isGroupMaster: Boolean(isGroupMasterCalc),
      noticeMsg: {
        type: Number(noticeMsg.value.type) || 1,
        obj: {
          groupNotice: String(noticeMsg.value.obj?.groupNotice || ""),
          groupNoticeId: String(noticeMsg.value.obj?.groupNoticeId || ""),
          noticeCreateTime: String(noticeMsg.value.obj?.noticeCreateTime || ""),
        },
      },
      isDeputyGroupMaster: Boolean(isDeputyGroupMasterCalc),
      currentUserId: Number(chatStore.userInfo?.id) || 0,
    };

    ipcRenderer.send("open-announcement-window", announcementData);
  }
}
// 群成员搜索过滤（避免不必要的 toLowerCase 调用和空值报错）
const filteredList = computed(() => {
  if (nowSession.value.thirdType === 1) {
    const keyword = (searchGroupName.value || "").toLowerCase();
    const list = moredrawerObj.value.userList?.filter((item) => {
      const markName = item.userMarkName?.toLowerCase() || "";
      const nick = item.userNick?.toLowerCase() || "";
      const userName = item.userName?.toLowerCase() || "";
      return (
        markName.includes(keyword) ||
        nick.includes(keyword) ||
        userName.includes(keyword)
      );
    });
    if (keyword.trim() === "" && !typeShow.value) {
      return list?.slice(0, 20) || [];
    }
    return list || [];
  }
});

// 渐进渲染：展开后按批次增加可见成员，避免一次性渲染过多导致卡顿
const visibleCount = ref(60);
const visibleMembers = computed(() => {
  const base = filteredList.value || [];
  // 收起状态按旧规则（isShow）控制，展开状态按 visibleCount 控制
  if (!typeShow.value) {
    return base.slice(0, isShow.value);
  }
  return base.slice(0, visibleCount.value);
});
const increaseVisible = () => {
  // 每次增加一批，平衡交互与性能
  visibleCount.value += 60;
};
watch(typeShow, (expanded) => {
  if (expanded) {
    // 展开时初始化一批可见数量
    visibleCount.value = 120;
  } else {
    // 收起时重置，避免下次展开直接渲染过多
    visibleCount.value = 60;
  }
});
//输入框校验状态
const inputMarkName = ref(false);
//编辑图标显示状态
const showEditIcon = ref(false);
//好友列表
const currentLength = ref(null); //输入的群名称长度
// 输入焦点更新群名称
const handleInput = () => {
  currentLength.value = calculateEffectiveLength(newGroupName.value);
  // 检查输入的有效性 - 只在长度超限时提示
  if (currentLength.value > 36) {
    createMessage(getI18nPath("groupNameLengthLimit"));
    newGroupName.value = truncateToValidLength(newGroupName.value, 36);
  }
};
// 计算一个文字等于两个字符
const calculateEffectiveLength = (str) => {
  let length = 0;
  for (let char of str) {
    // 判断字符是否为汉字
    if (/[\u4e00-\u9fa5]/.test(char)) {
      length += 2; // 汉字算作2个字符
    } else {
      length += 1; // 字母或其他字符算作1个字符
    }
  }
  return length;
};
// 截取群聊名称到有效长度的函数
const truncateToValidLength = (str, maxLength) => {
  let length = 0;
  let result = "";
  for (let char of str) {
    if (/[\u4e00-\u9fa5]/.test(char)) {
      length += 2; // 汉字算作2个字符
    } else {
      length += 1; // 字母或其他字符算作1个字符
    }
    if (length > maxLength) {
      break;
    }
    result += char;
  }
  return result;
};
// 防止重复调用的标志位
let isProcessing = false;

// 处理输入框失焦事件
const handleBlur = () => {
  // 延迟执行，避免与回车键事件冲突
  setTimeout(() => {
    if (inputMarkName.value && !isProcessing) {
      updateFriendMarkName();
    }
  }, 100);
};

// 处理回车键事件
const handleEnter = () => {
  // 直接执行，不需要延迟
  if (!isProcessing) {
    updateFriendMarkName();
  }
};

const updateFriendMarkName = async () => {
  // 防止重复调用
  if (isProcessing) {
    return;
  }

  isProcessing = true;

  try {
    if (newGroupName.value.trim() === "") {
      createMessage(getI18nPath("groupNameNull"));
    } else if (currentLength.value > 36) {
      createMessage(getI18nPath("groupNameLengthLimit"));
    } else if (
      newGroupName.value.trim() === nowSession.value.sessionName.trim()
    ) {
      inputMarkName.value = false;
      return;
    } else {
      // 显示二次确认框
      try {
        await ElMessageBox.confirm(getI18nPath("groupNameNoChange"), {
          confirmButtonText: getI18nPath("submit"),
          cancelButtonText: getI18nPath("cancel"),
          showClose: true,
          center: true,
          customClass: "group-name-confirm-dialog",
        });

        // 用户点击确认后执行修改逻辑
        inputMarkName.value = false;
        const userInfo = await getUserInfo();
        const updateRepones = await apiController.request("updateGroupName", {
          userId: userInfo.id,
          groupId: nowSession.value.thirdID,
          groupName: newGroupName.value,
        });

        const groupListObj = await window.api.getGroupListOriginal();
        groupListObj.forEach((ele) => {
          const targetId = nowSession.value.thirdID;
          ele.data = ele.data.map((item) => {
            if (item.id === targetId) {
              return { ...item, groupName: newGroupName.value };
            }
            return item;
          });
        });
        nowSession.value.sessionName = newGroupName.value;
        await ipcRenderer.invoke("syncCreateGroupTables", groupListObj);
        const data = {
          messageType: 15,
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          msgState: 1,
          messageBody: {
            groupName: newGroupName.value,
            message: getI18nPath("editGroupName"),
          },
        };

        sendMessage(data);
      } catch (error) {
        // 用户点击取消或关闭对话框的回调处理

        // 重置输入框状态
        inputMarkName.value = false;
        showEditIcon.value = false;

        // 恢复原始群名称
        newGroupName.value = nowSession.value.sessionName;
      }
    }
  } finally {
    // 重置处理标志位
    isProcessing = false;
  }
};

//修改群名称
const toggleMarkNameInput = async (event) => {
  if (moredrawerObj.value.isGroupMaster) {
    newGroupName.value = nowSession.value.sessionName;
    inputMarkName.value = true;
    // 等待DOM更新后再聚焦输入框
    await nextTick();
    groupNameInputRef.value?.focus();
  } else {
    ElMessageBox.confirm(getI18nPath("editGroupTips"), {
      confirmButtonText: getI18nPath("confirm"),
      showCancelButton: false,
    }).then(async () => {});
  }
};

// 鼠标悬停显示编辑图标
const handleMouseEnter = () => {
  showEditIcon.value = true;
};

// 鼠标离开隐藏编辑图标
const handleMouseLeave = (event) => {
  // 检查鼠标是否移动到编辑图标上
  const editIcon = event.relatedTarget;
  if (editIcon && editIcon.closest(".edit-icon")) {
    return; // 如果移动到编辑图标上，不隐藏
  }
  showEditIcon.value = false;
};

// 编辑图标鼠标离开事件
const handleEditIconMouseLeave = () => {
  showEditIcon.value = false;
};
// 群列表点击联系人头像
const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  if (userInfo.id === id) {
    return false;
  }
  const friend = await window.api.getFriendByUserId(id);
  const isMyFriend = await chatStore.getIsFriendFn(id);
  chatStore.setUserInfoCard({
    show: true,
    x: event.pageX - 300,
    y: event.pageY,
    userInfo: {
      ...(friend ? friend : objInfo),
      isFriend: isMyFriend,
    },
  });
  let userUserInfoObj = await apiController.request("userUserInfo", {
    userId: id,
  });
  if (friend) {
    const userInfoCardObj = {
      show: true,
      x: event.pageX - 300,
      y: event.pageY,
      userInfo: {
        ...userUserInfoObj.content.data,
        isFriend: isMyFriend,
        labels: userUserInfoObj.content.data.labels || [],
        ...friend,
      },
    };
    const sessionItem = chatStore.sessionList.find(
      (item) => item.thirdID === userUserInfoObj.content.data.userId
    );
    if (sessionItem) {
      sessionItem.sessionName =
        userInfoCardObj.userInfo.markName || userInfoCardObj.userInfo.userNick;
      updateSessionobj(sessionItem);
    }
    chatStore.setUserInfoCard(userInfoCardObj);
  } else {
    if (userUserInfoObj.resultCode === "200") {
      const userInfoCardObj = {
        show: true,
        x: event.pageX - 300,
        y: event.pageY,
        userInfo: {
          isFriend: isMyFriend,
          labels: userUserInfoObj.content.data.labels || [],
          ...userUserInfoObj.content.data,
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    }
  }
  api.downloadAvatar(`user-${id}`, userUserInfoObj.content.data.userHeadUrl);
};
// 群文件
const groupFileShow = ref(false);
const groupFileClick = async () => {
  moredrawer.value = false;
  groupFileShow.value = true;
};

const isShow = computed(() => {
  if (
    !typeShow.value &&
    filteredList.value &&
    filteredList.value.some(
      (item) =>
        (item.isDeputyGroupMaster == 1 &&
          item.userId == chatStore.userInfo?.id) ||
        (item.isGroupMaster == 1 && item.userId == chatStore.userInfo?.id)
    )
  ) {
    return 14;
  } else {
    return 15;
  }
});
const delSession = async () => {
  try {
    const result = await showDeleteSessionConfirm();
    const copyNowSession = JSON.parse(JSON.stringify(nowSession.value));
    if (result.confirmed) {
      if (result.checkboxValue) {
        deleteSessionGroud(nowSession.value); // 删除会话
        moredrawer.value = false; // 关闭详情
        deleteSessionHistory(nowSession.value); // 删除会话历史
        nowSession.value.sessionContent = ""; // 清空会话内容
        setState({}, "selectedfriend"); // 清空最后选择的会话
        chatStore.setNowSession({}); // 清空会话
        chatStore.setLastSelectedThirdID(null); // 清空最后选择的会话
        nowSession.value.ID = ""; // 清空会话ID
        chatStore.clearChatList({ thirdID: nowSession.value.thirdID });
      } else {
        deleteSessionGroud(nowSession.value);
        moredrawer.value = false;
        chatStore.setNowSession({});
        nowSession.value.ID = "";
        setState({}, "selectedfriend");
      }
      ipcRenderer.send("close-chat-window", {
        thirdID: copyNowSession.thirdID,
        thirdType: copyNowSession.thirdType,
      });
    }
  } catch (error) {
    console.error("删除会话操作失败:", error);
  }
};
const deleteGrounp = () => {
  ElMessageBox.confirm(getI18nPath("deleteGroupTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    center: true,
    customClass: "group-name-confirm-dialogFriendList",
    lockScroll: false,
    modal: true,
    distinguishCancelAndClose: true,
    dangerouslyUseHTMLString: false,
    showClose: false,
  }).then(() => {
    deleteSessionGroud(nowSession.value);
    moredrawer.value = false;
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
    nowSession.value.ID = "";
    createMessage(getI18nPath("deleteSuccess"));
    setState({}, "selectedfriend");
  });
};
// const moredrawerClocse = ref(false)
const moredrawerClocse = () => {
  if (!newGroupName.value) {
    return (moredrawer.value = true);
  } else {
    moredrawer.value = false;
    typeShow.value = false;
  }
};
const handleClose = () => {
  if (inputMarkName.value && !newGroupName.value) {
    createMessage(getI18nPath("groupNameNull"));
  } else {
    moredrawer.value = false;
    typeShow.value = false;
  }
};
const changFileValue = ref({});
const editorRef = ref(null);
const handleDrop = async (e) => {
  // 检查是否有文件被拖拽
  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    // 处理文件拖拽
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 9) {
      createMessage(getI18nPath("sendFileNumberTips"));
      return;
    }
    // 全量文件大小校验
    const hasOversizeFile = files.some(
      (file) => file.size > 2000 * 1024 * 1024
    );
    if (hasOversizeFile) {
      createMessage(getI18nPath("sendFileSizeTips"));
      return;
    }
    // 处理文件上传
    const fileInfos = await Promise.all(
      files.map(async (file) => {
        // 复制文件到下载目录
        const fileInfo = await window.api.copyFileToDownloads(file.path);
        return {
          name: file.name,
          size: file.size,
          path: fileInfo.filePath, // 使用复制后的文件路径
          sizeInM: file.size / (1024 * 1024),
          data: file,
        };
      })
    );
    changFileValue.value = fileInfos;
  }
  // 忽略其他类型的拖拽（如头像拖拽）
};
const clearUnderNum = () => {
  const newSession = JSON.parse(JSON.stringify(nowSession.value));
  if (newSession.thirdType == 2) return;
  if (newSession.unreadNum == 0) return;

  newSession.unreadNum = 0;
  // 清除未读数
  //  nowSession.value.unreadNum = 0;
  updateSessionobj(newSession);
  // 清除@人标识
  chatStore.clearsessionCallIds(nowSession.value.thirdID);
  // 同步清除该群的 [进群申请信息]，与清除@逻辑复用同一入口（仅列表标签消失，不隐藏横幅）
  try {
    localStorage.setItem(`invite_seen_${nowSession.value.thirdID}`, "1");
  } catch (_) {}
};
// 获取群消息后，重新检查群组未读消息的风险检查
const getUserOrGroupInfo = async () => {
  if(nowSession.value.thirdType != 2){
    await chatWarningRef.value?.init();
  }
  // 群组
  // if (nowSession.value.thirdType === 1) {
  //   reCheckGroupMsgRisk();
  // }
};
const sessionListRef = ref(null);
// 重新检查群组未读消息的风险检查，因为点击会话后，才能取完群内是否有白名单用户，之前插入表中的消息没有机会检查，所以未读消息风险检查需要重新检查
const reCheckGroupMsgRisk = () => {
  const currentUnreadNum = sessionListRef.value.currentUnreadNum;
  // 重新计算群组未读消息的风险检查
  const chatList = chatStore.chatList;
  if (currentUnreadNum && chatList.length >= currentUnreadNum) {
    //  从后面截取未读
    const unReadList = chatList.slice(-currentUnreadNum);
    unReadList.forEach(async (item) => {
      item;
      const groupId = item.groupId ?? nowSession.value.thirdID;
      try {
        const serializableItem = {
          clientMsgID: item.clientMsgID,
          groupId: groupId,
          msgType: item.msgType,
          msgContent: item.msgContent,
          senderID: item.senderID,
          msgRiskInfo: item.msgRiskInfo,
        };

        const msgRiskInfo = await ipcRenderer.invoke("sensitiveWordsCheck", {
          ...serializableItem,
          isGroup: true,
        });

        serializableItem.msgRiskInfo = msgRiskInfo;
        // 更新视图
        chatStore.updateDataChat({
          ...serializableItem,
          thirdID: nowSession.value.thirdID,
        });

        // 发送到主进程，更新表
        ipcRenderer.send("renderUpdateGroupChatToTable", serializableItem);
      } catch (error) {
        console.error("Error processing message:", error);
      }
    });
  }
};
const saveDialogVisible = ref(false);
const selectedMessages = computed(() => {
  return chatStore.multiSelectMessages;
});

const handleUserHeadClick = (event, user) => {
  if (user.notActive == 1) {
    createMessage(getI18nPath("notReg"));
    return;
  }
  showCard(event, user.userId, user);
  api.downloadAvatar(`user-${user.userId}`, user.userHeadUrl);
};

// 添加对用户信息卡修改备注的监听
watch(
  () => chatStore.userInfoCard,
  (newVal) => {
    if (newVal && newVal.userInfo && moredrawerObj.value.userList) {
      // 更新 moredrawerObj 中的用户信息
      const updatedUser = moredrawerObj.value.userList.find(
        (user) => user.userId === newVal.userInfo.userId
      );
      if (updatedUser) {
        updatedUser.userMarkName = newVal.userInfo.markName;
      }
    }
  },
  { deep: true }
);
watch(
  () => chatStore.navInd,
  async (newVal) => {
    if (!nowSession?.value.thirdID) return;
    if (nowSession?.value.thirdType == 1) {
      sessionGG(nowSession.value);
    } else {
      if (newVal == 1) {
        chatStore.getIsFriendFn(nowSession.value.thirdID);
      }
    }
  },
  { deep: true }
);

const handleSidebarMouseEnter = () => {
  const sidebar = document.querySelector(".sidebar");
  if (sidebar) {
    sidebar.style.overflow = "auto";
  }
};

const isMac = ref(false);

onMounted(async () => {
  chatStore.userInfo = await getUserInfo();

  // 监听协议调用事件
  ipcRenderer.on("protocol-open-chat", (event, data) => {
    // 确保切换到聊天页面
    chatStore.setNavInd(1);
    
    // 处理用户聊天: simitalk://chat?chatId=12312313
    if (data.type === "user" && (data.chatId || data.userId)) {
      const targetId = String(data.chatId || data.userId);
      // 查找对应的会话
      const targetSession = chatStore.sessionList.find(session => {
        return String(session.thirdID) === targetId && session.thirdType === 0;
      });
      
      if (targetSession) {
        // 如果找到会话，直接打开
        if (chatStore.changeNowSession) {
          chatStore.changeNowSession({
            thirdID: targetSession.thirdID,
            chartType: targetSession.thirdType,
            sessionPic: targetSession.sessionPic,
            sessionName: targetSession.sessionName
          });
        }
      } else {
        // 如果没找到会话，通知主进程导航到会话（会创建新会话）
        ipcRenderer?.send("navigate-to-session", { 
          id: targetId, 
          type: "private", 
          name: "" 
        });
      }
    } 
    // 处理群聊: simitalk://groupChat?groupChatId=12312313
    else if (data.type === "group" && (data.groupId || data.groupChatId)) {
      const targetId = String(data.groupId || data.groupChatId);
      // 查找对应的会话
      const targetSession = chatStore.sessionList.find(session => {
        return String(session.thirdID) === targetId && session.thirdType === 1;
      });
      
      if (targetSession) {
        // 如果找到会话，直接打开
        if (chatStore.changeNowSession) {
          chatStore.changeNowSession({
            thirdID: targetSession.thirdID,
            chartType: targetSession.thirdType,
            sessionPic: targetSession.sessionPic,
            sessionName: targetSession.sessionName
          });
        }
      } else {
        // 如果没找到会话，通知主进程导航到会话（会创建新会话）
        ipcRenderer?.send("navigate-to-session", { 
          id: targetId, 
          type: "group", 
          name: "" 
        });
      }
    }
  });

  ipcRenderer.on("protocol-add-friend", (event, data) => {
    // 打开添加好友功能
    showAddMenu.value = true;
    // 可以进一步打开添加好友的对话框
  });

  ipcRenderer.on("protocol-create-group", (event, data) => {
    // 打开创建群组功能
    showAddMenu.value = true;
    // 可以进一步打开创建群组的对话框
  });

  // 监听群邀请横幅事件
  ipcRenderer.on("group-invite-banner", (event, data) => {
    // 无论是否为当前会话，均更新到全局 banner 状态，供会话列表展示
    chatStore.setGroupInviteBanner(data);
  });

  // 测试监听器：监听所有特殊事件
  ipcRenderer.on("execute-special-event", (event, data) => {
    // 测试：只要是objectType为10就显示提示
    if (data.objectType === 10) {
      // 无论是否为当前会话，均更新到全局 banner 状态，供会话列表展示
      chatStore.setGroupInviteBanner({
        groupId: data.groupId,
        sendUserId: data.sendUserId,
        userIdList: [],
        messageId: data.messageId,
      });
    }
  });

  ipcRenderer.on("refreshGroupDetail", () => {
    sessionGG(nowSession.value);
  });

  ipcRenderer.on("user-mute", (event, data) => {
    sessionGG(nowSession.value);
  });

  ipcRenderer.on("transfer-owner", (event, data) => {
    getGroupInfoWithUserList();
  });

  // 监听群公告刷新事件
  ipcRenderer.on("refresh-group-notice", () => {
    // 重新获取群公告数据
    refreshGroupNotice();
  });
  
  // 监听置顶消息刷新事件
  ipcRenderer.on("refresh-pinned-messages-from-all-windows", async (event, data) => {
    const { groupId } = data || {};
    // 只刷新当前群组的置顶消息
    if (groupId && String(nowSession.value.thirdID) === String(groupId) && nowSession.value.thirdType === 1) {
      await chatStore.refreshPinnedMessages(groupId);
    }
  });

  // 监听从 H5 传递的协议弹窗事件
  ipcRenderer.on("open-protocol-modal", async (event, encryptedData) => {
    try {
      if (!encryptedData || typeof encryptedData !== 'object') {
        throw new Error('参数格式错误');
      }

      // 处理用户聊天
      if (encryptedData.chatId) {
        const chatId = String(encryptedData.chatId);

        // 调用协议弹窗组件的处理函数，直接传递原始数据
        await protocolModalRef.value?.handleProtocolShowModal(null, encryptedData);
      }
      // 处理群聊
      else if (encryptedData.groupChatId) {
        const groupChatId = String(encryptedData.groupChatId);

        // 调用协议弹窗组件的处理函数，直接传递原始数据
        await protocolModalRef.value?.handleProtocolShowModal(null, encryptedData);
      } else {
        throw new Error('缺少必要的参数：chatId 或 groupChatId');
      }
    } catch (error) {
      console.error('🎯 [homeMain] 处理协议弹窗失败:', error);
      createMessage({
        message: '打开协议弹窗失败',
        type: 'error'
      });
    }
  });

  // 获取系统信息
  try {
    const systemInfo = await ipcRenderer.invoke("get-system-info");
    isMac.value = systemInfo.osName === "macOS";
  } catch (error) {
    console.error("获取系统信息失败:", error);
    // 如果获取失败，使用 navigator 作为备选
    isMac.value = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  }
});

// 组件卸载时清理 ResizeObserver
onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
});
const noChatBg = computed(() =>
  import.meta.env.VITE_APP_TYPE === "global"
    ? new URL("../assets/images/simiEmpty.png", import.meta.url).href
    : new URL("../assets/images/logo2.png", import.meta.url).href
);
const getGroupLogFromLocal = async () => {
  const sessionListMap = (await getUserState("sessionListMap")) || {};
  const session = sessionListMap[nowSession.value.thirdID];
  groupLog.value = session?.groupLog || [];
};

// 刷新群公告数据
const refreshGroupNotice = async () => {
  if (nowSession.value.thirdType === 1 && nowSession.value.thirdID) {
    try {
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        groupId: nowSession.value.thirdID,
      };
      const getGroupNotice = await useAsyncData("getGroupNotice", reData);
      if (getGroupNotice?.content) {
        groupLog.value = getGroupNotice.content?.data || [];

        // 更新本地存储
        const sessionListMap = (await getUserState("sessionListMap")) || {};
        if (sessionListMap[nowSession.value.thirdID]) {
          sessionListMap[nowSession.value.thirdID].groupLog =
            getGroupNotice.content?.data || [];
          await setUserState("sessionListMap", sessionListMap);
        }
      }
    } catch (error) {
      console.error("刷新群公告失败:", error);
    }
  }
};
const groupInfoWithUserList = ref({});
const isGroupMasterRef = ref(false);
const isDeputyGroupMasterRef = ref(false);
const inviteConfirmEnabled = ref(false);
const apiController = new UseAsyncDataController();
const getGroupInfoWithUserList = async () => {
  if (nowSession.value.thirdType !== 1) {
    return;
  }
  try {
    const userInfo = await getUserInfo();
    const res = await apiController.request("getGroupInfo", {
      groupId: nowSession.value.thirdID,
      userId: userInfo.id,
    });
    if (res && res.resultCode == 200) {
      groupInfoWithUserList.value = res.content.groupInfo;
      chatStore.setNowGroup(res.content.groupInfo);
      ipcRenderer.send("update-group-info", {
        id: nowSession.value.thirdID,
        groupData: res.content.groupInfo,
      });
      replaceGroupUsers({
        groupInfo: res.content.groupInfo,
        thirdID: nowSession.value.thirdID,
      });
      // 同步群邀请确认开关：后端布尔，true=开启，false=关闭（严格按 content.groupInfo.groupUserReport 布尔取值）
      const rawReport = res?.content?.groupInfo?.groupUserReport;
      const serverInviteConfirm = rawReport === true;
      inviteConfirmEnabled.value = serverInviteConfirm;
      // 同步到全局状态，便于其他组件直接读取
      try {
        await setState(serverInviteConfirm, "currentGroupInviteConfirmEnabled");
      } catch (_) {}
      try {
        const sessionListMap = (await getUserState("sessionListMap")) || {};
        const thirdID = nowSession.value.thirdID;
        sessionListMap[thirdID] = {
          ...(sessionListMap[thirdID] || {}),
          inviteConfirmEnabled: serverInviteConfirm,
        };
        await setUserState("sessionListMap", sessionListMap);
      } catch (_) {}
      const resUser = res.content.groupInfo.userList.find(
        (item) => item.userId === userInfo.id
      );
      // console.log('[pin-permission] group info user:', {
      //   groupId: nowSession.value.thirdID,
      //   userId: userInfo.id,
      //   isGroupMaster: resUser?.isGroupMaster,
      //   isDeputyGroupMaster: resUser?.isDeputyGroupMaster,
      //   revokePermissions: resUser?.revokePermissions,
      // });
      // 保存权限标志（1 表示真）
      isGroupMasterRef.value = resUser?.isGroupMaster == 1;
      isDeputyGroupMasterRef.value = resUser?.isDeputyGroupMaster == 1;
      const hasPinPermission = isGroupMasterRef.value || isDeputyGroupMasterRef.value;
      chatStore.setHasRevokePermission(hasPinPermission);
      try {
        const sessionListMap = (await getUserState("sessionListMap")) || {};
        const thirdID = nowSession.value.thirdID;
        sessionListMap[thirdID] = {
          ...(sessionListMap[thirdID] || {}),
          hasRevokePermission: hasPinPermission
        };
        await setUserState("sessionListMap", sessionListMap);
      } catch (_) {}
    }
  } catch (e) {
    groupInfoWithUserList.value = null;
    if (e.code !== "ERR_CANCELED") {
    }
  }
};
watch(nowSession, (newVal, oldVal) => {
  // 切换会话时，清除旧会话的置顶消息用户名缓存
  if (oldVal?.thirdID && oldVal.thirdID !== newVal?.thirdID) {
    const oldGroupKey = String(oldVal.thirdID);
    pinnedUserCache.value.delete(oldGroupKey);
    
    // 清除旧会话置顶消息的 _userName 缓存
    chatStore.pinnedMessages?.forEach(item => {
      delete item._userName;
    });
  }
  
  if (newVal && newVal.thirdType === 1) {
    // 有人退出，重进群时重新获取
    if (newVal.thirdID === chatStore.checkSessionStatusId) {
      sessionGG(newVal);
    }
  } else {
    groupDetail.value.groupType = true;
  }
});

watch(
  () => chatStore.checkSessionStatusId,
  (sessionId) => {
    if (
      sessionId &&
      nowSession.value?.thirdType === 1 &&
      String(nowSession.value?.thirdID) === String(sessionId)
    ) {
      sessionGG(nowSession.value);
    }
  }
);
watch(
  () => nowSession.value.thirdID,
  async (newVal, oldVal) => {
    if (newVal) {
      groupDetail.value = {
        groupType: true,
      };
      groupInfoWithUserList.value = null;
      apiController.abortAll();
      moredrawer.value = false;
      chatStore.setForwardMsgList([]);
      try {
        const sessionListMap = (await getUserState("sessionListMap")) || {};
        const cachedPermission = sessionListMap[newVal]?.hasRevokePermission;
        // 弱网时避免使用过期的 true 权限，先隐藏，等待 sessionGG 刷新
        if (cachedPermission === false) {
          chatStore.setHasRevokePermission(false);
        } else {
          chatStore.setHasRevokePermission(false);
        }
      } catch (_) {
        chatStore.setHasRevokePermission(false);
      }
      getGroupLogFromLocal();
      getGroupInfoWithUserList();
      // console.log('[pin-permission] sessionGG start:', {
      //   thirdID: newVal,
      //   thirdType: nowSession.value?.thirdType,
      // });
      sessionGG(newVal);
      
      // 会话切换时清空待发送的文件队列，防止文件发送到错误的会话
      if (oldVal && oldVal !== newVal) {
        changFileValue.value = [];
      }
    }
  },
  {
    immediate: true,
  }
);

const changeNewSession = (session) => {
  const id = session.id;
  const newSession = chatStore.sessionList.find((item) => item.thirdID === id);
  newSession && sessionListRef.value.selectSession(newSession);
};

// 处理横幅点击事件
const handleBannerClick = (event) => {
  // 隐藏当前用户的横幅
  chatStore.hideGroupInviteBanner(nowSession.value.thirdID);

  // 打开群管理功能
  showGroupManagement();
};
// 处理创建群聊及添加好友事件
const showAddMenu = ref(false);

// 处理协议遮罩层打开按钮（现在由 protocolModal 组件内部处理，这里只保留事件监听）
const handleProtocolOpen = (data) => {
  // 协议遮罩层的打开逻辑已经移到 protocolModal 组件内部
  // 这里只保留事件处理，用于后续可能的扩展
};

// 处理协议遮罩层关闭
const handleProtocolClose = () => {
  // 协议遮罩层的关闭逻辑已经移到 protocolModal 组件内部
};

// 直接发起群聊框
const startGroupChatShow = ref(false);
const toggleClick = () => {
  showAddMenu.value = !showAddMenu.value;
};
// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
  const addButtonContainer = event.target.closest(".add-button-container");
  if (!addButtonContainer && showAddMenu.value) {
    showAddMenu.value = false;
  }
};
onMounted(() => {
  document.addEventListener("click", handleClickOutside);
  // 先移除可能存在的旧监听器，避免重复注册
  ipcRenderer.removeAllListeners("community-selected", communitySelectedHandler);
  ipcRenderer.on("community-selected", communitySelectedHandler);
  // 当主窗口失去焦点时，自动关闭 moredrawer
  const onWindowBlur = () => {
    try {
      if (moredrawer && moredrawer.value) {
        moredrawer.value = false;
      }
    } catch (e) {
      console.error('onWindowBlur error', e);
    }
  };
  window.addEventListener('blur', onWindowBlur);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
  ipcRenderer.removeAllListeners("community-selected", communitySelectedHandler);
  try {
    window.removeEventListener('blur', onWindowBlur);
  } catch (e) {}
});

const handleCreateGroup = () => {
  // 发起群聊逻辑
  showAddMenu.value = false;
  startGroupChatShow.value = true;
};

const handleAddFriend = () => {
  // 添加朋友逻辑
  showAddMenu.value = false;
  // 打开好友通知窗口
  ipcRenderer.send("open-addfriend-window");
};

const openHistory = async () => {
  // 获取当前窗口的 webContentsId 作为标识
  const currentWebContentsId = await ipcRenderer.invoke('get-current-webcontents-id');
  
  // 打开聊天记录；同一会话且窗口已前台时不再刷新
  const status = await ipcRenderer.invoke('history-window-status');
  if (status?.open && status.sessionId === nowSession.value.thirdID) {
    // 即使是同一会话，也要更新调用窗口 ID
    ipcRenderer.send('update-history-caller-window', {
      callerWindowId: currentWebContentsId
    });
    
    if (!status.focused) {
      ipcRenderer.send('focus-history-window');
    }
    return;
  }

  ipcRenderer.send("open-history-window",{
    sessionId: nowSession.value.thirdID,
    thirdType: nowSession.value.thirdType,
    callerWindowId: currentWebContentsId,
  });
};
const locateMsg = async (itemOrId) => {
  const msgId = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.messageId : itemOrId;
  const pinId = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.pinId : undefined;
  const locateId = pinId || msgId;
  const { thirdID, thirdType, sessionPic, sessionName } = nowSession.value;
  
  // 先检查消息是否已经在当前聊天列表中
  const candidates = [locateId, msgId].filter(Boolean);
  const loadedMsg = chatStore.chatList.find((item) =>
    candidates.some((id) => item.clientMsgID === id || item.serverMsgID === id)
  );
  const isDeleted = chatStore.isMessageDeleted?.(thirdID, locateId) || false;
  
  if (loadedMsg) {
    // 消息已加载，直接定位，避免重新加载导致闪烁
    chatStore.locateClientMsgId = loadedMsg.clientMsgID || locateId;
  } else if (isDeleted) {
    createMessage(getI18nPath("messageNotExist"), "warning");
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
  
  // 定位后，调用已读置顶消息接口（异步执行，不阻塞定位）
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
          // 标记为已移除
          chatStore.markPinnedRemoved(thirdID, pinnedMsg.messageId, pinnedMsg.pinId);
          
          // 从数组中移除：使用严格匹配，只匹配同一条消息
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

// ========== 置顶消息相关 ==========

// Loading 状态
const isRemovingPin = ref(false);

// 移除置顶消息
const removePinnedMessage = async (event, item) => {
  // 阻止事件冒泡，避免触发 locateMsg
  event.stopPropagation();
  
  if (isRemovingPin.value) return; // 防止重复点击
  
  try {
    // 显示确认对话框
    await ElMessageBox.confirm(getI18nPath('deletPinMsg'), getI18nPath('confirmRemovePin'), {
      confirmButtonText: getI18nPath('confirm'),
      cancelButtonText: getI18nPath('cancel'),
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
    
    // 调用移除置顶接口
    const res = await useAsyncData("unpinGroupMsg", {
      groupId: nowSession.value.thirdID,
      messageId: item.messageId
    });
    
    if (!res) {
      createMessage(getI18nPath('deletPinMsgFail'));
      return;
    }
    
    if (isSuccessCode(res?.resultCode)) {
      createMessage(getI18nPath('deletPinMsgSuccess'));

      // 本地移除对应置顶消息
      chatStore.removePinnedMessage(item.messageId);
      
      // 添加提示消息到聊天列表
      chatStore.addPinTipMessage(
        'unpin',
        userInfo,
        nowSession.value.thirdID,
        nowSession.value.thirdType
      );
      
      // 广播置顶消息刷新事件到所有窗口
      await broadcastPinnedMessagesRefresh(nowSession.value.thirdID);
    } else {
      createMessage(getI18nPath('deletPinMsgFail'));
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('移除置顶失败:', error);
      createMessage(getI18nPath('deletPinMsgFail'));
    }
  } finally {
    isRemovingPin.value = false;
  }
};

const groupFilesClick = () => {
  ipcRenderer.send('open-group-files', {
    groupId: nowSession.value.thirdID,
    groupName: nowSession.value.sessionName
  });
}

</script>
<template>
  <div class="homemain">
    <div class="sidebar" :style="{ width: `${sidebarWidth}px` }">
      <div
        :style="{
          padding: `${15}px`,
          width: '100%',
          boxSizing: 'border-box',
          position: 'sticky',
          top: '0',
          background: '#fff',
          zIndex: '1',
          appRegion: 'drag',
        }"
      >
        <searchComponent @closeSearch="handleSidebarMouseEnter" />
        <div class="add-button-container">
          <img
            class="addImg"
            src="@/assets/images/add.png"
            alt=""
            @click="toggleClick"
          />
          <!-- 添加菜单弹出层 -->
          <div v-if="showAddMenu" class="add-menu">
            <div class="add-menu-item" @click="handleCreateGroup">
              <img src="../assets/images/gchat.png" alt="" />
              <span>{{ getI18nPath("createGroup") }}</span>
            </div>
            <div class="add-menu-item" @click="handleAddFriend">
              <img src="../assets/images/addf.png" alt="" />
              <span>{{ getI18nPath("addFriend") }}</span>
            </div>
          </div>
        </div>
      </div>
      <sessionList
        @getUserOrGroupInfo="getUserOrGroupInfo"
        @getList="sessionGG(nowSession)"
        ref="sessionListRef"
        :groupDetail="groupDetail"
      />
    </div>
    <div class="drag-bar" :style="{ width: `${dragBarwidth}px` }">
      <div @mousedown="startDrag" @touchstart="startDrag" />
    </div>
    <div
      class="main"
      :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }"
      @click="clearUnderNum"
      @mouseenter="handleSidebarMouseEnter"
      @focus="handleSidebarMouseEnter"
    >
      <div
        class="nochat"
        v-if="!nowSession.ID"
        :style="{
          background: `url(${noChatBg}) center center no-repeat`,
          backgroundSize: '120px',
        }"
      ></div>
      <div class="main-box" v-else>
        <div class="main-box-top">
          <div
            class="disFix"
            :style="{
              marginBottom:
                groupLog?.length > 0 && nowSession.thirdType === 1
                  ? '10px'
                  : '10px',
            }"
          >
            <div class="main-box-top-title-system-config" v-if="nowSession.thirdID === 'system'" @click="showSystemNoticeInfo">
              <!-- <CommonAvatarImage
                :url="nowSession.sessionPic"
                :name="`user-${nowSession.thirdID}`"
                alt=""
                class="bigIcon"
              /> -->
              <div class="infos">
                <span class="main-box-top-title-text">
                  {{ nowSession.sessionName }}
                  <img
                    class="iconUrlSystem"
                    :src="chatStore.systemNoticeConfig.iconUrl"
                    alt=""
                  />
                </span>
                <span class="infoSystem">{{
                  chatStore.systemNoticeConfig.info
                }}</span>
              </div>
            </div>
            <p class="main-box-top-title" @click="showMore" v-else>
              <authBadge
                :nickname="nowSession.sessionName"
                :userId="nowSession.thirdType === 0 ? nowSession.thirdID : null"
                :groupId="
                  nowSession.thirdType === 1 ? nowSession.thirdID : null
                "
                :type="nowSession.thirdType === 0 ? 'user' : 'group'"
                 :afterText="(() => {
                  if (nowSession.thirdType !== 1) return null;
                  const groupKey = String(nowSession.thirdID || '');
                  const keyMatched = String(nowGroup?.groupId || nowGroup?.groupID || nowGroup?.id || '') === groupKey;
                  if (!keyMatched) return null;
                  const count = Number(nowGroup?.groupCurrenPersonNum ?? groupDetail?.groupCurrenPersonNum ?? 0);
                  return count > 0 ? `(${count})` : null;
                })()"
                :showAuthText="true"
              />
            </p>
            <div class="rightOprates">
              <img 
                v-if="nowSession.thirdType != 2" 
                class="history" 
                src="../assets/images/chat.png" 
                alt="" 
                @click="openHistory" 
                :style="{ marginTop: !isMac ? '10px' : '0px' }"
              />
              <img
                v-if="nowSession.thirdType != 2"
                src="../assets/images/icon_more.png"
                alt=""
                class="icon_more"
                @click="showMore"
                :style="{ marginTop: !isMac ? '10px' : '0px' }"
              />
            </div>
          </div>
          <div class="banner-and-messages-container">
            <div
              class="group-invite-tips"
              v-if="chatStore.isGroupInviteBannerVisible(nowSession.thirdID)"
              @click="handleBannerClick"
              @touchstart="handleBannerClick"
              @touchend="handleBannerClick"
              style="app-region: no-drag"
              :data-debug="`show: ${chatStore.isGroupInviteBannerVisible(nowSession.thirdID)}, thirdID: ${nowSession.thirdID}`"
            >
              <img
                src="../assets/images/group-invite.png"
                class="group-invite-icon"
              />
              <span>{{ getI18nPath("newInviteGroup") }}</span>
            </div>
            <div class="topmessageAndNotice">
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
                  <span class="pinnedCount">{{ getI18nPath('all') }}{{ chatStore.pinnedMessages.length }}{{ getI18nPath('tiao') }}</span>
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
                    >{{getI18nPath('remove')}}</span>
                  </div>
                </div>
              </template>
            </el-tooltip>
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
                  style="margin-left: auto;  color: #3988ff;" 
                  @click="removePinnedMessage($event, item)"
                  v-if="chatStore.hasRevokePermission"
                >{{getI18nPath('remove')}}</span>
              </div>
            </div>
            <el-tooltip
              effect="tooltip_customized"
              placement="bottom"
              popper-class="sub-poper-class"
              v-if="nowSession.thirdType === 1 && groupLog?.length > 0"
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
                    >{{ getI18nPath("all") }}{{ groupLog.length }}{{ getI18nPath("number") }}</span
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
        </div>
        <div id="main-chat-contain">
          <ChatWarning
            ref="chatWarningRef"
            :thirdID="nowSession.thirdID"
            :thirdType="nowSession.thirdType"
            :groupInfoWithUserList="groupInfoWithUserList"
            v-if="nowSession.thirdID && showChatWarning && nowSession.thirdType != 2"
          />
          <div class="netWorkCLass" v-if="!online">
            <img
              src="../assets/images/svg/no-wifi.svg"
              style="width: 16px; height: 16px; margin-right: 5px"
              alt=""
            />
            {{ getI18nPath("networkTips") }}
          </div>
          <div
            class="main-box-content"
            @dragover.prevent
            @drop.prevent="handleDrop"
            v-loading="chatHistoryloading"
          >
            <!-- 聊天室 -->
            <chat-list></chat-list>
          </div>
          <editor
            v-if="nowSession.thirdType != 2"
            v-show="!chatStore.multiSelect"
            @dragover.prevent
            @drop.prevent="handleDrop"
            :groupDetail="groupDetail"
            :changFileValue="changFileValue"
          ></editor>
          <MultiSelectBar
            v-if="chatStore.multiSelect"
            @saveDialogVisible="saveDialogVisible = true"
          />
        </div>
      </div>
    </div>
    <template v-if="nowSession.thirdID">
      <el-drawer
        v-model="moredrawer"
        size="300px"
        :show-close="false"
        :with-header="false"
        :before-close="handleClose"
        :destroy-on-close="false"
        :duration="0"
        :class="{ 'no-transition': noDrawerTransition }"
        :modal-class="noDrawerTransition ? 'no-transition' : ''"
        append-to="#main-chat-contain"
      >
        <div class="moredrawer" v-if="!groupDetails" >
          <template v-if="!showGroupUserListDialog">
            <div class="moredrawer-input">
              <el-input
                class="moredrawer-top-search"
                v-model="searchGroupName"
                :placeholder="getI18nPath('searchGroupUser')"
                :prefix-icon="Search"
                v-if="nowSession.thirdType === 1"
              />
            </div>
            <div v-custom-scroll class="moredrawer-content">
              <div class="group-info" v-if="nowSession.thirdType === 1">
              <div class="group-number">
                {{ getI18nPath("groupMember") }}
              </div>
              <div class="group-item" @click="showGroupUserList">
                {{ nowGroup?.groupCurrenPersonNum || 0 }}
                {{ getI18nPath("groupMemberNum") }}
                <img src="@/assets/images/icon_arrow.png" class="group-arrow" />
              </div>
            </div>
            <div class="moredrawer-top">
              <ul class="moredrawer-userlist">
                <!-- 加上添加按钮显示20个 初始展示20个 查看更多全部展示 -->
                <template v-if="!showMoreLoading">
                  <li
                    v-for="(item, index) in visibleMembers"
                    :key="item.userId || index"
                    @click.stop="handleUserHeadClick($event, item)"
                  >
                    <div class="userHead">
                      <CommonAvatarImage
                        class="header"
                        :style="{
                          border: item.isDeputyGroupMaster
                            ? '3px solid #07C160'
                            : item.isGroupMaster
                              ? '3px solid #EF872B'
                              : '3px solid transparent',
                        }"
                        :url="item.userHeadUrl"
                        :name="`user-${item.userId}`"
                      />
                      <div class="notActive" v-if="item.notActive == 1">
                        {{ getI18nPath("notReg") }}
                      </div>
                    </div>
                    <authBadge
                      :nickname="item.userMarkName || item.userNick"
                      :userId="item.userId"
                      type="user"
                      :border-radius="12"
                    />
                  </li>
                </template>
                <template v-else>
                  <!-- 骨架屏显示 -->
                  <li
                    v-for="i in 14"
                    :key="`skeleton-${i}`"
                    class="skeleton-item"
                  >
                    <div class="skeleton-avatar"></div>
                    <div class="skeleton-text"></div>
                  </li>
                </template>
                <!-- isGroupMaster是否群主 -->
                <!-- groupUserReport 是否需要审核 -->
                <!-- thirdType 好友类型  0单聊   1群聊 -->
                <!-- v-if="moredrawerObj.isGroupMaster || !moredrawerObj.groupUserReport || nowSession.thirdType === 0" -->
                <li
                  class="add"
                  v-if="nowSession.thirdType == 0"
                  @click="showCard($event, nowSession.thirdID)"
                >
                  <CommonAvatarImage
                    class="header"
                    :url="nowSession.sessionPic"
                    :name="`user-${nowSession.thirdID}`"
                    alt=""
                  />
                  <authBadge
                    :nickname="nowSession.sessionName"
                    :userId="
                      nowSession.thirdType === 0 ? nowSession.thirdID : null
                    "
                    :groupId="
                      nowSession.thirdType === 1 ? nowSession.thirdID : null
                    "
                    :type="nowSession.thirdType === 0 ? 'user' : 'group'"
                    class="session-list-info-name"
                  />
                </li>
                <li
                  class="add"
                  v-if="!showMoreLoading"
                  @click="addFriendClcik(nowSession.thirdType, 0)"
                >
                  <img
                    src="../assets/images/icon_add.png"
                    alt=""
                    style="border: 1px dashed #b3b3b3"
                  />
                  <span>{{ getI18nPath("add") }}</span>
                </li>
                <!-- {{ filteredList }} -->
                <li
                  class="add"
                  @click="addFriendClcik(nowSession.thirdType, 1)"
                  v-if="
                    moredrawerObj.isGroupMaster ||
                    (filteredList &&
                      filteredList.some(
                        (item) =>
                          item.isDeputyGroupMaster == 1 &&
                          item.userId == chatStore.userInfo.id
                      ))
                  "
                >
                  <img
                    src="../assets/images/sc@2x.png"
                    alt=""
                    style="border: none; width: 37px; height: 37px"
                  />
                  <span>{{ getI18nPath("deletePeople") }}</span>
                </li>
                <div
                  v-if="typeShow && (filteredList?.length || 0) > visibleCount"
                  class="viewMore"
                  @click="increaseVisible"
                >
                  {{ getI18nPath("seeMore") }}
                  <img
                    src="../assets/images/icon_arrow.png"
                    alt=""
                    style="width: 12px; height: 12px; transform: rotate(90deg)"
                  />
                </div>
              </ul>
              <div class="moredrawer-top-box">
                <!-- 群组名称部分 -->
                <template v-if="!showMoreLoading">
                  <div
                    v-if="
                      nowSession.thirdType === 1 && moredrawerObj.isGroupMaster
                    "
                    class="community-bind"
                  >
                    <p class="top-box-title">
                        {{ getI18nPath("groupCommunity") }}
                    </p>
                    <div class="community-bind-row">
                      <p class="community-bind-name" :class="{ 'no-bind-relation': !hasCommunityBound }">
                        {{ communityDisplayName }}
                        <el-tag round v-if="isCommunityPending">{{ getI18nPath("communityPending") }}</el-tag>
                      </p>
                      <el-link
                        underline="never"
                        class="community-bind-btn"
                        :loading="communityActionLoading"
                        @click="handleCommunityButtonClick"
                        
                      >
                        {{ communityButtonText }}
                      </el-link>
                    </div>
                  </div>
                  <div
                    v-if="nowSession.thirdType === 1"
                    class="groupNameContainer"
                  >
                    <div class="top-box-title">
                      {{ getI18nPath("groupName") }}
                    </div>
                    <div style="justify-content: flex-end">
                      <div v-if="!inputMarkName" class="seesionName-container">
                        <p class="seesionName">
                          {{ nowSession.sessionName }}
                        </p>
                        <el-icon
                          size="16"
                          v-show="moredrawerObj.isGroupMaster"
                          style="cursor: pointer; color: #7f7f7f"
                          @click="toggleMarkNameInput"
                          ><Edit
                        /></el-icon>
                      </div>
                      <input
                        v-else
                        v-model="newGroupName"
                        :placeholder="getI18nPath('inputRemark')"
                        class="remark-input"
                        style="width: 100%"
                        size="small"
                        ref="groupNameInputRef"
                        @blur="handleBlur"
                        @input="handleInput"
                        @keyup.enter="handleEnter"
                      />
                    </div>
                  </div>
                </template>
                <!-- 骨架屏显示 -->
                <div
                  v-if="showMoreLoading && nowSession.thirdType === 1"
                  class="skeleton-box"
                >
                  <div class="skeleton-title"></div>
                  <div class="skeleton-content"></div>
                </div>
                <!-- 群公告部分 -->
                <template v-if="!showMoreLoading">
                  <div
                    v-if="nowSession.thirdType === 1"
                    @click="announcementClick(1, {})"
                  >
                    <div style="overflow: hidden">
                      <p class="top-box-title">
                        {{ getI18nPath("groupAnnouncement") }}
                      </p>
                      <p
                        class="top-box-content"
                        v-if="moredrawerObj.groupNoticeLog&&!moredrawerObj.groupNoticeLog.noticeContent"
                      >
                        {{ getI18nPath("ownerNotSet") }}
                      </p>
                      <p class="top-box-content" v-else-if="moredrawerObj.groupNoticeLog">
                        {{
                          moredrawerObj.groupNoticeLog.noticeContent.replace(
                            /\\n/g,
                            "\n"
                          )
                        }}
                      </p>
                    </div>
                    <img src="../assets/images/icon_arrow.png" alt="" />
                  </div>
                </template>
                <!-- 群公告骨架屏 -->
                <div
                  v-if="showMoreLoading && nowSession.thirdType === 1"
                  class="skeleton-box"
                >
                  <div>
                    <div
                      class="skeleton-title"
                      style="margin-bottom: 8px"
                    ></div>
                    <div class="skeleton-content" style="width: 180px"></div>
                  </div>
                  <div class="skeleton-arrow"></div>
                </div>
                <div v-if="groupQrCodeVisible" @click="showGroupQrCode">
                  <div>
                    <p class="top-box-title">
                      {{ getI18nPath("groupQrCode") }}
                    </p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <div v-if="groupNameCardVisible" @click="showgroupNameCard">
                  <div>
                    <p class="top-box-title">
                      {{ getI18nPath("groupNameCard") }}
                    </p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <div v-if="groupManagementVisible" @click="showGroupManagement">
                  <div>
                    <p class="top-box-title">
                      {{ getI18nPath("groupManagement") }}
                    </p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <!-- 群文件 -->
                <!-- <div v-if="nowSession.thirdType === 1" @click="groupFilesClick">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("groupFiles") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div> -->
                <!-- 举报 -->
                <div @click="reportclcik">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("report") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
              </div>
              <div class="moredrawer-top-box">
                <div style="cursor:pointer" @click="openHistory">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("searchChatHistory") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
              </div>
              <div class="moredrawer-top-box" v-if="moredrawerObj.isGroupMaster || moredrawerObj.isDeputyGroupMaster">
                <div style="cursor:pointer">
                  <div>
                    <p class="top-box-title">{{getI18nPath("visitorView")}}</p>
                  </div>
                  <el-switch
                    :model-value="moredrawerObj.allowVisitorView == 1"
                    @change="toggleVisitorView"
                  />
                </div>
              </div>
              <div class="moredrawer-top-box">
                <div>
                  <div>
                    <p class="top-box-title">{{ getI18nPath("pinChat") }}</p>
                  </div>
                  <el-switch
                    :model-value="nowSession.isTop == 1"
                    @change="changeGroupUserSetting(1)"
                  />
                </div>
                <div>
                  <div>
                    <p class="top-box-title">
                      {{ getI18nPath("msgNoRemind") }}
                    </p>
                  </div>
                  <el-switch
                    :model-value="nowSession.disturbSetting == 1"
                    @change="changeGroupUserSetting(2)"
                  />
                </div>
                <div v-if="nowSession.thirdType == 0">
                  <div>
                    <p class="top-box-title">
                      {{ getI18nPath("special") }}
                    </p>
                  </div>
                  <el-switch
                    :model-value="!!nowSession.isSpecial"
                    @change="toggleSpecial()"
                  />
                </div>
              </div>
            </div>
            <p class="moredrawer-btn" @click="delSession">
              {{ getI18nPath("deleteSession") }}
            </p>
            <!-- <p class="moredrawer-btn" @click="deleFriend">删除好友</p> -->
            <p
              class="moredrawer-btn"
              v-if="nowSession.thirdType === 1 && !moredrawerObj.isGroupMaster"
              @click="exitChat()"
            >
              {{ getI18nPath("exitGroup") }}
            </p>
            <p class="moredrawer-btn" @click="clearMsg()">
              {{ getI18nPath("cleanMsgHistory") }}
            </p>
            </div>
          
          </template>
          <template v-else>
            <div
              class="group-user-list-overlay"
              @click.self="handleOverlayClick"
            >
              <div class="group-user-list-panel">
                <GroupUserList
                  :groupId="nowSession.thirdID"
                  :visible="showGroupUserListDialog"
                  @close="closeGroupUserList"
                  @back="backToMoreDrawer"
                />
              </div>
            </div>
          </template>
        </div>
        <div class="moredrawer" v-else>
          <div class="groupNameClass">
            <div class="groupTitle">{{ getI18nPath("groupName") }}</div>
            <div class="groupNameMsg">{{ nowSession.sessionName }}</div>
          </div>
          <div class="deleteGroup">
            <p class="moredrawer-btn" @click="deleteGrounp">
              {{ getI18nPath("deleteGroup") }}
            </p>
          </div>
        </div>
      </el-drawer>
    </template>

    <!-- 私聊点击加号 创建群聊 -->
    <createChatList
      v-if="addFriendShow"
      v-model:addFriendShow="addFriendShow"
      :mutualFriend="mutualFriend"
      :thirdType="nowSession.thirdType"
      :nowSession="nowSession"
      :addFrientType="addFrientType"
      :filteredList="moredrawerObj.userList"
      @getList="submitCreateChartSuccess(nowSession)"
      @changeNewSession="changeNewSession"
    ></createChatList>

    <!-- 举报投诉 -->
    <reportItem
      v-if="reportShow"
      v-model:reportShow="reportShow"
      :nowSession="nowSession"
    ></reportItem>
    <!-- 群文件 -->
    <groupFileList
      v-if="groupFileShow"
      v-model:groupFileShow="groupFileShow"
      :nowSession="nowSession"
    ></groupFileList>

    <hebingMsg v-if="chatStore.hebingMsgData.show" />
    <save-file-dialog
      v-if="saveDialogVisible"
      v-model:visible="saveDialogVisible"
      :files="selectedMessages"
    />

    <!-- 群成员列表全屏展示 -->

    <!-- 直接发起群聊 -->
    <startGroupChat
      v-if="startGroupChatShow"
      :startGroupChatShow="startGroupChatShow"
      @update:startGroupChatShow="startGroupChatShow = $event"
      @changeNewSession="changeNewSession"
    />
    
    <!-- 协议参数遮罩层（组件内部管理状态和逻辑） -->
    <protocolModal
      ref="protocolModalRef"
      @open="handleProtocolOpen"
      @close="handleProtocolClose"
    />
    <AddFriendReqDialog v-if="nowSession.thirdType != 2"  v-model:visible="addFriendReqDialogShow" :userId="nowSession.thirdID" />
  </div>
</template>
<style scoped lang="less">
.homemain {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: calc(100% - 64px);
  height: 100%;

  .sidebar {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    max-width: 400px;
    height: 100%;
    background-color: #f7f7f7;
    overflow-y: scroll;
    div {
      display: flex;
      align-items: center;
      // justify-content: space-between;
    }
    /* .sidebar-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 12px;
      box-sizing: border-box;

      .el-icon-menu {
        width: 1.5em;
        height: 1.5em;
        cursor: pointer;
      }
    } */
  }

  .drag-bar {
    width: 1px;
    height: 100%;
    background-color: #e0e0e0;
    position: relative;
    div {
      cursor: ew-resize;
      z-index: 10;
      content: "";
      position: absolute;
      top: 0;
      left: -4px;
      width: 18px;
      height: 100%;
      background-color: transparent;
    }
  }

  .main {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-overflow: ellipsis;
    /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
    white-space: nowrap;
    /*让文字不换行*/
    overflow: hidden;

    /*超出要隐藏*/
    .nochat {
      width: 100%;
      height: 100%;
      background-size: auto auto;
      -webkit-app-region: drag;
    }

    .main-box {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      .moredrawer-top-search {
        position: sticky;
        top: 0;
      }
      #main-chat-contain {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 100%;
        overflow: hidden;
        position: relative;
        flex: 1;
        :deep(.el-overlay) {
          position: absolute;
          background-color: transparent;
        }
      }
      .main-box-top {
        -webkit-app-region: drag;
        width: 99%;
        /* height: 66px; */
        background-color: #f3f3f3;
        border-bottom: 1px solid #e0e0e0;
        display: flex;
        /* align-items: center; */
        justify-content: flex-start;
        // padding-left: 27px;
        position: relative;
        flex-direction: column;
        padding: 20px 0 5px 25px;
        min-height: 39px;
        .main-box-top-title {
          line-height: 22px;
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.125);
          color: #000;
          max-width: calc(100% - 150px);
          display: inline-block;
          cursor: pointer;

          // authBadge 组件样式定制 - 确保边框不被切断
          :deep(.auth-container) {
            max-width: 100%;
            display: inline-flex;
            align-items: center;

            &.user-auth {
              // 给边框留出足够空间，避免被切断
              max-width: calc(100% - 4px);
              margin: 0 2px;
            }

            .nickname {
              text-overflow: ellipsis;
              white-space: nowrap;
              overflow: hidden;
              flex: 1;
              min-width: 0;
            }

            .user-auth-icon {
              flex-shrink: 0;
            }
          }
        }

        .main-box-top-title-system-config {
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 10px;
          -webkit-app-region: no-drag;
          .main-box-top-title-text {
            color: #5388f4;
            font-size: 16px;
          }
          .bigIcon {
            width: 30px;
            height: 30px;
            border-radius: 5px;
          }
          .infos {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: flex-start;
            gap: 5px;
          }
          .iconUrlSystem {
            width: 15px;
            height: 15px;
          }
          .infoSystem {
            font-size: 13px;
            color: #737373;
          }
        }

        .main-box-top-count {
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.0625);

          color: #1a1a1a;
        }
        .rightOprates{
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 10px;

          .history{
            cursor: pointer;
            width: 24px;
            height: 24px;
            app-region: no-drag;
            transform: scale(1.1);

            &:hover {
              background: rgba(0,0,0,0.05);
            }
          }
        }
        .icon_more {
          width: 24px;
          height: 24px;
          margin-left: auto;
          margin-right: 30px;
          cursor: pointer;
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
          // width: 300px;
          // max-width: 300px;
          border-radius: 8px;
          padding: 5px  15px 5px 5px;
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
      }

      .main-box-content {
        width: 100%;
        flex: 1;
        overflow-y: auto;
        background-color: #f3f3f3;
        margin-right: 2px;
      }
    }
  }

  .moredrawer {
    width: 100%;
    line-height: 1.1; //部分文字显示不全，yg等字母会被遮住底部一点，增加行高；或者更换字体也可
    -webkit-app-region: no-drag;
    .moredrawer-content{
      height: calc(100vh - 160px);
    }
    /* overflow-x: hidden; */
    .moredrawer-input {
      padding: 20px 18px 0;
      box-sizing: border-box;
      background: #fff;
      position: sticky;
      top: 0;
      z-index: 2020;
    }
    .moredrawer-top {
      padding: 0px 10px 0px;
      box-sizing: border-box;
      position: relative;
      z-index: 2019;
      .moredrawer-userlist {
        width: 100%;
        padding-top: 15px;
        box-sizing: border-box;
        border-bottom: 1px solid #ebebeb;
        display: flex;
        /* justify-content: space-between; */
        align-items: center;
        flex-wrap: wrap;

        li {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 25%;
          margin-bottom: 12px;
          position: relative;
          cursor: pointer;
          box-sizing: border-box;
          img {
            width: 33px;
            height: 33px;
            border-radius: 10px;
          }

          span {
            display: inline-block;
            width: 65px;
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #7f7f7f;
            margin-top: 8px;
            padding-bottom: 2px;
          }

          // authBadge 组件样式定制 - 确保所有容器高度一致
          :deep(.auth-container) {
            justify-content: center;
            margin-top: 2px;
            max-width: 90%;
            min-height: 20px; // 统一最小高度
            display: flex;
            align-items: center;

            .nickname {
              font-size: 12px;
              text-align: center;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              line-height: 16px; // 统一行高
            }

            // 用户认证样式 - 保持边框但确保高度一致
            &.user-auth {
              padding: 0.5px 4px; // 调整内边距
              box-sizing: border-box; // 包含边框在内计算高度
              min-height: 20px; // 与普通容器相同的最小高度
            }

            .user-auth-icon {
              width: 12px;
              height: 12px;
              margin-right: 2px;
              padding-bottom: 1px;
              flex-shrink: 0;
            }
          }
        }

        li:nth-child(4n) {
          margin-right: 0;
        }

        li.add {
          img {
            border-radius: 10px;
          }
          .session-list-info-name {
            font-size: 13px;
            margin-top: 5px;
            // width: 100%;
            text-overflow: ellipsis;
            overflow: hidden;
            white-space: nowrap;

            :deep(.auth-container) {
              max-width: 100%;
              overflow: hidden;

              .nickname {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
            }
          }
        }
      }

      .moredrawer-top-box {
        width: 100%;
        padding: 10px 0;
        border-bottom: 1px solid #ebebeb;

        .top-box-title {
          font-weight: 600;
          flex-shrink: 0;
        }
        div {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 0;
          overflow: hidden;
          div {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            padding: 0;
            flex-grow: 0;
            // font-weight: 600;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #191919;
            max-width: 90%;
            // flex-shrink: 0;

            .seesionName-container {
              display: flex;
              align-items: center;
              justify-content: flex-end;
              width: 100%;
              cursor: pointer;
              transition: all 0.2s ease;
              padding: 4px 8px;
              border-radius: 4px;

              &:hover {
                background-color: rgba(0, 0, 0, 0.05);
              }
            }

            .seesionName {
              white-space: nowrap;
              /* 确保文本在一行内显示 */
              overflow: hidden;
              /* 超出部分隐藏 */
              text-overflow: ellipsis;
              font-size: 14px;
              color: #7f7f7f;
              text-align: right;
              flex: 1;
              margin-right: 8px;
            }

            .edit-icon {
              width: 14px;
              height: 14px;
              opacity: 0.6;
              transition: opacity 0.2s ease;
              cursor: pointer;
              margin-left: 8px;
              &:hover {
                opacity: 1;
              }
            }
            .top-box-content {
              width: 250px; /* 或其他合适的宽度 */
              font-weight: 400;
              font-size: calc(var(--global-font-size) * 0.875);
              color: #7f7f7f;
              margin-top: 9px;
              white-space: nowrap;
              /* 确保文本在一行内显示 */
              overflow: hidden;
              /* 超出部分隐藏 */
              text-overflow: ellipsis;
              /* 使用省略号表示文本溢出 */
            }
          }

          img {
            width: 20px;
            height: 20px;
          }
        }
        .community-bind {
          display: block;
          .top-box-title{
            font-size: calc(var(--global-font-size) * 0.875);
            color: #191919;
            margin-bottom: 10px;
          }
        }
        .community-bind-row {
          width: 100%;
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          max-width: 100%;
          .community-bind-name {
            user-select: text;
            color: #409eff;
            flex: 1;
            white-space: nowrap;
            /* 确保文本在一行内显示 */
            overflow: hidden;
            /* 超出部分隐藏 */
            text-overflow: ellipsis;
            /* 使用省略号表示文本溢出 */
          }
          .no-bind-relation {
            color: #7f7f7f;
          }
        }
        .community-bind-btn {
          padding: 0 8px;
          color: #409eff;
          font-size: 14px;
        }
        .groupNameContainer {
          display: block;
          .top-box-title {
            margin-bottom: 10px;
          }
          .seesionName-container {
            align-items: start;
            padding: 0;
            flex-direction: row;
            justify-content: start;
            .seesionName {
              max-width: 90%;
            }
            p {
              flex: none !important;
            }
            &:hover {
              background-color: transparent;
            }
          }
          input {
            padding: 0;
            border: none;
            font-size: 14px;
            background: rgba(0, 0, 0, 0.05);
            &:focus {
              outline: none;
            }
          }
        }
      }

      .moredrawer-top-box:last-child {
        border-bottom: none;
      }
    }

    .moredrawer-btn {
      width: 100%;
      font-size: calc(var(--global-font-size) * 0.875);
      color: #e55e58;
      text-align: center;
      line-height: 56px;
      border-top: 1px solid #ebebeb;
      cursor: pointer;
    }
    .group-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0px 18px 0px;
      margin-top: 15px;

      .group-number {
        font-family: PingFang SC;
        font-weight: 500;
        font-size: 14px;
        color: #000000;
      }
      .group-item {
        font-family: PingFang SC;
        font-weight: 400;
        font-size: 14px;
        color: #7f7f7f;
        display: flex;
        align-items: center;
        cursor: pointer;
        transition: all 0.2s ease;
        padding: 4px 8px;
        border-radius: 4px;

        &:hover {
          background-color: rgba(0, 0, 0, 0.05);
          color: #333;
        }
      }
      .group-arrow {
        width: 12px;
        height: 12px;
      }
    }
  }

  .viewMore {
    width: 100%;
    font-weight: 400;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #7f7f7f;
    padding-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
}

.disFix {
  display: flex;
  align-items: center;
  p,
  span {
    -webkit-app-region: no-drag;
  }
  span {
    font-weight: 500;
    font-size: calc(var(--global-font-size) * 1.125);
    color: #1a1a1a;
  }
}

.notice,.topmessage {
  border-radius: 4px;
  max-width: 250px;
  min-width: 180px;
  max-height: 300px;
  overflow-y: auto;
  -webkit-app-region: no-drag;
  cursor: pointer;
  :deep::-webkit-scrollbar {
    width: 8px; /* 滚动条宽度 */
  }
  flex-grow: 1;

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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
      // flex: 1;
      min-width: 0;
      /* 允许文本占据剩余空间且可收缩，避免遮挡操作按钮 */
      padding: 1px 0px;
      margin-right: 10px;
    }

    .noticeMsg {
      white-space: nowrap;
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
      width: 74%;
    }

    .pinnedCount {
      margin-left: auto;
      flex-shrink: 0;
      /* 防止"共x条"被压缩 */
      padding-left: 8px;
      flex: none;
      /* 不占据剩余空间 */
    }

    img {
      width: 18px;
      height: 18px;
      margin-right: 10px;
      flex-shrink: 0;
      /* 防止图标被压缩 */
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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
      // flex: 1;
      // min-width: 300px;
    }
    .remove {
      margin-left: auto;
      color: #3988ff;
      flex-shrink: 0;
      /* 防止"移除"按钮被压缩 */
      padding-left: 8px;
      /* 与左侧内容保持间距 */
    }
  }
}
.groupNameClass {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* margin-top: 10px; */
  /* border-top: solid 1px #ccc; */
  .groupTitle {
    flex-shrink: 0;
    margin-right: 10px;
  }
  .groupNameMsg {
    font-size: calc(var(--global-font-size) * 0.875);
    color: #7f7f7f;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
:deep(.el-drawer__body) {
  padding: 0 !important;
}
.netWorkCLass {
  color: #747474;
  line-height: 1.5;
  padding: 10px 0;
  width: 100%;
  text-align: center;
  font-size: calc(var(--global-font-size) * 0.875);
  display: flex;
  align-items: center;
  justify-content: center;
}
.userHead {
  position: relative;
}
 .header {
    object-fit: cover;
  }
.notActive {
  width: 100%;
  // width: 38px;
  color: #fff;
  font-size: calc(var(--global-font-size) * 0.5625);
  position: absolute;
  bottom: 0;
  text-align: center;
  left: 0;
  background: #000;
  padding: 2px 0;
  opacity: 0.7;
  border-radius: 0px 0px 10px 10px;
}

/* 骨架屏样式 */
.skeleton-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 25%;
  margin-bottom: 17px;
}

.skeleton-avatar {
  width: 33px;
  height: 33px;
  border-radius: 10px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-text {
  width: 50px;
  height: 12px;
  margin-top: 8px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

// @keyframes shimmer {
//   0% {
//     background-position: 200% 0;
//   }
//   100% {
//     background-position: -200% 0;
//   }
// }

/* 群组信息骨架屏 */
.skeleton-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  width: 100%;
}

.skeleton-title {
  width: 80px;
  height: 16px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-content {
  width: 120px;
  height: 16px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-arrow {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
:deep(.el-input__inner) {
  height: 32px;
  line-height: 32px;
  padding-top: 3px;
  padding-bottom: 0 !important;
  font-size: calc(var(--global-font-size) * 0.8125);
}
:deep(.el-input__inner::placeholder) {
  font-size: calc(var(--global-font-size) * 0.8125);
  line-height: 32px !important;
}
:deep(.el-input__wrapper) {
  background: #eaeaea !important;
  border-radius: 6px !important;
  outline: none !important;
}
.add-button-container {
  position: relative;
  margin-left: 10px;
  cursor: pointer;
  -webkit-app-region: no-drag !important;
}
.addImg {
  width: 32px;
  height: 32px;
  cursor: pointer;
  border-radius: 6px;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }
}
.add-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 99998;
  background: transparent;
}

.add-menu {
  position: absolute;
  top: 50px;
  right: -5px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 8px;
  z-index: 99999;
  display: flex;
  flex-direction: column;
  min-width: 100px;
  max-width: 200px;
  align-items: flex-start;
  white-space: wrap;

  &::before {
    content: "";
    position: absolute;
    top: -10px;
    right: 10px;
    width: 0;
    height: 0;
    border-left: 10px solid transparent;
    border-right: 10px solid transparent;
    border-bottom: 10px solid #fff;
    filter: drop-shadow(0 -1px 1px rgba(0, 0, 0, 0.2));
  }

  &::after {
    content: "";
    position: absolute;
    top: -7px;
    right: 15px;
    width: 0;
    height: 0;
    border-left: 7px solid transparent;
    border-right: 7px solid transparent;
  }
}

.add-menu-item {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 8px;
  cursor: pointer;
  width: 90%;
  transition: background-color 0.2s ease;
  white-space: normal;

  img {
    width: 20px;
    height: 20px;
    margin-right: 5px;
    transition: filter 0.2s ease;
  }

  &:hover {
    background-color: #3988ff !important;
    border-radius: 4px;
    span {
      color: #fff !important;
    }

    img {
      filter: brightness(0) invert(1);
    }
  }

  span {
    font-size: 14px;
    color: #333;
    white-space: normal;
    word-wrap: break-word;
    line-height: 1.2;
  }
}
.no-transition :deep(.el-drawer__wrapper),
.no-transition :deep(.el-overlay),
.no-transition :deep(.el-drawer) {
  transition: none !important;
  animation: none !important;
}

.topmessageAndNotice{
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-right: 20px;
}

.banner-and-messages-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-start;
  padding-right: 20px;
  width: 100%;
}

.noticeList,.topmessageList{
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

/* 群名称修改确认对话框样式 */
.group-name-confirm-dialog {
  text-align: center;
  width: 281px;
  border-radius: 10px;
}

.group-name-confirm-dialog .el-message-box__title {
  text-align: center;
  font-weight: bold;
  margin-top: 10px;
}

.group-name-confirm-dialog .el-message-box__content {
  text-align: center;
  font-weight: bold;
  color: #000;
  font-size: 16px;
}

.group-name-confirm-dialog .el-message-box__btns {
  text-align: center;
  padding-bottom: 15px;
  padding-top: 30px;
}

.group-user-list-overlay {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  z-index: 2050; /*层级要高于 moredrawer (2019/2020)，但低于名片 (2111)*/
  display: flex;
  justify-content: flex-end;
  /* top 值由 ResizeObserver 动态设置 */
}

.group-user-list-panel {
  width: 300px;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  border-left: 1px solid #e5e5e5;
}

.group-name-confirm-dialog .el-button {
  margin: 0 10px;
  width: 40%;
}
</style>
