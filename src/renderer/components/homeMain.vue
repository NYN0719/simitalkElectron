<<<<<<< HEAD
<script setup>
import { ref, computed, watch, onMounted, nextTick } from "vue";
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
import editor from "@/components/editor.vue";
import chatList from "@/components/chatList.vue";
import { useChatStore } from "@/store/pinia";
import { ElMessageBox, ElMessage } from "element-plus";
import { getFriendListAndGroupList } from "@/common/utils/init";
import ChatWarning from "./chatWarning.vue";
import { updateSessionStatus } from "@/api/session";
import MultiSelectBar from "@/components/MultiSelectBar.vue";
import SaveFileDialog from "@/components/SaveFileDialog.vue";
const { ipcRenderer } = window.electron;
import {
  setOrUpdateGroupUserAll,
  replaceGroupUsers,
} from "@/common/utils/ipcRender/ipcRenderGroupUser";
import eventBus from "../hook/eventBus.js";
import { createMessage } from "@/common/plugins/globalMessage";
import {
  updateSessionobj,
  deleteSessionHistory,
  deleteSessionGroud,
  changeSessionTableDist,
  sendMessage,
} from "@/common/utils/ipcRendererEvents.js";
import useBlack from "@/hook/useBlack";
import { useOnline } from "@/store/store";
import useTranslate from "@/hook/useTranslate";
import { debounce } from "@/common/utils";

const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;
const chatStore = useChatStore();
const { addblack } = useBlack();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const nowGroup = computed(() => {
  return ref(chatStore.nowGroup).value;
});

const forwardSessionShow = ref(false);
const chatHistoryloading = ref(false);

const forwardMsgList = computed(() => {
  return chatStore.forwardMsgList;
});
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

