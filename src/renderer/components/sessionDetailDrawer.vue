<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useRoute } from "vue-router";
import { Search, Edit } from "@element-plus/icons-vue";
import { ElMessageBox } from "element-plus";
import { useAsyncData, UseAsyncDataController } from "@/api";
import { useChatStore } from "@/store/pinia";
import { getUserInfo, setState } from "@/store";
import { setUserState } from "@/store/userStore";
import {
  showExitGroupConfirm,
  showDeleteSessionConfirm,
} from "@/common/utils/confirmDialog";
import {
  updateSessionobj,
  deleteSessionHistory,
  deleteSessionGroud,
  changeSessionTableDist,
  sendMessage,
} from "@/common/utils/ipcRendererEvents.js";
import { updateSessionStatus } from "@/api/session";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { setOrUpdateGroupUserAll } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import useI18nPath from "@/hook/useI18n";
import { createMessage } from "@/common/plugins/globalMessage";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import GroupUserList from "@/components/groupUserList.vue";
import createChatList from "@/components/createChatList.vue";
import reportItem from "@/components/reportItem.vue";

const { getI18nPath, code2Translate } = useI18nPath('message.renderer.components.homeMain');
const chatStore = useChatStore();
const route = useRoute();
const isChatWindow = computed(() => route.name === "chatWindow" || route.query?.chatWindow);
const closeChatWindowIfNeeded = () => {
  if (!isChatWindow.value) return;
  window.close?.();
};
const { ipcRenderer } = window.electron;
const apiController = new UseAsyncDataController();
const api = window.api || {};

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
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
  appendTo: {
    type: String,
    default: "#main-chat-contain",
  },
  isMac: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(["update:modelValue"]);

const drawerVisible = computed({
  get: () => props.modelValue,
  set: (val) => emit("update:modelValue", val),
});

const session = computed(() => props.session || {});
const nowGroup = computed(() => props.nowGroup || {});
const groupDetail = computed(() => props.groupDetail || {});

const groupInfoWithUserList = ref({});
const moredrawerObj = ref({});
const groupDetails = ref(false);
const showMoreLoading = ref(false);
const searchGroupName = ref("");
const typeShow = ref(false);
const noDrawerTransition = ref(false);
const showGroupUserListDialog = ref(false);
let resizeObserver = null;

const communityInfo = computed(() => {
  return {
    communityId: moredrawerObj.value.communityId,
    auditStatus: moredrawerObj.value.auditStatus,
    communityName: moredrawerObj.value.communityName,
  };
});
const communityActionLoading = ref(false);
const hasCommunityBound = computed(() => {
  return (
    communityInfo.value.auditStatus === 1 ||
    (communityInfo.value.auditStatus === null &&
      communityInfo.value.communityId &&
      communityInfo.value.communityName)
  );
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
const communityButtonText = computed(() => {
  const status = communityInfo.value.auditStatus;
  if (status === 0) return getI18nPath("communityRevoke");
  if (status === 1 || (status === null && communityInfo.value.communityId && communityInfo.value.communityName)) {
    return getI18nPath("communityUnbind");
  }
  return getI18nPath("communityBind");
});

const showGroupUserList = () => {
  searchGroupName.value = "";
  if (session.value.thirdType === 1) {
    showGroupUserListDialog.value = true;
    nextTick(() => {
      const mainBoxTop = document.querySelector(".main-box-top");
      const overlay = document.querySelector(".group-user-list-overlay");

      if (mainBoxTop && overlay) {
        resizeObserver = new ResizeObserver(() => {
          const height = mainBoxTop.offsetHeight;
          overlay.style.top = `${height}px`;
        });

        resizeObserver.observe(mainBoxTop);
        const height = mainBoxTop.offsetHeight;
        overlay.style.top = `${height}px`;
      }
    });
  }
};

const closeGroupUserList = () => {
  showGroupUserListDialog.value = false;
  drawerVisible.value = false;
  typeShow.value = false;
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

const backToMoreDrawer = (payload) => {
  showGroupUserListDialog.value = false;
  if (payload?.instant) {
    noDrawerTransition.value = true;
    nextTick(() => {
      drawerVisible.value = true;
      requestAnimationFrame(() => {
        noDrawerTransition.value = false;
      });
    });
  } else {
    drawerVisible.value = true;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

const handleOverlayClick = (event) => {
  event.stopPropagation();
  event.preventDefault();
  showGroupUserListDialog.value = false;
  drawerVisible.value = false;
  typeShow.value = false;
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
};

const changeGroupUserSetting = (num) => {
  if (num === 1) {
    const changedIsTop = session.value.isTop === 1 ? 0 : 1;
    ipcRenderer.send("changeSessionStatus", { ...session.value }, { isTop: changedIsTop });
    updateSessionStatus({ ...session.value }, { isTop: changedIsTop });
    session.value.isTop = changedIsTop;
  } else {
    const changed = session.value.disturbSetting === 1 ? 0 : 1;
    ipcRenderer.send("changeSessionStatus", { ...session.value }, { disturbSetting: changed });
    updateSessionStatus({ ...session.value }, { disturbSetting: changed });
    session.value.disturbSetting = changed;
  }
  session.value.unreadNum = 0;
  changeSessionTableDist(session.value);
};

const addFriendShow = ref(false);
const mutualFriend = ref([]);
const addFrientType = ref(0);
const addFriendClcik = async (val, num) => {
  addFrientType.value = num;
  if (val === 1) {
    mutualFriend.value = moredrawerObj.value.userList;
  }
  drawerVisible.value = false;
  addFriendShow.value = true;
};

const groupQrCodeVisible = computed(() => session.value.thirdType === 1);
const showGroupQrCode = async () => {
  drawerVisible.value = false;
  let groupInfo = {};
  if (groupDetail.value.id) {
    groupInfo = groupDetail.value;
  } else {
    groupInfo = nowGroup.value;
  }
  if (!groupInfo || !groupInfo.groupQrcodeUrl) return;
  ipcRenderer.send("open-qr-code-preview", {
    groupName: session.value.sessionName,
    faceURL: session.value.sessionPic,
    groupQrcodeUrl: groupInfo.groupQrcodeUrl,
    groupUserCount: groupInfo.groupCurrenPersonNum,
    groupUserReport: moredrawerObj.value?.groupUserReport ? 1 : 0,
  });
};

const groupNameCardVisible = computed(() => session.value.thirdType === 1);
const showgroupNameCard = async () => {
  drawerVisible.value = false;
  let groupInfo = {};
  if (groupDetail.value.id) {
    groupInfo = groupDetail.value;
  } else {
    groupInfo = nowGroup.value;
  }
  if (!groupInfo) return;
  console.log("groupInfo", groupInfo);
  ipcRenderer.send("open-group-name-card", {
    type: "group",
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
    session.value.thirdType === 1 &&
    (moredrawerObj.value.isGroupMaster || moredrawerObj.value.isDeputyGroupMaster)
  );
});
const showGroupManagement = async () => {
  drawerVisible.value = false;
  const data = {
    groupId: session.value.thirdID,
    groupName: session.value.sessionName,
    isGroupMaster: moredrawerObj.value.isGroupMaster,
    isDeputyGroupMaster: moredrawerObj.value.isDeputyGroupMaster,
  };
  ipcRenderer.send("open-group-management", data);
  await syncReplaceGroupUsers(session.value.thirdID);
};

const groupFilesClick = () => {
  drawerVisible.value = false;
  ipcRenderer.send('open-group-files', {
    groupId: session.value.thirdID,
    groupName: session.value.sessionName
  });
};

const reportShow = ref(false);
const reportclcik = async () => {
  drawerVisible.value = false;
  if (!session.value || !session.value.thirdID) {
    createMessage("请先选择一个会话");
    return;
  }
  const reportData = {
    thirdType: session.value.thirdType,
    thirdID: session.value.thirdID,
    sessionName: session.value.sessionName,
    sessionPic: session.value.sessionPic,
  };
  window.electron.ipcRenderer.send("open-report-window", reportData);
};

const openHistory = async () => {
  const status = await ipcRenderer.invoke("history-window-status");
  if (status?.open && status.sessionId === session.value.thirdID) {
    if (!status.focused) {
      ipcRenderer.send("focus-history-window");
    }
    return;
  }
  ipcRenderer.send("open-history-window", {
    sessionId: session.value.thirdID,
    thirdType: session.value.thirdType,
  });
};

function clearMsg() {
  drawerVisible.value = false;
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
    deleteSessionHistory(session.value);
    session.value.sessionContent = "";
    updateSessionobj(session.value);
    createMessage(getI18nPath("cleanSuccess"));
  });
}

const exitChat = async () => {
  try {
    const result = await showExitGroupConfirm();
    if (result.confirmed) {
      drawerVisible.value = false;
      const userInfo = await getUserInfo();
      const data = { userId: userInfo.id, groupId: session.value.thirdID };
      const res = await apiController.request("signOutGroup", data);
      if (res?.resultCode == 200) {
        if (result.checkboxValue) {
          try {
            deleteSessionHistory(session.value);
            deleteSessionGroud(session.value);
           
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
          chatStore.setNowSession({});
          chatStore.setLastSelectedThirdID(null);
          session.value.ID = "";
          session.value.sessionContent = "";
          setState({}, "selectedfriend");
          // 关闭独立窗口
          ipcRenderer.send("close-chat-window", { 
            thirdID: session.value.thirdID, 
            thirdType: session.value.thirdType 
          });
          closeChatWindowIfNeeded();
          ipcRenderer.send("messageToMain", { 
            type:"deleteSessionHistory",
            data:JSON.parse(JSON.stringify(session.value))
          });
        }
        
        ipcRenderer.send('messageToMain', {
          type: 'refreshGroupDetail',
        })
      } else {
        createMessage("退出群聊失败");
      }
    }
  } catch (error) {
    console.error("退出群组操作失败:", error);
  }
};

const noticeMsg = ref({ type: 1, obj: {} });
const userInfoMsg = ref({});
const isGroupMasterRef = ref(false);
const isDeputyGroupMasterRef = ref(false);
async function announcementClick(val, item) {
  if (val == 2) {
    const userInfo = await getUserInfo();
    userInfoMsg.value = userInfo;
  }
  noticeMsg.value.type = val;
  noticeMsg.value.obj = item;
  drawerVisible.value = false;
  const ipcRenderer = window.electron?.ipcRenderer;
  if (ipcRenderer) {
    let isGroupMasterCalc = false;
    let isDeputyGroupMasterCalc = false;
    try {
      const groupUsers = await ipcRenderer.invoke("getGroupAllUsersByGroupId", session.value.thirdID);
      const currentUser = groupUsers?.find((u) => u.userId === chatStore.userInfo?.id);
      if (currentUser) {
        isGroupMasterCalc = currentUser.isGroupMaster == 1;
        isDeputyGroupMasterCalc = currentUser.isDeputyGroupMaster == 1;
      }
    } catch (error) {
      console.error("获取群成员权限失败，使用缓存值:", error);
      isGroupMasterCalc = isGroupMasterRef.value || false;
      isDeputyGroupMasterCalc = isDeputyGroupMasterRef.value || false;
    }

    const announcementData = {
      nowSession: {
        thirdID: Number(session.value.thirdID) || 0,
        thirdType: Number(session.value.thirdType) || 0,
        sessionName: String(session.value.sessionName || ""),
        sessionPic: String(session.value.sessionPic || ""),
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

const filteredList = computed(() => {
  if (session.value.thirdType === 1) {
    const keyword = (searchGroupName.value || "").toLowerCase();
    const list = moredrawerObj.value.userList?.filter((item) => {
      const markName = item.userMarkName?.toLowerCase() || "";
      const nick = item.userNick?.toLowerCase() || "";
      const userName = item.userName?.toLowerCase() || "";
      return markName.includes(keyword) || nick.includes(keyword) || userName.includes(keyword);
    });
    if (keyword.trim() === "" && !typeShow.value) {
      return list?.slice(0, 20) || [];
    }
    return list || [];
  }
});

const visibleCount = ref(60);
const visibleMembers = computed(() => {
  const base = filteredList.value || [];
  if (!typeShow.value) {
    return base.slice(0, isShow.value);
  }
  return base.slice(0, visibleCount.value);
});
const increaseVisible = () => {
  visibleCount.value += 60;
};
watch(typeShow, (expanded) => {
  if (expanded) {
    visibleCount.value = 120;
  } else {
    visibleCount.value = 60;
  }
});

const inputMarkName = ref(false);
const showEditIcon = ref(false);
const currentLength = ref(null);
const newGroupName = ref("");
const groupNameInputRef = ref(null);

const calculateEffectiveLength = (str) => {
  let length = 0;
  for (let char of str) {
    if (/[ -]/.test(char)) {
      length += 1;
    } else {
      length += 2;
    }
  }
  return length;
};
const truncateToValidLength = (str, maxLength) => {
  let length = 0;
  let result = "";
  for (let char of str) {
    if (/[ -]/.test(char)) {
      length += 1;
    } else {
      length += 2;
    }
    if (length > maxLength) break;
    result += char;
  }
  return result;
};
const handleInput = () => {
  currentLength.value = calculateEffectiveLength(newGroupName.value);
  if (currentLength.value > 36) {
    createMessage(getI18nPath("groupNameLengthLimit"));
    newGroupName.value = truncateToValidLength(newGroupName.value, 36);
  }
};
let isProcessing = false;
const handleBlur = () => {
  setTimeout(() => {
    if (inputMarkName.value && !isProcessing) {
      updateFriendMarkName();
    }
  }, 100);
};
const handleEnter = () => {
  if (!isProcessing) {
    updateFriendMarkName();
  }
};

const updateFriendMarkName = async () => {
  if (isProcessing) return;
  isProcessing = true;
  try {
    if (newGroupName.value.trim() === "") {
      createMessage(getI18nPath("groupNameNull"));
    } else if (currentLength.value > 36) {
      createMessage(getI18nPath("groupNameLengthLimit"));
    } else if (newGroupName.value.trim() === session.value.sessionName.trim()) {
      inputMarkName.value = false;
      return;
    } else {
      try {
        await ElMessageBox.confirm(getI18nPath("groupNameNoChange"), {
          confirmButtonText: getI18nPath("submit"),
          cancelButtonText: getI18nPath("cancel"),
          showClose: true,
          center: true,
          customClass: "group-name-confirm-dialog",
        });

        inputMarkName.value = false;
        const userInfo = await getUserInfo();
        await apiController.request("updateGroupName", {
          userId: userInfo.id,
          groupId: session.value.thirdID,
          groupName: newGroupName.value,
        });

        const groupListObj = await window.api.getGroupListOriginal();
        groupListObj.forEach((ele) => {
          const targetId = session.value.thirdID;
          ele.data = ele.data.map((item) => {
            if (item.id === targetId) {
              return { ...item, groupName: newGroupName.value };
            }
            return item;
          });
        });
        session.value.sessionName = newGroupName.value;
        await ipcRenderer.invoke("syncCreateGroupTables", groupListObj);
        const data = {
          messageType: 15,
          chartType: session.value.thirdType,
          targetID: session.value.thirdID,
          msgState: 1,
          messageBody: {
            groupName: newGroupName.value,
            message: getI18nPath("editGroupName"),
          },
        };
        sendMessage(data);
      } catch (error) {
        inputMarkName.value = false;
        showEditIcon.value = false;
        newGroupName.value = session.value.sessionName;
      }
    }
  } finally {
    isProcessing = false;
  }
};

const toggleMarkNameInput = async () => {
  if (moredrawerObj.value.isGroupMaster) {
    newGroupName.value = session.value.sessionName;
    inputMarkName.value = true;
    await nextTick();
    groupNameInputRef.value?.focus();
  } else {
    ElMessageBox.confirm(getI18nPath("editGroupTips"), {
      confirmButtonText: getI18nPath("confirm"),
      showCancelButton: false,
    }).then(async () => {});
  }
};

const handleMouseEnter = () => {
  showEditIcon.value = true;
};
const handleMouseLeave = (event) => {
  const editIcon = event.relatedTarget;
  if (editIcon && editIcon.closest(".edit-icon")) {
    return;
  }
  showEditIcon.value = false;
};
const handleEditIconMouseLeave = () => {
  showEditIcon.value = false;
};

const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  if (userInfo.id === id) return false;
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
  let userUserInfoObj = await apiController.request("userUserInfo", { userId: id });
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
    const sessionItem = chatStore.sessionList.find((item) => item.thirdID === userUserInfoObj.content.data.userId);
    if (sessionItem) {
      sessionItem.sessionName = userInfoCardObj.userInfo.markName || userInfoCardObj.userInfo.userNick;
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
  api.downloadAvatar?.(`user-${id}`, userUserInfoObj.content.data.userHeadUrl);
};


const isShow = computed(() => {
  if (
    !typeShow.value &&
    filteredList.value &&
    filteredList.value.some(
      (item) =>
        (item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo?.id) ||
        (item.isGroupMaster == 1 && item.userId == chatStore.userInfo?.id)
    )
  ) {
    return 14;
  }
  return 15;
});

const delSession = async () => {
  try {
    const result = await showDeleteSessionConfirm();
    if (result.confirmed) {
      if (result.checkboxValue) {
        deleteSessionGroud(session.value);
        drawerVisible.value = false;
        deleteSessionHistory(session.value);
        session.value.sessionContent = "";
        setState({}, "selectedfriend");
        chatStore.clearChatList({ thirdID: session.value.thirdID });
      } else {
        deleteSessionGroud(session.value);
        drawerVisible.value = false;
        chatStore.setNowSession({});
        session.value.ID = "";
        setState({}, "selectedfriend");
      }
      closeChatWindowIfNeeded();
    }
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
    session.value.ID = "";
    // 通知主进程清除选中会话
    ipcRenderer.send("messageToMain", {
        type: "clear-selected-session",
    });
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
    deleteSessionGroud(session.value);
    drawerVisible.value = false;
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
    session.value.ID = "";
    createMessage(getI18nPath("deleteSuccess"));
    setState({}, "selectedfriend");
    closeChatWindowIfNeeded();
    // 通知主进程清除选中会话
    ipcRenderer.send("messageToMain", {
        type: "clear-selected-session",
    });
  });
};

const moredrawerClocse = () => {
  if (!newGroupName.value) {
    return (drawerVisible.value = true);
  }
  drawerVisible.value = false;
  typeShow.value = false;
};
const handleClose = () => {
  if (inputMarkName.value && !newGroupName.value) {
    createMessage(getI18nPath("groupNameNull"));
  } else {
    drawerVisible.value = false;
    typeShow.value = false;
  }
};

const filteredListLimitWatcher = watch(
  () => chatStore.userInfoCard,
  (newVal) => {
    if (newVal && newVal.userInfo && moredrawerObj.value.userList) {
      const updatedUser = moredrawerObj.value.userList.find((user) => user.userId === newVal.userInfo.userId);
      if (updatedUser) {
        updatedUser.userMarkName = newVal.userInfo.markName;
      }
    }
  },
  { deep: true }
);

const refreshMoredrawerObj = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    groupId: session.value.thirdID,
  };
  const res = await useAsyncData("simpleGroupInfo", reData);
  if (res.resultCode == 200) {
    Object.assign(moredrawerObj.value, res.content?.groupInfo);
  }
};

onMounted(() => {
  ipcRenderer.removeAllListeners("community-selected");
  ipcRenderer.on("community-selected", (_event, payload = {}) => {
    console.log("community-selected payload", payload);
    bindCommunity(payload || {});
  });
});

onBeforeUnmount(() => {
  ipcRenderer.removeAllListeners("community-selected");
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  filteredListLimitWatcher();
});

const getCommunityIdFromSource = (source = {}) => {
  return source?.communityId ?? null;
};

const openCommunitySelect = () => {
  if (!session.value || session.value.thirdType !== 1) return;
  ipcRenderer.send("open-community-select-window", {
    groupId: session.value.thirdID,
  });
};

const bindCommunity = async (payload = {}) => {
  const targetId = getCommunityIdFromSource(payload);
  if (!targetId) return;
  if (!session.value || session.value.thirdType !== 1) return;
  if (communityActionLoading.value) return;
  communityActionLoading.value = true;
  try {
    const params = {
      groupId: session.value.thirdID,
      communityId: targetId,
      applyReason: payload.reason,
    };
    const res = await useAsyncData("groupBindCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityBindSuccess"));
      refreshMoredrawerObj();
    } else {
      createMessage(code2Translate(res?.resultCode, getI18nPath("communityOperateFailed"), res.content));
    }
  } catch (error) {
    console.error("groupBindCommunity error", error);
    createMessage(getI18nPath("communityOperateFailed"));
  } finally {
    communityActionLoading.value = false;
  }
};

const unbindCommunity = async () => {
  if (!session.value || session.value.thirdType !== 1) return;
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
      groupId: session.value.thirdID,
      communityId: communityInfo.value.communityId,
    };
    const res = await useAsyncData("groupUnBindCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityUnbindSuccess"));
      refreshMoredrawerObj();
    } else {
      createMessage(code2Translate(res?.resultCode, getI18nPath("communityOperateFailed")));
    }
  } catch (error) {
    if (error !== "cancel" && error !== "close") {
      console.error("groupBindCommunity unbind error", error);
      createMessage(getI18nPath("communityOperateFailed"));
    }
  } finally {
    communityActionLoading.value = false;
  }
};