watch(
  () => forwardMsgList.value,
  (newText) => {
    if (newText.length > 0) {
      forwardSessionShow.value = true;
    }
  }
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
          groupDetail.value.groupType = true;
          apiController
            .request("getGroupNotice", reData)
            .then(async (getGroupNotice) => {
              if(getGroupNotice?.content){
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
              const fiendInfo = await window.api.getFriendByUserId(thirdID)
              if (!fiendInfo||!userUserInfo?.content) return;
              if (
                fiendInfo.userNick !== userUserInfo.content.data?.userNick ||
                fiendInfo.userHeadUrl !==
                  userUserInfo.content.data?.userHeadUrl ||
                fiendInfo.userNick == fiendInfo.markName
              ) {
                if (fiendInfo.markName === fiendInfo.userNick) {
                  fiendInfo.markName = "";
                }
                fiendInfo.userNick = userUserInfo.content.data?.userNick;
                fiendInfo.userHeadUrl = userUserInfo.content.data?.userHeadUrl;
                nowSession.sessionPic = userUserInfo.content.data?.userHeadUrl;
                nowSession.sessionName =
                  fiendInfo.markName || fiendInfo.userNick;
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
  if (import.meta.env.VITE_APP_TYPE !== "global") {
    // 操作群成员,再次检查群内白名单
    chatWarningRef.value?.getGroupInfo();
  }
};
const showChatWarning = computed(() => {
  return import.meta.env.VITE_APP_TYPE !== "global";
});
sessionGG(nowSession.value);
const moredrawer = ref(false);
const searchGroupName = ref("");
const moredrawerObj = ref({});
const typeShow = ref(false); //群好友列表展开收缩状态

const userInfoMsg = ref({});
const groupDetails = ref(false); // 如果不在群主内展示只展示群主名称及删除群聊按钮
const newGroupName = ref("");
const showMoreLoading = ref(false);
const showMore = async () => {
  inputMarkName.value = false;
  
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
        groupInfoWithUserList.value = res.content?.groupInfo ?? {};
        if (currentGroupUserList && currentGroupUserList.length) {
          groupInfoWithUserList.value.userList = currentGroupUserList;
        }
        groupInfoCentent = JSON.parse(
          JSON.stringify(groupInfoWithUserList.value)
        );
        //如果在当前群主内
        moredrawerObj.value = groupInfoCentent;
        moredrawerObj.value.isDeputyGroupMaster = currentGroupUserList.find(
              user => user.userId === userInfo.id
            )?.isDeputyGroupMaster == 1;

        groupDetails.value = false;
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

const changeGroupUserSetting = (num) => {
  // if (nowSession.value.thirdType == 0) {
  // 私聊
  if (num == 1) {
    // 置顶聊天
    const changedIsTop = nowSession.value.isTop === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { isTop: changedIsTop }
    );
    updateSessionStatus({ ...nowSession.value }, { isTop: changedIsTop });
  } else {
    // 消息免打扰
    const changed = nowSession.value.disturbSetting === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { disturbSetting: changed }
    );
    updateSessionStatus({ ...nowSession.value }, { disturbSetting: changed });
  }

  nowSession.value.unreadNum = 0;
  changeSessionTableDist(nowSession.value);
  // chatStore.setNowSession(nowSession.value);

  return;
  // }
  // const userInfo = await getUserInfo();
  // const reData = {
  //   userId: userInfo.id,
  //   groupId: nowSession.value.thirdID,
  //   disturbSetting: moredrawerObj.value.disturbSetting ? 1 : 0,
  //   isTopChat: moredrawerObj.value.isTopChat ? 1 : 0,
  //   isShowCard: 1,
  // };
  // await useAsyncData("groupUpdateUserSetting", reData).then(async (res) => {
  //   nowSession.value.isTop = moredrawerObj.value.isTopChat ? 1 : 0;
  //   nowSession.value.disturbSetting = moredrawerObj.value.disturbSetting
  //     ? 1
  //     : 0;
  //   nowSession.value.unreadNum = 0;
  //   changeSessionTableDist(nowSession.value);
  //   // chatStore.setNowSession(nowSession.value);
  //   updateSessionobj(nowSession.value);
  // });
};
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
// 点击群聊天或私聊加号
const addFriendShow = ref(false);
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
// 黑名单
const addblackClick = async () => {
  moredrawer.value = false;
  addblack(); // 加入黑名单
};
const groupQrCodeVisible = computed(()=>{
  return nowSession.value.thirdType === 1 
})
// 显示群二维码
const showGroupQrCode = async () => {
  moredrawer.value = false;

  // 获取群信息
  const groupInfo = groupDetail.value;
  if (!groupInfo || !groupInfo.groupQrcodeUrl) {
    return;
  }

  // 发送打开二维码预览窗口的请求
  ipcRenderer.send("open-qr-code-preview", {
    groupName: nowSession.value.sessionName,
    faceURL: nowSession.value.sessionPic,
    groupQrcodeUrl: groupInfo.groupQrcodeUrl,
    groupUserCount: groupInfo.groupCurrenPersonNum,
    groupUserReport: moredrawerObj.value?.groupUserReport?1:0,
  });
};

const groupManagementVisible = computed(()=>{
  return nowSession.value.thirdType === 1&&
  (moredrawerObj.value.isGroupMaster||moredrawerObj.value.isDeputyGroupMaster) 
})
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
};

// 举报
const reportShow = ref(false);
const reportclcik = async () => {
  moredrawer.value = false;
  reportShow.value = true;
};
// 清空聊天记录
function clearMsg() {
  moredrawer.value = false;
  ElMessageBox.confirm(getI18nPath("cleanMsgHistoryTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionHistory(nowSession.value);
    nowSession.value.sessionContent = "";
    updateSessionobj(nowSession.value);
    ElMessage({
      type: "success",
      message: getI18nPath("cleanSuccess"),
    });
  });
}
// 退出群聊
const exitChat = async () => {
  moredrawer.value = false;
  const userInfo = await getUserInfo();
  const msg = ref(getI18nPath("exitGroup"));
  ElMessageBox.confirm(msg.value, {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(async () => {
    // 群主
    const data = {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
    };
  
    await apiController.request("signOutGroup", data);
    ElMessage({
      type: "success",
      message: getI18nPath("success"),
    });
    getFriendListAndGroupList();
    sessionGG(nowSession.value);
  });
};
// 群公告
const announcementShow = ref(false);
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
  announcementShow.value = true;
}
// 群成员搜索过滤
const filteredList = computed(() => {
  if (nowSession.value.thirdType === 1) {
    const list = moredrawerObj.value.userList?.filter((item) => {
      return (
        item.userMarkName
          ?.toLowerCase()
          .includes(searchGroupName.value.toLowerCase()) ||
        item.userNick
          .toLowerCase()
          .includes(searchGroupName.value.toLowerCase())
      );
    });
    if (searchGroupName.value.trim() === "" && !typeShow.value) {
      return list?.slice(0, 20) || [];
    }
    return list || [];
  }
});
//输入框校验状态
const inputMarkName = ref(false);
//好友列表
const currentLength = ref(null); //输入的群名称长度
// 输入焦点更新群名称
const handleInput = () => {
  currentLength.value = calculateEffectiveLength(newGroupName.value);
  // 检查输入的有效性
  if (newGroupName.value.trim() === "") {
    ElMessage.error(getI18nPath("groupNameNull"));
  } else if (currentLength.value > 36) {
    ElMessage.error(getI18nPath("groupNameLengthLimit"));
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
const updateFriendMarkName = async () => {
  if (newGroupName.value.trim() === "") {
    ElMessage.error(getI18nPath("groupNameNull"));
  } else if (currentLength.value > 36) {
    ElMessage.error(getI18nPath("groupNameLengthLimit"));
  } else {
    // 更新备注名称的逻辑
    inputMarkName.value = false;
    const userInfo = await getUserInfo();
    const updateRepones = await apiController.request("updateGroupName", {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
      groupName: newGroupName.value,
    });

    const groupListObj = await window.api.getGroupListOriginal()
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
    await ipcRenderer.invoke('syncCreateGroupTables', groupListObj)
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
  }
};

//修改群名称
const toggleMarkNameInput = async (event) => {
  if (moredrawerObj.value.isGroupMaster) {
    newGroupName.value = nowSession.value.sessionName;
    inputMarkName.value = true;
  } else {
    ElMessageBox.confirm(getI18nPath("editGroupTips"), {
      confirmButtonText: getI18nPath("confirm"),
      showCancelButton: false,
    }).then(async () => {});
  }
};
// 群列表点击联系人头像
const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  if (userInfo.id === id) {
    return false;
  }
  const friend = await window.api.getFriendByUserId(id);
  chatStore.setUserInfoCard({
    show: true,
    x: event.pageX - 300,
    y: event.pageY,
    userInfo: {
      ...(friend ? friend : objInfo),
      isFriend: !!friend,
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
        isFriend: true,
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
          isFriend: false,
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
        item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo?.id
    )
  ) {
    return 18;
  } else {
    return 19;
  }
});
const delSession = async () => {
  ElMessageBox.confirm(getI18nPath("deleteSessionTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionGroud(nowSession.value);
    moredrawer.value = false;
    nowSession.value.ID = "";
    ElMessage({
      type: "success",
      message: getI18nPath("deleteSuccess"),
    });
    nowSession.value.sessionContent = "";
    chatStore.setNowSession({});
    deleteSessionHistory(nowSession.value);
    chatStore.setLastSelectedThirdID(null);
    setState({}, "selectedfriend");
  });
};
const deleteGrounp = () => {
  ElMessageBox.confirm(getI18nPath("deleteGroupTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionGroud(nowSession.value);
    moredrawer.value = false;
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
    nowSession.value.ID = "";
    ElMessage({
      type: "success",
      message: getI18nPath("deleteSuccess"),
    });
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
    ElMessage({
      type: "error",
      message: getI18nPath("groupNameNull"),
    });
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
      ElMessage.error(getI18nPath("sendFileNumberTips"));
      return;
    }
    // 全量文件大小校验
    const hasOversizeFile = files.some(
      (file) => file.size > 2000 * 1024 * 1024
    );
    if (hasOversizeFile) {
      ElMessage.error(getI18nPath("sendFileSizeTips"));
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
  if (newSession.unreadNum == 0) return;
  newSession.unreadNum = 0;
  // 清除未读数
  //  nowSession.value.unreadNum = 0;
  updateSessionobj(newSession);
  // 清除@人标识
  chatStore.clearsessionCallIds(nowSession.value.thirdID);
};
// 获取群消息后，重新检查群组未读消息的风险检查
const getUserOrGroupInfo = async () => {
  if (import.meta.env.VITE_APP_TYPE === "global") {
    return;
  }
  await chatWarningRef.value?.init();
  // 群组
  if (nowSession.value.thirdType === 1) {
    reCheckGroupMsgRisk();
  }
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

const handleSidebarMouseEnter = () => {
  const sidebar = document.querySelector(".sidebar");
  if (sidebar) {
    sidebar.style.overflow = "auto";
  }
};

onMounted(async () => {
  chatStore.userInfo = await getUserInfo();
  // 监听群邀请横幅事件
  ipcRenderer.on('group-invite-banner', (event, data) => {

    
    // 无论是否为当前会话，均更新到全局 banner 状态，供会话列表展示
    chatStore.setGroupInviteBanner(data);
  });
  
  // 测试监听器：监听所有特殊事件
  ipcRenderer.on('execute-special-event', (event, data) => {

    
    // 测试：只要是objectType为10就显示提示
    if (data.objectType === 10) {
      // 无论是否为当前会话，均更新到全局 banner 状态，供会话列表展示
      chatStore.setGroupInviteBanner({
        groupId: data.groupId,
        sendUserId: data.sendUserId,
        userIdList: [],
        messageId: data.messageId
      });
    }
  });
  
  ipcRenderer.on("refreshGroupDetail", () => {
    sessionGG(nowSession.value)
  });
  
  ipcRenderer.on("user-mute", (event, data) => {
    sessionGG(nowSession.value)
  })
});
const noChatBg = computed(() =>
  import.meta.env.VITE_APP_TYPE === "global"
    ? new URL("../assets/images/simiTalkEmpty.png", import.meta.url).href
    : new URL("../assets/images/logo2.png", import.meta.url).href
);
const getGroupLogFromLocal = async () => {
  const sessionListMap = (await getUserState("sessionListMap")) || {};
  const session = sessionListMap[nowSession.value.thirdID];
  if (session) {
    groupLog.value = session.groupLog;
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
      replaceGroupUsers({
        groupInfo: res.content.groupInfo,
        thirdID: nowSession.value.thirdID,
      });
             // 同步群邀请确认开关：后端布尔，true=开启，false=关闭（严格按 content.groupInfo.groupUserReport 布尔取值）
       const rawReport = res?.content?.groupInfo?.groupUserReport;
       const serverInviteConfirm = rawReport === true;
       inviteConfirmEnabled.value = serverInviteConfirm;
       // 同步到全局状态，便于其他组件直接读取
       try { await setState(serverInviteConfirm, 'currentGroupInviteConfirmEnabled'); } catch(_) {}
       try {
         const sessionListMap = (await getUserState('sessionListMap')) || {};
         const thirdID = nowSession.value.thirdID;
         sessionListMap[thirdID] = { ...(sessionListMap[thirdID] || {}), inviteConfirmEnabled: serverInviteConfirm };
         await setUserState('sessionListMap', sessionListMap);
       } catch (_) {}
      const resUser = res.content.groupInfo.userList.find(
        (item) => item.userId === userInfo.id
      );
      // 保存权限标志（1 表示真）
      isGroupMasterRef.value = resUser?.isGroupMaster == 1;
      isDeputyGroupMasterRef.value = resUser?.isDeputyGroupMaster == 1;
      chatStore.setHasRevokePermission(!!resUser.revokePermissions);

      // 登录后或切换到该群时，主动拉取待确认邀请列表，决定是否展示横幅
      try {
        const pending = await apiController.request('groupRequestList', {
          groupId: nowSession.value.thirdID,
          userId: userInfo.id,
        });
        const pendingList = pending?.content?.data || pending?.content || pending?.data || [];
        // 保持横幅可见性由用户点击控制：不在切换会话时主动隐藏，只有点击横幅时隐藏；收到新的待确认邀请事件时再显示
      } catch (_) {}

    }
  } catch (e) {
    groupInfoWithUserList.value = null;
    if (e.code !== "ERR_CANCELED") {
      console.log("getGroupInfoWithUserList error", e);
    }
  }
};
watch(nowSession, (newVal, oldVal) => {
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
  () => nowSession.value.thirdID,
  (newVal, oldVal) => {
    if (newVal) {
      groupDetail.value = {
        groupType: true,
      }
      groupInfoWithUserList.value = null;
      apiController.abortAll();
      moredrawer.value = false;
      chatStore.setForwardMsgList([]);
      chatStore.setHasRevokePermission(false);
      getGroupLogFromLocal();
      getGroupInfoWithUserList();
      sessionGG(newVal);
    }
  },
  {
    immediate: true,
  }
);

const changeNewSession = (session) => {
  const id = session.id;
  const newSession = chatStore.sessionList.find(item=>item.thirdID === id)
  newSession && sessionListRef.value.selectSession(newSession)
}

// 处理横幅点击事件
const handleBannerClick = (event) => {

  
  // 隐藏当前用户的横幅
  chatStore.hideGroupInviteBanner(nowSession.value.thirdID);

  
  // 打开群管理功能
  showGroupManagement();
};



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
          backgroundSize: 'auto',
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
                  : '0px',
            }"
          >
            <p class="main-box-top-title" @click="showMore">
              {{ nowSession.sessionName }}
            </p>
            <span
              @click="showMore"
              v-if="
                nowSession.thirdType === 1 &&
                nowGroup?.groupCurrenPersonNum > 0 &&
                groupDetail?.groupType
              "
              >({{ nowGroup.groupCurrenPersonNum }})</span
            >
            <img
              src="../assets/images/icon_more.png"
              alt=""
              class="icon_more"
              @click="showMore"
            />
          </div>
          <div class="group-invite-tips" 
               v-if="chatStore.isGroupInviteBannerVisible(nowSession.thirdID)" 
               @click="handleBannerClick"
               @touchstart="handleBannerClick"
               @touchend="handleBannerClick"
               style="app-region: no-drag;"
               :data-debug="`show: ${chatStore.isGroupInviteBannerVisible(nowSession.thirdID)}, thirdID: ${nowSession.thirdID}`">
            <img src="../assets/images/group-invite.png" class="group-invite-icon">
            <span>{{ getI18nPath("newInviteGroup") }}</span>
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
                <img src="../assets/images/icon@2x.png" alt="" />
                <span class="noticeMsg">
                  {{ item.groupNotice.replace(/\\n/g, "\n") }}</span
                >
                <span class="sumNotice"
                  >{{ getI18nPath("all") }} {{ groupLog.length }}
                  {{ getI18nPath("number") }}</span
                >
              </div>
            </div>
            <template #content>
              <div class="notice" style="margin-bottom: 10px">
                <div
                  v-for="(item, index) in groupLog"
                  :key="index"
                  class="tipItem"
                  @click="announcementClick(2, item)"
                >
                  <img src="../assets/images/icon@2x.png" alt="" />
                  <span> {{ item.groupNotice.replace(/\\n/g, "\n") }}</span>
                </div>
              </div>
            </template>
          </el-tooltip>
        </div>
        <div id="main-chat-contain">
          <ChatWarning
            ref="chatWarningRef"
            :thirdID="nowSession.thirdID"
            :thirdType="nowSession.thirdType"
            :groupInfoWithUserList="groupInfoWithUserList"
            v-if="nowSession.thirdID && showChatWarning"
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
    <template v-if="moredrawer && nowSession.thirdID">
      <el-drawer
        v-model="moredrawer"
        size="300px"
        :show-close="false"
        :with-header="false"
        :before-close="handleClose"
        :destroy-on-close="false"
        append-to="#main-chat-contain"
      >
        <div
          class="moredrawer"
          v-if="!groupDetails"
        >
          <div class="moredrawer-input">
            <el-input
              class="moredrawer-top-search"
              v-model="searchGroupName"
              :placeholder="getI18nPath('searchGroupUser')"
              :prefix-icon="Search"
              v-if="nowSession.thirdType === 1"
            />
          </div>
          <div class="moredrawer-top">
            <ul class="moredrawer-userlist">
              <!-- 加上添加按钮显示20个 初始展示20个 查看更多全部展示 -->
              <template v-if="!showMoreLoading">
                <li
                  v-for="(item, index) in filteredList"
                  v-show="typeShow ? true : index < isShow"
                  :key="index"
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
                            : 'none',
                      }"
                      :url="item.userHeadUrl"
                      :name="`user-${item.userId}`"
                    />
                    <div class="notActive" v-if="item.notActive == 1">
                      {{ getI18nPath("notReg") }}
                    </div>
                  </div>
                  <span> {{ item.userMarkName || item.userNick }}</span>
                </li>
              </template>
              <template v-else>
                <!-- 骨架屏显示 -->
                <li v-for="i in 12" :key="`skeleton-${i}`" class="skeleton-item">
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
                  :url="nowSession.sessionPic"
                  :name="`user-${nowSession.thirdID}`"
                  alt=""
                />
                <span>{{ nowSession.sessionName }}</span>
              </li>
              <li class="add" @click="addFriendClcik(nowSession.thirdType, 0)">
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
              <!-- 如果是展开并且是群聊并且长度小于19并且没有在搜索的时候 -->
              <div
                class="viewMore"
                v-if="
                  !typeShow &&
                  nowSession.thirdType === 1 &&
                  moredrawerObj?.userList.length > 19 &&
                  !searchGroupName
                "
                @click="typeShow = true"
              >
                {{ getI18nPath("seeMore") }}>
              </div>
            </ul>
            <div class="moredrawer-top-box">
              <!-- 群组名称部分 -->
              <template v-if="!showMoreLoading">
                <div v-if="nowSession.thirdType === 1">
                  <div class="top-box-title" style="width: 30%; font-weight: 600;">
                  {{ getI18nPath("groupName") }}
                  </div>
                  <div style="justify-content: flex-end">
                    <p
                      @click="toggleMarkNameInput"
                      v-if="!inputMarkName"
                      class="seesionName"
                    >
                      {{ nowSession.sessionName }}
                    </p>
                    <el-input
                      v-else
                      v-model="newGroupName"
                      :placeholder="getI18nPath('inputRemark')"
                      class="remark-input"
                      style="width: 100%"
                      @blur="updateFriendMarkName"
                      @input="handleInput"
                    />
                  </div>
                </div>
              </template>
              <!-- 骨架屏显示 -->
              <div v-if="showMoreLoading && nowSession.thirdType === 1" class="skeleton-box">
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
                      v-if="!moredrawerObj.groupNoticeLog.noticeContent"
                    >
                      {{ getI18nPath("ownerNotSet") }}
                    </p>
                    <p class="top-box-content" v-else>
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
              <div v-if="showMoreLoading && nowSession.thirdType === 1" class="skeleton-box">
                <div>
                  <div class="skeleton-title" style="margin-bottom: 8px;"></div>
                  <div class="skeleton-content" style="width: 180px;"></div>
                </div>
                <div class="skeleton-arrow"></div>
              </div>
              <!-- <div v-if="nowSession.thirdType === 1" @click="groupFileClick">
              <div>
                <p class="top-box-title">群文件</p>
              </div>
              <img src="../assets/images/icon_arrow.png" alt="" />
            </div> -->
              <div v-if="groupQrCodeVisible" @click="showGroupQrCode">
                <div>
                  <p class="top-box-title">{{ getI18nPath("groupQrCode") }}</p>
                </div>
                <img src="../assets/images/icon_arrow.png" alt="" />
              </div>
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
              <!-- <div @click="addblackClick" v-if="nowSession.thirdType !== 1">
              <div>
                <p class="top-box-title">黑名单</p>
              </div>
              <img src="../assets/images/icon_arrow.png" alt="" />
            </div> -->
            </div>
            <div class="moredrawer-top-box">
              <div>
                <div>
                  <p class="top-box-title">{{ getI18nPath("pinChat") }}</p>
                </div>
                <el-switch
                  :model-value="nowSession.isTop == 1"
                  style="--el-switch-on-color: #13ce66"
                  @change="changeGroupUserSetting(1)"
                />
              </div>
              <div>
                <div>
                  <p class="top-box-title">{{ getI18nPath("msgNoRemind") }}</p>
                </div>
                <el-switch
                  :model-value="nowSession.disturbSetting == 1"
                  style="--el-switch-on-color: #13ce66"
                  @change="changeGroupUserSetting(2)"
                />
              </div>
              <!-- <div
              v-if="moredrawerObj.isGroupMaster && nowSession.thirdType === 1"
            >
              <div>
                <p class="top-box-title">成员入群审核</p>
              </div>
              <el-switch
                v-model="moredrawerObj.groupUserReport"
                style="--el-switch-on-color: #13ce66"
                @change="changeGroupSetting"
              />
            </div> -->
            </div>
          </div>
          <p class="moredrawer-btn" @click="delSession">
            {{ getI18nPath("deleteSession") }}
          </p>
          <!-- <p class="moredrawer-btn" @click="deleFriend">删除好友</p> -->
          <p
            class="moredrawer-btn"
            v-if="nowSession.thirdType === 1&& !moredrawerObj.isGroupMaster"
            @click="exitChat()"
          >
            {{
              getI18nPath("exitGroup")
            }}
          </p>
          <p class="moredrawer-btn" @click="clearMsg()">
            {{ getI18nPath("cleanMsgHistory") }}
          </p>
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
    <!-- 群公告 -->
    <announcement
      v-if="announcementShow"
      v-model:announcementShow="announcementShow"
      :nowSession="nowSession"
      :userInfoMsg="userInfoMsg"
      :isGroupMaster="moredrawerObj.isGroupMaster"
      :noticeMsg="noticeMsg"
      :isDeputyGroupMaster="(filteredList || []).some(
      (item) =>
        item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo?.id
    )"
      @getannuncementList="sessionGG(nowSession)"
    ></announcement>
    <!-- 群文件 -->
    <groupFileList
      v-if="groupFileShow"
      v-model:groupFileShow="groupFileShow"
      :nowSession="nowSession"
    ></groupFileList>
    <!-- 转发 -->
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
    ></forwardSession>
    <hebingMsg v-if="chatStore.hebingMsgData.show" />
    <save-file-dialog
      v-if="saveDialogVisible"
      v-model:visible="saveDialogVisible"
      :files="selectedMessages"
    />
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
      z-index: 1000;
      content: "";
      position: absolute;
      top: 0;
      left: -8px;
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
      app-region: drag;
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
        :deep {
          .el-overlay {
            position: absolute;
            background-color: transparent;
          }
        }
      }
      .main-box-top {
        app-region: drag;
        width: 100%;
        /* height: 66px; */
        background-color: #f3f3f3;
        border-bottom: 1px solid #e0e0e0;
        display: flex;
        /* align-items: center; */
        justify-content: flex-start;
        padding-left: 27px;
        position: relative;
        flex-direction: column;
        padding: 25px 0 5px 25px;

        .main-box-top-title {
          line-height: 22px;
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.125);
          color: #1a1a1a;
          max-width: 300px;
          text-overflow: ellipsis;
          /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap;
          /*让文字不换行*/
          overflow: hidden;
          /*超出要隐藏*/
        }

        .main-box-top-count {
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.0625);

          color: #1a1a1a;
        }

        .icon_more {
          width: 24px;
          height: 24px;
          margin-left: auto;
          margin-right: 30px;
          cursor: pointer;
          app-region: no-drag;
        }
        .group-invite-tips {
          display: flex;
          align-items: center;
          background-color: #fff;
          font-family: PingFang SC;
          font-weight: 400;
          font-size: 13px;
          color: #000000;
          width: 300px;
          max-width: 300px;
          border-radius: 8px;
          padding: 5px 0px;
          margin-bottom: 5px;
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
        overflow-y: scroll;
        background-color: #f3f3f3;
      }
    }
  }

  .moredrawer {
    width: 100%;
    line-height: 1.1; //部分文字显示不全，yg等字母会被遮住底部一点，增加行高；或者更换字体也可
    app-region: no-drag;

    /* overflow-x: hidden; */
    .moredrawer-input {
      padding: 20px 18px 0;
      box-sizing: border-box;
      background: #fff;
      position: sticky;
      top: 0;
      z-index: 9999;
    }
    .moredrawer-top {
      padding: 0px 18px 20px;
      box-sizing: border-box;
      .moredrawer-userlist {
        width: 100%;
        padding: 20px 0;
        /* box-sizing: border-box; */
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
          margin-bottom: 17px;
          position: relative;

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
        }

        li:nth-child(4n) {
          margin-right: 0;
        }

        li.add {
          img {
            border-radius: 10px;
          }
        }
      }

      .moredrawer-top-box {
        width: 100%;
        padding: 12px 0;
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
          
            .seesionName {
              // margin-left: 10px;
              white-space: nowrap;
              /* 确保文本在一行内显示 */
              overflow: hidden;
              /* 超出部分隐藏 */
              text-overflow: ellipsis;
              font-size: calc(var(--global-font-size) * 0.875);
              color: #7f7f7f;
              text-align: right;
              flex: 1;
              width: 100%;
              margin-left: auto;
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
  }
}

.disFix {
  display: flex;
  align-items: center;
  p,
  span {
    app-region: no-drag;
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
  overflow-y: scroll;
  app-region: no-drag;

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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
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
.remark-input {
  // flex-shrink: 0;
}
.userHead {
  position: relative;
  .header{
    object-fit: cover;
  }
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

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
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
</style>
=======
<script setup>
import { ref, computed, watch, onMounted, nextTick } from "vue";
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
import editor from "@/components/editor.vue";
import chatList from "@/components/chatList.vue";
import { useChatStore } from "@/store/pinia";
import { ElMessageBox, ElMessage } from "element-plus";
import { getFriendListAndGroupList } from "@/common/utils/init";
import ChatWarning from "./chatWarning.vue";
import { updateSessionStatus } from "@/api/session";
import MultiSelectBar from "@/components/MultiSelectBar.vue";
import SaveFileDialog from "@/components/SaveFileDialog.vue";
const { ipcRenderer } = window.electron;
import {
  setOrUpdateGroupUserAll,
  replaceGroupUsers,
} from "@/common/utils/ipcRender/ipcRenderGroupUser";
import eventBus from "../hook/eventBus.js";
import { createMessage } from "@/common/plugins/globalMessage";
import {
  updateSessionobj,
  deleteSessionHistory,
  deleteSessionGroud,
  changeSessionTableDist,
  sendMessage,
} from "@/common/utils/ipcRendererEvents.js";
import useBlack from "@/hook/useBlack";
import { useOnline } from "@/store/store";
import useTranslate from "@/hook/useTranslate";
import { debounce } from "@/common/utils";

const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;
const chatStore = useChatStore();
const { addblack } = useBlack();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const nowGroup = computed(() => {
  return ref(chatStore.nowGroup).value;
});

const forwardSessionShow = ref(false);
const chatHistoryloading = ref(false);
const forwardMsgList = computed(() => {
  return chatStore.forwardMsgList;
});
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

watch(
  () => forwardMsgList.value,
  (newText) => {
    if (newText.length > 0) {
      forwardSessionShow.value = true;
    }
  }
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
          groupDetail.value.groupType = true;
          apiController
            .request("getGroupNotice", reData)
            .then(async (getGroupNotice) => {
              groupLog.value = getGroupNotice.content?.data;
              const sessionListMap = (await getUserState("sessionListMap")) || {};
              if(sessionListMap[nowSession.thirdID]){
                sessionListMap[nowSession.thirdID].groupLog =
                  getGroupNotice.content?.data;
                  setUserState("sessionListMap",sessionListMap);
                }
            })
            .catch((error) => {
              if (error.code !== "ERR_CANCELED") {
                console.error("sessionGG getGroupNotice error", error);
              }
            });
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
              const fiendInfo = await window.api.getFriendByUserId(thirdID)
              if (!fiendInfo||!userUserInfo?.content) return;
              if (
                fiendInfo.userNick !== userUserInfo.content.data?.userNick ||
                fiendInfo.userHeadUrl !==
                  userUserInfo.content.data?.userHeadUrl ||
                fiendInfo.userNick == fiendInfo.markName
              ) {
                if (fiendInfo.markName === fiendInfo.userNick) {
                  fiendInfo.markName = "";
                }
                fiendInfo.userNick = userUserInfo.content.data?.userNick;
                fiendInfo.userHeadUrl = userUserInfo.content.data?.userHeadUrl;
                nowSession.sessionPic = userUserInfo.content.data?.userHeadUrl;
                nowSession.sessionName =
                  fiendInfo.markName || fiendInfo.userNick;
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
  if (import.meta.env.VITE_APP_TYPE !== "global") {
    // 操作群成员,再次检查群内白名单
    chatWarningRef.value?.getGroupInfo();
  }
};
const showChatWarning = computed(() => {
  return import.meta.env.VITE_APP_TYPE !== "global";
});
sessionGG(nowSession.value);
const moredrawer = ref(false);
const searchGroupName = ref("");
const moredrawerObj = ref({});
const typeShow = ref(false); //群好友列表展开收缩状态

const userInfoMsg = ref({});
const groupDetails = ref(false); // 如果不在群主内展示只展示群主名称及删除群聊按钮
const newGroupName = ref("");
const showMoreLoading = ref(false);
const showMore = async () => {
  inputMarkName.value = false;
  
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
  };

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
        groupInfoWithUserList.value = res.content?.groupInfo ?? {};
        if(currentGroupUserList&&currentGroupUserList.length){
          groupInfoWithUserList.value.userList = currentGroupUserList;
        }
        groupInfoCentent = JSON.parse(
          JSON.stringify(groupInfoWithUserList.value)
        );
        //如果在当前群主内
        moredrawerObj.value = groupInfoCentent;
        groupDetails.value = false;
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

const changeGroupUserSetting = (num) => {
  // if (nowSession.value.thirdType == 0) {
  // 私聊
  if (num == 1) {
    // 置顶聊天
    const changedIsTop = nowSession.value.isTop === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { isTop: changedIsTop }
    );
    updateSessionStatus({ ...nowSession.value }, { isTop: changedIsTop });
  } else {
    // 消息免打扰
    const changed = nowSession.value.disturbSetting === 1 ? 0 : 1;
    ipcRenderer.send(
      "changeSessionStatus",
      { ...nowSession.value },
      { disturbSetting: changed }
    );
    updateSessionStatus({ ...nowSession.value }, { disturbSetting: changed });
  }

  nowSession.value.unreadNum = 0;
  changeSessionTableDist(nowSession.value);
  // chatStore.setNowSession(nowSession.value);

  return;
  // }
  // const userInfo = await getUserInfo();
  // const reData = {
  //   userId: userInfo.id,
  //   groupId: nowSession.value.thirdID,
  //   disturbSetting: moredrawerObj.value.disturbSetting ? 1 : 0,
  //   isTopChat: moredrawerObj.value.isTopChat ? 1 : 0,
  //   isShowCard: 1,
  // };
  // await useAsyncData("groupUpdateUserSetting", reData).then(async (res) => {
  //   nowSession.value.isTop = moredrawerObj.value.isTopChat ? 1 : 0;
  //   nowSession.value.disturbSetting = moredrawerObj.value.disturbSetting
  //     ? 1
  //     : 0;
  //   nowSession.value.unreadNum = 0;
  //   changeSessionTableDist(nowSession.value);
  //   // chatStore.setNowSession(nowSession.value);
  //   updateSessionobj(nowSession.value);
  // });
};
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
// 点击群聊天或私聊加号
const addFriendShow = ref(false);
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
// 黑名单
const addblackClick = async () => {
  moredrawer.value = false;
  addblack(); // 加入黑名单
};
// 举报
const reportShow = ref(false);
const reportclcik = async () => {
  moredrawer.value = false;
  reportShow.value = true;
};
// 清空聊天记录
function clearMsg() {
  moredrawer.value = false;
  ElMessageBox.confirm(getI18nPath("cleanMsgHistoryTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionHistory(nowSession.value);
    nowSession.value.sessionContent = "";
    updateSessionobj(nowSession.value);
    ElMessage({
      type: "success",
      message: getI18nPath("cleanSuccess"),
    });
  });
}
// 退出群聊
const exitChat = async () => {
  moredrawer.value = false;
  const userInfo = await getUserInfo();
  const msg = ref(getI18nPath("exitGroup"));
  if (moredrawerObj.value.isGroupMaster) {
    msg.value = getI18nPath("dismissGroup");
  }
  ElMessageBox.confirm(msg.value, {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(async () => {
    // 群主
    const data = {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
    };
    if (moredrawerObj.value.isGroupMaster) {
      const editRespones = await apiController.request("dissGroup", data);
    } else {
      const editRespones = await apiController.request("signOutGroup", data);
    }
    ElMessage({
      type: "success",
      message: getI18nPath("success"),
    });
    getFriendListAndGroupList();
    sessionGG(nowSession.value);
  });
};
// 群公告
const announcementShow = ref(false);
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
  announcementShow.value = true;
}
// 群成员搜索过滤
const filteredList = computed(() => {
  if (nowSession.value.thirdType === 1) {
    const list = moredrawerObj.value.userList?.filter((item) => {
      return (
        item.userMarkName
          ?.toLowerCase()
          .includes(searchGroupName.value.toLowerCase()) ||
        item.userNick
          .toLowerCase()
          .includes(searchGroupName.value.toLowerCase())
      );
    });
    if (searchGroupName.value.trim() === "" && !typeShow.value) {
      return list?.slice(0, 20) || [];
    }
    return list || [];
  }
});
//输入框校验状态
const inputMarkName = ref(false);
//好友列表
const currentLength = ref(null); //输入的群名称长度
// 输入焦点更新群名称
const handleInput = () => {
  currentLength.value = calculateEffectiveLength(newGroupName.value);
  // 检查输入的有效性
  if (newGroupName.value.trim() === "") {
    ElMessage.error(getI18nPath("groupNameNull"));
  } else if (currentLength.value > 36) {
    ElMessage.error(getI18nPath("groupNameLengthLimit"));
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
const updateFriendMarkName = async () => {
  if (newGroupName.value.trim() === "") {
    ElMessage.error(getI18nPath("groupNameNull"));
  } else if (currentLength.value > 36) {
    ElMessage.error(getI18nPath("groupNameLengthLimit"));
  } else {
    // 更新备注名称的逻辑
    inputMarkName.value = false;
    const userInfo = await getUserInfo();
    const updateRepones = await apiController.request("updateGroupName", {
      userId: userInfo.id,
      groupId: nowSession.value.thirdID,
      groupName: newGroupName.value,
    });

    const groupListObj = await window.api.getGroupListOriginal()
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
    await ipcRenderer.invoke('syncCreateGroupTables', groupListObj)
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
  }
};

//修改群名称
const toggleMarkNameInput = async (event) => {
  if (moredrawerObj.value.isGroupMaster) {
    newGroupName.value = nowSession.value.sessionName;
    inputMarkName.value = true;
  } else {
    ElMessageBox.confirm(getI18nPath("editGroupTips"), {
      confirmButtonText: getI18nPath("confirm"),
      showCancelButton: false,
    }).then(async () => {});
  }
};
// 群列表点击联系人头像
const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  if (userInfo.id === id) {
    return false;
  }
  const friend = await window.api.getFriendByUserId(id)
  chatStore.setUserInfoCard({
    show: true,
    x: event.pageX - 300,
    y: event.pageY,
    userInfo: {
      ...(friend ? friend : objInfo),
      isFriend: !!friend,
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
        isFriend: true,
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
          isFriend: false,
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
        item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo?.id
    )
  ) {
    return 18;
  } else {
    return 19;
  }
});
const delSession = async () => {
  ElMessageBox.confirm(getI18nPath("deleteSessionTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionGroud(nowSession.value);
    moredrawer.value = false;
    nowSession.value.ID = "";
    ElMessage({
      type: "success",
      message: getI18nPath("deleteSuccess"),
    });
    nowSession.value.sessionContent = "";
    chatStore.setNowSession({});
    deleteSessionHistory(nowSession.value);
    chatStore.setLastSelectedThirdID(null);
    setState({}, "selectedfriend");
  });
};
const deleteGrounp = () => {
  ElMessageBox.confirm(getI18nPath("deleteGroupTips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    deleteSessionGroud(nowSession.value);
    moredrawer.value = false;
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
    nowSession.value.ID = "";
    ElMessage({
      type: "success",
      message: getI18nPath("deleteSuccess"),
    });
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
    ElMessage({
      type: "error",
      message: getI18nPath("groupNameNull"),
    });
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
      ElMessage.error(getI18nPath("sendFileNumberTips"));
      return;
    }
    // 全量文件大小校验
    const hasOversizeFile = files.some(
      (file) => file.size > 2000 * 1024 * 1024
    );
    if (hasOversizeFile) {
      ElMessage.error(getI18nPath("sendFileSizeTips"));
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
  if (newSession.unreadNum == 0) return;
  newSession.unreadNum = 0;
  // 清除未读数
  //  nowSession.value.unreadNum = 0;
  updateSessionobj(newSession);
  // 清除@人标识
  chatStore.clearsessionCallIds(nowSession.value.thirdID);
};
// 获取群消息后，重新检查群组未读消息的风险检查
const getUserOrGroupInfo = async () => {
  if (import.meta.env.VITE_APP_TYPE === "global") {
    return;
  }
  await chatWarningRef.value?.init();
  // 群组
  if (nowSession.value.thirdType === 1) {
    reCheckGroupMsgRisk();
  }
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

const handleSidebarMouseEnter = () => {
  const sidebar = document.querySelector(".sidebar");
  if (sidebar) {
    sidebar.style.overflow = "auto";
  }
};

onMounted(async () => {
  chatStore.userInfo = await getUserInfo();
});
const noChatBg = computed(() =>
  import.meta.env.VITE_APP_TYPE === "global"
    ? new URL("../assets/images/simiTalkEmpty.png", import.meta.url).href
    : new URL("../assets/images/logo2.png", import.meta.url).href
);
const getGroupLogFromLocal = async () => {
  const sessionListMap = (await getUserState("sessionListMap")) || {};
  const session = sessionListMap[nowSession.value.thirdID];
  if (session) {
    groupLog.value = session.groupLog;
  }
};
const groupInfoWithUserList = ref({});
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
      replaceGroupUsers({
        groupInfo: res.content.groupInfo,
        thirdID: nowSession.value.thirdID,
      });
      const resUser = res.content.groupInfo.userList.find(
        (item) => item.userId === userInfo.id
      );
      chatStore.setHasRevokePermission(!!resUser.revokePermissions);
    }
  } catch (e) {
    groupInfoWithUserList.value = null;
    if (e.code !== "ERR_CANCELED") {
      console.log("getGroupInfoWithUserList error", e);
    }
  }
};
watch(nowSession, (newVal, oldVal) => {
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
  () => nowSession.value.thirdID,
  (newVal, oldVal) => {
    if (newVal) {
      groupInfoWithUserList.value = null;
      apiController.abortAll();
      moredrawer.value = false;
      chatStore.setForwardMsgList([]);
      chatStore.setHasRevokePermission(false);
      getGroupLogFromLocal();
      getGroupInfoWithUserList();
      sessionGG(newVal);
    }
  },
  {
    immediate: true,
  }
);

const changeNewSession = (session) => {
  const id = session.id;
  const newSession = chatStore.sessionList.find(item=>item.thirdID === id)
  newSession && sessionListRef.value.selectSession(newSession)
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
      </div>
      <sessionList
        @getUserOrGroupInfo="getUserOrGroupInfo"
        @getList="sessionGG(nowSession)"
        ref="sessionListRef"
        :groupDetail="groupDetail"
      />
    </div>
    <div
      class="drag-bar"
      :style="{ width: `${dragBarwidth}px` }"
    ><div @mousedown="startDrag" @touchstart="startDrag" /></div>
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
          backgroundSize: 'auto',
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
                  : '0px',
            }"
          >
            <p class="main-box-top-title" @click="showMore">
              {{ nowSession.sessionName }}
            </p>
            <span
              @click="showMore"
              v-if="
                nowSession.thirdType === 1 &&
                nowGroup?.groupCurrenPersonNum > 0 &&
                groupDetail?.groupType
              "
              >({{ nowGroup.groupCurrenPersonNum }})</span
            >
            <img
              src="../assets/images/icon_more.png"
              alt=""
              class="icon_more"
              @click="showMore"
            />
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
                <img src="../assets/images/icon@2x.png" alt="" />
                <span class="noticeMsg">
                  {{ item.groupNotice.replace(/\\n/g, "\n") }}</span
                >
                <span class="sumNotice"
                  >{{ getI18nPath("all") }} {{ groupLog.length }}
                  {{ getI18nPath("number") }}</span
                >
              </div>
            </div>
            <template #content>
              <div class="notice" style="margin-bottom: 10px">
                <div
                  v-for="(item, index) in groupLog"
                  :key="index"
                  class="tipItem"
                  @click="announcementClick(2, item)"
                >
                  <img src="../assets/images/icon@2x.png" alt="" />
                  <span> {{ item.groupNotice.replace(/\\n/g, "\n") }}</span>
                </div>
              </div>
            </template>
          </el-tooltip>
        </div>
        <div id="main-chat-contain">
          <ChatWarning
            ref="chatWarningRef"
            :thirdID="nowSession.thirdID"
            :thirdType="nowSession.thirdType"
            :groupInfoWithUserList="groupInfoWithUserList"
            v-if="nowSession.thirdID && showChatWarning"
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
    <template v-if="moredrawer && nowSession.thirdID">
      <el-drawer
        v-model="moredrawer"
        size="300px"
        :show-close="false"
        :with-header="false"
        :before-close="handleClose"
        :destroy-on-close="false"
        append-to="#main-chat-contain"
      >
        <div
          class="moredrawer"
          v-if="!groupDetails"
        >
          <div class="moredrawer-input">
            <el-input
              class="moredrawer-top-search"
              v-model="searchGroupName"
              :placeholder="getI18nPath('searchGroupUser')"
              :prefix-icon="Search"
              v-if="nowSession.thirdType === 1"
            />
          </div>
          <div class="moredrawer-top">
            <ul class="moredrawer-userlist">
              <!-- 加上添加按钮显示20个 初始展示20个 查看更多全部展示 -->
              <template v-if="!showMoreLoading">
                <li
                  v-for="(item, index) in filteredList"
                  v-show="typeShow ? true : index < isShow"
                  :key="index"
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
                            : 'none',
                      }"
                      :url="item.userHeadUrl"
                      :name="`user-${item.userId}`"
                    />
                    <div class="notActive" v-if="item.notActive == 1">
                      {{ getI18nPath("notReg") }}
                    </div>
                  </div>
                  <span> {{ item.userMarkName || item.userNick }}</span>
                </li>
              </template>
              <template v-else>
                <!-- 骨架屏显示 -->
                <li v-for="i in 12" :key="`skeleton-${i}`" class="skeleton-item">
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
                  :url="nowSession.sessionPic"
                  :name="`user-${nowSession.thirdID}`"
                  alt=""
                />
                <span>{{ nowSession.sessionName }}</span>
              </li>
              <li class="add" @click="addFriendClcik(nowSession.thirdType, 0)">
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
              <!-- 如果是展开并且是群聊并且长度小于19并且没有在搜索的时候 -->
              <div
                class="viewMore"
                v-if="
                  !typeShow &&
                  nowSession.thirdType === 1 &&
                  moredrawerObj?.userList.length > 19 &&
                  !searchGroupName
                "
                @click="typeShow = true"
              >
                {{ getI18nPath("seeMore") }}>
              </div>
            </ul>
            <div class="moredrawer-top-box">
              <!-- 群组名称部分 -->
              <template v-if="!showMoreLoading">
                <div v-if="nowSession.thirdType === 1">
                  <div class="top-box-title" style="width: 30%; font-weight: 600;">
                  {{ getI18nPath("groupName") }}
                  </div>
                  <div style="justify-content: flex-end">
                    <p
                      @click="toggleMarkNameInput"
                      v-if="!inputMarkName"
                      class="seesionName"
                    >
                      {{ nowSession.sessionName }}
                    </p>
                    <el-input
                      v-else
                      v-model="newGroupName"
                      :placeholder="getI18nPath('inputRemark')"
                      class="remark-input"
                      style="width: 100%"
                      @blur="updateFriendMarkName"
                      @input="handleInput"
                    />
                  </div>
                </div>
              </template>
              <!-- 骨架屏显示 -->
              <div v-if="showMoreLoading && nowSession.thirdType === 1" class="skeleton-box">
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
                      v-if="!moredrawerObj.groupNoticeLog.noticeContent"
                    >
                      {{ getI18nPath("ownerNotSet") }}
                    </p>
                    <p class="top-box-content" v-else>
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
              <div v-if="showMoreLoading && nowSession.thirdType === 1" class="skeleton-box">
                <div>
                  <div class="skeleton-title" style="margin-bottom: 8px;"></div>
                  <div class="skeleton-content" style="width: 180px;"></div>
                </div>
                <div class="skeleton-arrow"></div>
              </div>
              <!-- <div v-if="nowSession.thirdType === 1" @click="groupFileClick">
              <div>
                <p class="top-box-title">群文件</p>
              </div>
              <img src="../assets/images/icon_arrow.png" alt="" />
            </div> -->
              <div @click="reportclcik">
                <div>
                  <p class="top-box-title">{{ getI18nPath("report") }}</p>
                </div>
                <img src="../assets/images/icon_arrow.png" alt="" />
              </div>
              <!-- <div @click="addblackClick" v-if="nowSession.thirdType !== 1">
              <div>
                <p class="top-box-title">黑名单</p>
              </div>
              <img src="../assets/images/icon_arrow.png" alt="" />
            </div> -->
            </div>
            <div class="moredrawer-top-box">
              <div>
                <div>
                  <p class="top-box-title">{{ getI18nPath("pinChat") }}</p>
                </div>
                <el-switch
                  :model-value="nowSession.isTop == 1"
                  style="--el-switch-on-color: #13ce66"
                  @change="changeGroupUserSetting(1)"
                />
              </div>
              <div>
                <div>
                  <p class="top-box-title">{{ getI18nPath("msgNoRemind") }}</p>
                </div>
                <el-switch
                  :model-value="nowSession.disturbSetting == 1"
                  style="--el-switch-on-color: #13ce66"
                  @change="changeGroupUserSetting(2)"
                />
              </div>
              <!-- <div
              v-if="moredrawerObj.isGroupMaster && nowSession.thirdType === 1"
            >
              <div>
                <p class="top-box-title">成员入群审核</p>
              </div>
              <el-switch
                v-model="moredrawerObj.groupUserReport"
                style="--el-switch-on-color: #13ce66"
                @change="changeGroupSetting"
              />
            </div> -->
            </div>
          </div>
          <p class="moredrawer-btn" @click="delSession">
            {{ getI18nPath("deleteSession") }}
          </p>
          <!-- <p class="moredrawer-btn" @click="deleFriend">删除好友</p> -->
          <p
            class="moredrawer-btn"
            v-if="nowSession.thirdType === 1"
            @click="exitChat()"
          >
            {{
              moredrawerObj.isGroupMaster
                ? getI18nPath("dismissGroup")
                : getI18nPath("exitGroup")
            }}
          </p>
          <p class="moredrawer-btn" @click="clearMsg()">
            {{ getI18nPath("cleanMsgHistory") }}
          </p>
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
    <!-- 群公告 -->
    <announcement
      v-if="announcementShow"
      v-model:announcementShow="announcementShow"
      :nowSession="nowSession"
      :userInfoMsg="userInfoMsg"
      :isGroupMaster="moredrawerObj.isGroupMaster"
      :noticeMsg="noticeMsg"
      :isDeputyGroupMaster="(filteredList || []).some(
      (item) =>
        item.isDeputyGroupMaster == 1 && item.userId == chatStore.userInfo?.id
    )"
      @getannuncementList="sessionGG(nowSession)"
    ></announcement>
    <!-- 群文件 -->
    <groupFileList
      v-if="groupFileShow"
      v-model:groupFileShow="groupFileShow"
      :nowSession="nowSession"
    ></groupFileList>
    <!-- 转发 -->
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
    ></forwardSession>
    <hebingMsg v-if="chatStore.hebingMsgData.show" />
    <save-file-dialog
      v-if="saveDialogVisible"
      v-model:visible="saveDialogVisible"
      :files="selectedMessages"
    />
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
    div{
      cursor: ew-resize;
      z-index: 1000;
      content: "";
      position: absolute;
      top: 0;
      left: -8px;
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
      app-region: drag;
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
        :deep {
          .el-overlay {
            position: absolute;
            background-color: transparent;
          }
        }
      }
      .main-box-top {
        app-region: drag;
        width: 100%;
        /* height: 66px; */
        background-color: #f3f3f3;
        border-bottom: 1px solid #e0e0e0;
        display: flex;
        /* align-items: center; */
        justify-content: flex-start;
        padding-left: 27px;
        position: relative;
        flex-direction: column;
        padding: 25px 0 5px 25px;

        .main-box-top-title {
          line-height: 22px;
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.125);
          color: #1a1a1a;
          max-width: 300px;
          text-overflow: ellipsis;
          /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap;
          /*让文字不换行*/
          overflow: hidden;
          /*超出要隐藏*/
        }

        .main-box-top-count {
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 1.0625);

          color: #1a1a1a;
        }

        .icon_more {
          width: 24px;
          height: 24px;
          margin-left: auto;
          margin-right: 30px;
          cursor: pointer;
          app-region: no-drag;
        }
      }

      .main-box-content {
        width: 100%;
        flex: 1;
        overflow-y: scroll;
        background-color: #f3f3f3;
      }
    }
  }

  .moredrawer {
    width: 100%;
    line-height: 1.1; //部分文字显示不全，yg等字母会被遮住底部一点，增加行高；或者更换字体也可
    app-region: no-drag;

    /* overflow-x: hidden; */
    .moredrawer-input {
      padding: 20px 18px 0;
      box-sizing: border-box;
      background: #fff;
      position: sticky;
      top: 0;
      z-index: 9999;
    }
    .moredrawer-top {
      padding: 0px 18px 20px;
      box-sizing: border-box;
      .moredrawer-userlist {
        width: 100%;
        padding: 20px 0;
        /* box-sizing: border-box; */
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
          margin-bottom: 17px;
          position: relative;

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
        }

        li:nth-child(4n) {
          margin-right: 0;
        }

        li.add {
          img {
            border-radius: 10px;
          }
        }
      }

      .moredrawer-top-box {
        width: 100%;
        padding: 12px 0;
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
          
            .seesionName {
              // margin-left: 10px;
              white-space: nowrap;
              /* 确保文本在一行内显示 */
              overflow: hidden;
              /* 超出部分隐藏 */
              text-overflow: ellipsis;
              font-size: calc(var(--global-font-size) * 0.875);
              color: #7f7f7f;
              text-align: right;
              flex: 1;
              width: 100%;
              margin-left: auto;
              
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
  }
}

.disFix {
  display: flex;
  align-items: center;
  p,
  span {
    app-region: no-drag;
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
  overflow-y: scroll;
  app-region: no-drag;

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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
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
      /* 确保文本在一行内显示 */
      overflow: hidden;
      /* 超出部分隐藏 */
      text-overflow: ellipsis;
      /* 使用省略号表示文本溢出 */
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
.remark-input {
  // flex-shrink: 0;
}
.userHead {
  position: relative;
  .header{
    object-fit: cover;
  }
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

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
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
</style>
>>>>>>> release_global_1.0.2