const revokeBindingCommunity = async () => {
  if (!session.value || session.value.thirdType !== 1) return;
  if (communityActionLoading.value) return;
  communityActionLoading.value = true;
  try {
    const params = {
      groupId: session.value.thirdID,
      communityId: communityInfo.value.communityId,
    };
    const res = await useAsyncData("revokeBindingCommunity", params);
    if (res && res.resultCode == 200) {
      createMessage(getI18nPath("communityRevokeSuccess"));
      refreshMoredrawerObj();
    } else {
      createMessage(code2Translate(res?.resultCode, getI18nPath("communityOperateFailed")));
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
  if (status === 1 || (status === null && communityInfo.value.communityId && communityInfo.value.communityName)) {
    unbindCommunity();
  } else if (status === 0) {
    revokeBindingCommunity();
  } else {
    openCommunitySelect();
  }
};

const handleUserHeadClick = (event, user) => {
  if (user.notActive == 1) {
    createMessage(getI18nPath("notReg"));
    return;
  }
  showCard(event, user.userId, user);
  api.downloadAvatar?.(`user-${user.userId}`, user.userHeadUrl);
};

const groupLog = ref([]);

const moredrawerContentInit = async () => {
  groupLog.value = [];
  moredrawerObj.value = {
    userList: [],
    groupNoticeLog: { noticeContent: "" },
    isGroupMaster: false,
    isDeputyGroupMaster: false,
  };
  searchGroupName.value = "";
  session.value.disturbSetting = Number(session.value.disturbSetting);
  session.value.isTop = Number(session.value.isTop);
  const userInfo = await getUserInfo();
  userInfoMsg.value = userInfo;
  if (session.value.thirdType === 1) {
    showMoreLoading.value = true;
    const reData = { userId: userInfo.id, groupId: session.value.thirdID };
    try {
      let groupInfoCentent = null;
      const res = await useAsyncData("simpleGroupInfo", reData);
      if (res.resultCode == 200) {
        const currentGroupUserList = await ipcRenderer.invoke("getGroupAllUsersByGroupId", session.value.thirdID);
        groupInfoWithUserList.value = Object.assign(groupInfoWithUserList.value || {}, res.content?.groupInfo ?? {});
        if (currentGroupUserList && currentGroupUserList.length) {
          groupInfoWithUserList.value.userList = currentGroupUserList;
        }
        groupInfoCentent = JSON.parse(JSON.stringify(groupInfoWithUserList.value));
        moredrawerObj.value = groupInfoCentent;
        moredrawerObj.value.isDeputyGroupMaster =
          currentGroupUserList.find((user) => user.userId === userInfo.id)?.isDeputyGroupMaster == 1;
        
        // groupDetails.value = false;
        if(moredrawerObj.value.notThisGroup){
          groupDetails.value = true;
        }
        showMoreLoading.value = false;
        groupDetail.value = res.content.groupInfo;
        api.downloadAvatar?.(`group-${session.value.thirdID}`, groupInfoCentent?.groupHeadUrl);
        setOrUpdateGroupUserAll({ groupInfo: groupInfoCentent, thirdID: session.value.thirdID });
        if (moredrawerObj.value.groupUserId === userInfo.id) {
          moredrawerObj.value.isGroupMaster = true;
          isGroupMasterRef.value = true;
        } else {
          moredrawerObj.value.isGroupMaster = false;
          isGroupMasterRef.value = false;
        }
      } else {
        groupDetails.value = true;
      }
    } catch (e) {
      showMoreLoading.value = false;
      console.error(e);
    }
  } else if (session.value.thirdType === 0) {
    showMoreLoading.value = false;
    groupDetails.value = false;
  }
};

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      moredrawerContentInit();
    }
  }
);

const groupNameClassVisible = computed(() => !groupDetails.value);
</script>

<template>
  <template v-if="session && session.thirdID">
    <el-drawer
      v-model="drawerVisible"
      size="300px"
      :show-close="false"
      :with-header="false"
      :before-close="handleClose"
      :destroy-on-close="false"
      :duration="0"
      :class="{ 'no-transition': noDrawerTransition }"
      :modal-class="noDrawerTransition ? 'no-transition' : ''"
      :append-to="appendTo"
    >
      <div class="moredrawer" v-if="!groupDetails">
        <template v-if="!showGroupUserListDialog">
          <div class="moredrawer-input">
            <el-input
              class="moredrawer-top-search"
              v-model="searchGroupName"
              :placeholder="getI18nPath('searchGroupUser')"
              :prefix-icon="Search"
              v-if="session.thirdType === 1"
            />
          </div>
          <div v-custom-scroll class="moredrawer-content">
            <div class="group-info" v-if="session.thirdType === 1">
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
                  <li v-for="i in 14" :key="`skeleton-${i}`" class="skeleton-item">
                    <div class="skeleton-avatar"></div>
                    <div class="skeleton-text"></div>
                  </li>
                </template>
                <li class="add" v-if="session.thirdType == 0" @click="showCard($event, session.thirdID)">
                  <CommonAvatarImage
                    class="header"
                    :url="session.sessionPic"
                    :name="`user-${session.thirdID}`"
                  />
                  <authBadge
                    :nickname="session.sessionName"
                    :userId="session.thirdType === 0 ? session.thirdID : null"
                    :groupId="session.thirdType === 1 ? session.thirdID : null"
                    :type="session.thirdType === 0 ? 'user' : 'group'"
                    class="session-list-info-name"
                  />
                </li>
                <li class="add" @click="addFriendClcik(session.thirdType, 0)">
                  <img src="../assets/images/icon_add.png" alt="" style="border: 1px dashed #b3b3b3" />
                  <span>{{ getI18nPath("add") }}</span>
                </li>
                <li
                  class="add"
                  @click="addFriendClcik(session.thirdType, 1)"
                  v-if="
                    moredrawerObj.isGroupMaster ||
                    (filteredList &&
                      filteredList.some(
                        (item) => item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo.id
                      ))
                  "
                >
                  <img src="../assets/images/sc@2x.png" alt="" style="border: none; width: 37px; height: 37px" />
                  <span>{{ getI18nPath("deletePeople") }}</span>
                </li>
                <div v-if="typeShow && (filteredList?.length || 0) > visibleCount" class="viewMore" @click="increaseVisible">
                  {{ getI18nPath("seeMore") }}
                  <img src="../assets/images/icon_arrow.png" alt="" style="width: 12px; height: 12px; transform: rotate(90deg)" />
                </div>
              </ul>
              <div class="moredrawer-top-box">
                <template v-if="!showMoreLoading">
                  <div v-if="session.thirdType === 1 && moredrawerObj.isGroupMaster" class="community-bind">
                    <p class="top-box-title">{{ getI18nPath("groupCommunity") }}</p>
                    <div class="community-bind-row">
                      <p class="community-bind-name" :class="{ 'no-bind-relation': !hasCommunityBound }">
                        {{ communityDisplayName }}
                        <el-tag round v-if="isCommunityPending">{{ getI18nPath("communityPending") }}</el-tag>
                      </p>
                      <el-link underline="never" class="community-bind-btn" :loading="communityActionLoading" @click="handleCommunityButtonClick">
                        {{ communityButtonText }}
                      </el-link>
                    </div>
                  </div>
                  <div v-if="session.thirdType === 1" class="groupNameContainer">
                    <div class="top-box-title">{{ getI18nPath("groupName") }}</div>
                    <div style="justify-content: flex-end">
                      <div v-if="!inputMarkName" class="seesionName-container">
                        <p class="seesionName">{{ session.sessionName }}</p>
                        <el-icon size="16" v-show="moredrawerObj.isGroupMaster" style="cursor: pointer; color: #7f7f7f" @click="toggleMarkNameInput"><Edit /></el-icon>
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
                <div v-if="showMoreLoading && session.thirdType === 1" class="skeleton-box">
                  <div class="skeleton-title"></div>
                  <div class="skeleton-content"></div>
                </div>
                <template v-if="!showMoreLoading">
                  <div v-if="session.thirdType === 1" @click="announcementClick(1, {})">
                    <div style="overflow: hidden">
                      <p class="top-box-title">{{ getI18nPath("groupAnnouncement") }}</p>
                      <p class="top-box-content" v-if="moredrawerObj.groupNoticeLog && !moredrawerObj.groupNoticeLog.noticeContent">
                        {{ getI18nPath("ownerNotSet") }}
                      </p>
                      <p class="top-box-content" v-else-if="moredrawerObj.groupNoticeLog">
                        {{ moredrawerObj.groupNoticeLog.noticeContent.replace(/\n/g, "\n") }}
                      </p>
                    </div>
                    <img src="../assets/images/icon_arrow.png" alt="" />
                  </div>
                </template>
                <div v-if="showMoreLoading && session.thirdType === 1" class="skeleton-box">
                  <div>
                    <div class="skeleton-title" style="margin-bottom: 8px"></div>
                    <div class="skeleton-content" style="width: 180px"></div>
                  </div>
                  <div class="skeleton-arrow"></div>
                </div>
                <div v-if="groupQrCodeVisible" @click="showGroupQrCode">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("groupQrCode") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <div v-if="groupNameCardVisible" @click="showgroupNameCard">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("groupNameCard") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <!-- 群文件 -->
                <!-- <div v-if="session.thirdType === 1" @click="groupFilesClick">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("groupFiles") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div> -->
                <div v-if="groupManagementVisible" @click="showGroupManagement">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("groupManagement") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <div @click="reportclcik">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("report") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
                <div v-if="session.thirdType != 2" @click="openHistory">
                  <div>
                    <p class="top-box-title">{{ getI18nPath("searchChatHistory") }}</p>
                  </div>
                  <img src="../assets/images/icon_arrow.png" alt="" />
                </div>
              </div>
              <div class="moredrawer-top-box">
                <div>
                  <div>
                    <p class="top-box-title">{{ getI18nPath("pinChat") }}</p>
                  </div>
                  <el-switch :model-value="session.isTop == 1" @change="changeGroupUserSetting(1)" />
                </div>
                <div>
                  <div>
                    <p class="top-box-title">{{ getI18nPath("msgNoRemind") }}</p>
                  </div>
                  <el-switch :model-value="session.disturbSetting == 1" @change="changeGroupUserSetting(2)" />
                </div>
              </div>
            </div>
            <p class="moredrawer-btn" @click="delSession">{{ getI18nPath("deleteSession") }}</p>
            <p class="moredrawer-btn" v-if="session.thirdType === 1 && !moredrawerObj.isGroupMaster" @click="exitChat()">
              {{ getI18nPath("exitGroup") }}
            </p>
            <p class="moredrawer-btn" @click="clearMsg()">{{ getI18nPath("cleanMsgHistory") }}</p>
          </div>
        </template>
        <template v-else>
          <div class="group-user-list-overlay" @click.self="handleOverlayClick">
            <div class="group-user-list-panel">
              <GroupUserList :groupId="session.thirdID" :visible="showGroupUserListDialog" @close="closeGroupUserList" @back="backToMoreDrawer" />
            </div>
          </div>
        </template>
      </div>
      <div class="moredrawer" v-else>
        <div class="groupNameClass">
          <div class="groupTitle">{{ getI18nPath("groupName") }}</div>
          <div class="groupNameMsg">{{ session.sessionName }}</div>
        </div>
        <div class="deleteGroup">
          <p class="moredrawer-btn" @click="deleteGrounp">{{ getI18nPath("deleteGroup") }}</p>
        </div>
      </div>
    </el-drawer>
  </template>

  <createChatList
    v-if="addFriendShow"
    v-model:addFriendShow="addFriendShow"
    :mutualFriend="mutualFriend"
    :thirdType="session.thirdType"
    :nowSession="session"
    :addFrientType="addFrientType"
    :filteredList="moredrawerObj.userList"
    @getList="() => {}"
  />

  <reportItem v-if="reportShow" v-model:reportShow="reportShow" :nowSession="session" />
</template>

<style scoped lang="less">
.moredrawer {
  width: 100%;
  line-height: 1.1;
  height: 100%;
  -webkit-app-region: no-drag;
  .moredrawer-content {
    height: 100%;
    position: relative;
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

        :deep(.auth-container) {
          justify-content: center;
          margin-top: 2px;
          max-width: 90%;
          min-height: 20px;
          display: flex;
          align-items: center;

          .nickname {
            font-size: 12px;
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            line-height: 16px;
          }

          &.user-auth {
            padding: 0.5px 4px;
            box-sizing: border-box;
            min-height: 20px;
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
          font-size: calc(var(--global-font-size) * 0.875);
          color: #191919;
          max-width: 90%;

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
            overflow: hidden;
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
            width: 250px;
            font-weight: 400;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #7f7f7f;
            margin-top: 9px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }

        img {
          width: 20px;
          height: 20px;
        }
      }
      .community-bind {
        display: block;
        .top-box-title {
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
          overflow: hidden;
          text-overflow: ellipsis;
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

.notice {
  border-radius: 4px;
  width: 300px;
  max-height: 300px;
  overflow-y: auto;
  -webkit-app-region: no-drag;
  cursor: pointer;
  :deep::-webkit-scrollbar {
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

    .noticeMsg {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    img {
      width: 18px;
      height: 18px;
      margin-right: 10px;
    }
  }

  .sumNotice {
    margin-left: auto;
  }

  .tipItem {
    background: #fff;
    border-radius: 4px;
    margin-top: 10px;
    cursor: pointer;
    span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}
.groupNameClass {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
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
:global(.el-drawer__body) {
  padding: 0 !important;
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
:global(.el-overlay) {
    position: absolute;
    background-color: transparent;
}
.remark-input {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  padding: 6px 8px;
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
  background: #f3f3f3;
}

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
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  background: transparent;
  z-index: 2050;
  display: flex;
  justify-content: flex-end;
}

.group-user-list-panel {
  width: 300px;
  background: #fff;
  display: flex;
  flex-direction: column;
  border-left: 1px solid #e5e5e5;
  overflow: auto;
}

.group-name-confirm-dialog .el-button {
  margin: 0 10px;
  width: 40%;
}
:global(.chat-window__body){
  padding: 0!important;
}
</style>