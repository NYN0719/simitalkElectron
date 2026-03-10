<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, h, onActivated } from "vue";
import { useAsyncData, shengWangGetToken, UseAsyncDataController } from "@/api";
import { setState, getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import CommonAvatarImage from "./commonAvatarImage.vue";
import authBadge from "./authBadge.vue";
const chatStore = useChatStore();

import editLabel from "./editLabel.vue";
import useNowSession from "@/hook/useNowSeesion";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents";
import SearchComponent from "@/components/searchComponent.vue";
import useI18nPath from "@/hook/useI18n";
import { useI18n } from "vue-i18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { t: $t } = useI18n();
const { ipcRenderer } = window.electron;
const { getNowSessionItem } = useNowSession();
import { createMessage } from "@/common/plugins/globalMessage";
import { ElMessageBox, ElCheckbox } from "element-plus";
const apiController = new UseAsyncDataController();
import { getGroupList, getFriendList } from "@/common/utils/init";
import {
  deleteSessionHistory,
  deleteSessionGroud,
} from "@/common/utils/ipcRendererEvents";
import { messageIdGenerator } from "@/common/utils/encrypt";
import {
  showExitGroupConfirm,
  showDissolveGroupConfirm,
  showDeleteFriendConfirm,
} from "@/common/utils/confirmDialog";
import {
  ArrowDown,
  ArrowRight,
  Edit,
  MoreFilled,
  User,
} from "@element-plus/icons-vue";
import UserMenuDropdown from "./userMenuDropdown.vue";
import UniversalContextMenu from "./universalContextMenu.vue";
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;

const GROUPTITLEMAP = {
  isMaster: getI18nPath("haveGroupList"),
  isDeputyMaster: getI18nPath("mangeGroupList"),
  isUser: getI18nPath("joinGroupList"),
};

const getNewFriendDisplayName = (item) => {
  const friendInfo = findFriendInList(item.requestUserId);
  return friendInfo?.markName || item.userNick || '';
};

const findFriendInList = (userId) => {
  const groups = Array.isArray(friendList.value) ? friendList.value : [];
  for (const group of groups) {
    const items = Array.isArray(group.data) ? group.data : [];
    const match = items.find((item) => String(item.userId) === String(userId));
    if (match) return match;
  }
  return null;
};
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const sessionList = computed(() => {
  return ref(chatStore.sessionList).value;
});
const inputMarkName = ref(false);
const markNameInputRef = ref(null);
const showFriendMenu = ref(false);
const reportShow = ref(false);
const menuCooldown = ref(false);

// 右键菜单状态
const contextMenu = ref({
  visible: false,
  type: "group", // 'group' 或 'contact'
  isGroupOwner: false,
  targetId: null,
  position: { x: 0, y: 0 },
});
//窗口可拖动
const isDragging = ref(false);
const dragBarwidth = ref(2);
const startX = ref(0);
const startWidth = ref(0);
const sidebarWidth = ref(282);
const searchText = ref("");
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
      : (sidebarWidth.value = Math.max(280, startWidth.value - offset));
  }
};

// 本地移除群（根据 groupId），用于操作后立即更新 UI
function removeGroupLocally(groupId) {
  try {
    let changed = false;
    groupList.value = groupList.value.map((section) => {
      const newData = section.data.filter((item) => item.id !== groupId);
      if (newData.length !== section.data.length) changed = true;
      return { ...section, data: newData };
    });
    if (changed) {
      // 如果当前选中的是被移除的群，清空选中
      if (selectedfriend.value && selectedfriend.value.id === groupId) {
        selectedfriend.value = {};
      }
    }
  } catch {}
}

// 本地移除联系人
function removeContactLocally(contactId) {
  try {
    let changed = false;
    friendList.value = friendList.value.map((section) => {
      const newData = section.data.filter((item) => item.userId !== contactId);
      if (newData.length !== section.data.length) changed = true;
      return { ...section, data: newData };
    });

    // 过滤掉空的分组
    friendList.value = friendList.value.filter(
      (section) => section.data.length > 0
    );

    if (changed) {
      // 如果当前选中的是被移除的联系人，清空选中
      if (selectedfriend.value && selectedfriend.value.userId === contactId) {
        selectedfriend.value = {};
      }
    }
  } catch (error) {
    console.error("removeContactLocally 错误:", error);
  }
}
const stopDrag = () => {
  isDragging.value = false;
  document.body.style.cursor = "default";
  document.removeEventListener("mousemove", doDrag);
  document.removeEventListener("touchmove", doDrag);
  document.removeEventListener("mouseup", stopDrag);
  document.removeEventListener("touchend", stopDrag);
};

//好友列表
const friendList = ref([]);
//群列表
const groupList = ref([]);
//被选中好友、群
const selectedfriend = ref({});
// 新的好友列表（好友请求列表）
const newFriendsList = ref([]);

// 好友请求状态常量
const FRIEND_REQUEST_STATE = {
  PENDING: 0,    // 待验证
  ACCEPTED: 1,   // 已同意
  REJECTED: 2    // 已拒绝
};

// 好友请求操作类型
const FRIEND_REQUEST_ACTION = {
  ACCEPT: 1,     // 同意
  REJECT: 2      // 拒绝
};

// 好友请求来源映射
const FRIEND_REQUEST_SOURCE_MAP = {
  1: getI18nPath('groupAdd'),
  2: getI18nPath('cardAdd'),
  3: getI18nPath('idAdd'),
  4: getI18nPath('qrAdd'),
  5: getI18nPath('communityAdd'),
  6: getI18nPath('friednAdd'),
  7: getI18nPath('iphoneAdd'),
  8: getI18nPath('adressBookAdd')
};

const initFriendList = async () => {
  // 先并行读取本地数据（不要被弱网接口阻塞）
  const [fiendListObj, groupListObj, selectedfriendObj] = await Promise.all([
    window.api.getFriendListOriginal(),
    window.api.getGroupListOriginal(),
    getState("selectedfriend"),
  ]);

  // 本地列表先渲染，保证切页不出现“空白通讯录”
  friendList.value = fiendListObj || [];
  groupList.value = groupListObj || [];

  if (selectedfriendObj && (selectedfriendObj.userId || selectedfriendObj.id)) {
    selectedfriend.value = selectedfriendObj;
    if (selectedfriendObj.userId) {
      // 异步更新头像/最近社区，不阻塞通讯录渲染
      void getCommunityImg(selectedfriendObj.userId);
    }
  }

  // 好友请求列表走异步刷新：网络差时不影响通讯录展示
  void getFriendReqList();
};

const selectFriend = async (item) => {
  if (item.notActive == 1) {
    createMessage(getI18nPath("noRegistered"));
    return;
  }
  

  // 关闭下拉菜单和相关状态
  showFriendMenu.value = false;
  reportShow.value = false;
  menuCooldown.value = false;

  const obj = JSON.parse(JSON.stringify(item));
  selectedfriend.value = item;

  setState(obj, "selectedfriend");

  if(!selectedfriend.value.userId) return;

  const res = await useAsyncData("userUserInfo", {
    userId: selectedfriend.value.userId,
  })
  if(res.resultCode == 200){
    selectedfriend.value.labels = res.content.data.labels;
  }
  getCommunityImg(selectedfriend.value.userId);
};

const updateFriendInfo = async () => {
  const res = await useAsyncData("userUserInfo", {
    userId: selectedfriend.value.userId,
  })
  if(res.resultCode == 200){
    selectedfriend.value.labels = res.content.data.labels || [];
  }
}

const sendMsg = async (chartType) => {
  const thirdID =
    chartType === 0 ? selectedfriend.value.userId : selectedfriend.value.id;
  chatStore.changeNowSession({
    thirdID,
    chartType,
    sessionPic:
      chartType === 0
        ? selectedfriend.value.userHeadUrl
        : selectedfriend.value.groupHeadUrl,
    sessionName:
      chartType === 0
        ? selectedfriend.value.markName || selectedfriend.value.userNick
        : selectedfriend.value.groupName,
  });
};
const currentLength = ref(null); //输入的群名称长度
const handleInput = (val) => {
  currentLength.value = calculateEffectiveLength(val);
  // 检查输入的有效性
  if (currentLength.value > 20) {
    createMessage(getI18nPath("totalLengthTips"));
    selectedfriend.value.markName = truncateToValidLength(val, 20);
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
//修改备注
const toggleMarkNameInput = async (event) => {
  inputMarkName.value = true;
};

//编辑备注
async function editMarkName() {
  inputMarkName.value = true;
  await nextTick();
  markNameInputRef.value?.focus();
}
const handleBlur = async () => {
  await nextTick();
  setTimeout(()=>{
    inputMarkName.value = false;
  },100)
}
//更新好友备注
const updateFriendMarkName = async (event) => {
  if (event.isComposing) {
    return;
  }
  const global = await getState();
  const { markName,userNick} = selectedfriend.value
  const userMarkName = selectFriendMarkName.value?selectFriendMarkName.value:userNick?userNick:''

  const reData = {
    userId: global.userInfo.id,
    friendUserId: selectedfriend.value.userId,
    friendMarkName: userMarkName,
  };
  await useAsyncData("userUpdateFriendMarkName", reData);
  inputMarkName.value = false;
  const fiendListReData = {
    userId: global.userInfo.id,
  };
  const userFiendListObj = await useAsyncData("userFiendList", fiendListReData);
  friendList.value = userFiendListObj.content.data;
  ipcRenderer.send("createFriendTables", userFiendListObj?.content.data);
  // 更新 selectedfriend 的状态
  selectedfriend.value.markName = userMarkName

  const updatedSelectedFriend = {
    ...JSON.parse(JSON.stringify(selectedfriend.value)),
    markName: userMarkName, // 更新备注名称
  };
  setState(updatedSelectedFriend, "selectedfriend"); // 存储更新后的 selectedfriend
  sessionList.value.forEach((ele) => {
    if (selectedfriend.value.userId == ele.thirdID) {
      ele.sessionName = userMarkName;
      chatStore.setNowSession(ele);
    }
  });
  // nowSession.value.sessionName = selectedfriend.value.markName;
  updateSessionobj(nowSession.value);
};
function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    createMessage(getI18nPath("copySuccess"));
  });
}

const filteredData = computed(() => {
  if (searchText.value === "") {
    return friendList.value;
  }

  const query = searchText.value.toLowerCase();
  return friendList.value
    .map((group) => {
      return {
        ...group,
        data: group.data.filter(
          (item) =>
            item.markName?.toLowerCase().includes(query) ||
            item.userNick?.toLowerCase().includes(query)
        ),
      };
    })
    .filter((group) => group.data.length > 0); // 过滤掉空的数据组
});

const contactTotalCount = computed(() => {
  const groups = Array.isArray(filteredData.value) ? filteredData.value : [];
  return groups.reduce((sum, group) => sum + (group?.data?.length || 0), 0);
});
const groupListData = computed(() => {
  if (searchText.value === "") {
    return groupList.value;
  }
  const query = searchText.value.toLowerCase();
  return groupList.value
    .map((group) => {
      return {
        ...group,
        data: group.data.filter((item) =>
          item.groupName.toLowerCase().includes(query)
        ),
      };
    })
    .filter((group) => group.data.length > 0); // 过滤掉空的数据组
});

// 获取好友请求列表（用于刷新）
const getFriendReqList = async () => {
  try {
    const userInfo = await getUserInfo();
    const reData = {
      userId: userInfo.id,
    };
    const userFriendReqListObj = await useAsyncData("userFriendReqList", reData);
    
    if (userFriendReqListObj.resultCode == "200") {
      const data = userFriendReqListObj.content.data || [];
      const reqStateZeroElements = data.filter(element => element.reqState == FRIEND_REQUEST_STATE.PENDING);
      chatStore.setFriendRequestNum(reqStateZeroElements.length);
      
      // 一次性赋值，避免中间状态
      newFriendsList.value = data;
    } else {
      // 失败时保留旧数据，避免弱网/离线导致列表闪空
    }
  } catch (error) {
    console.error('获取好友请求列表失败:', error);
    // 失败时保留旧数据，避免弱网/离线导致列表闪空
  }
};

// 待验证的好友请求数量（计算属性，避免重复计算）
const pendingFriendRequestCount = computed(() => {
  return newFriendsList.value.filter(item => item.reqState == FRIEND_REQUEST_STATE.PENDING).length;
});

// 验证好友请求
const handleFriendReq = async (id, type) => {
  try {
    // 如果是拒绝操作，先弹出确认对话框
    if (type == FRIEND_REQUEST_ACTION.REJECT) {
      try {
        await ElMessageBox.confirm(
         getI18nPath('refuseTips'),
         getI18nPath('tips'),
          {
            confirmButtonText: getI18nPath('refuse'),
            cancelButtonText:  getI18nPath('cancel'),
            type: 'warning',
          }
        );
      } catch (error) {
        // 用户点击取消，直接返回
        return;
      }
    }
    
    const global = await getState();
    const reData = {
      userId: global.userInfo.id,
      friendUserId: id,
      verifyState: type, //验证状态(1:同意，2:拒绝)
    };

    const userVerifyFriendObj = await useAsyncData("userVerifyFriend", reData);
    if (userVerifyFriendObj.resultCode == "200") {
      // 更新 selectedfriend 的状态（如果当前选中的是这个用户）
      if (selectedfriend.value && selectedfriend.value.userId == id) {
        selectedfriend.value.reqState = type;
      }
      
      // 刷新好友请求列表
      await getFriendReqList();
      
      if (type == FRIEND_REQUEST_ACTION.ACCEPT) {
        createMessage(getI18nPath("addFriendSuccess"));
        // 刷新好友列表（复用 global）
        const friendListReData = {
          userId: global.userInfo.id,
        };
        const userFriendListObj = await useAsyncData("userFiendList", friendListReData);
        friendList.value = userFriendListObj.content.data;
        ipcRenderer.send("createFriendTables", userFriendListObj?.content.data);
      } else {
        createMessage(getI18nPath("refuseFriendSuccess"));
      }
    } else {
      createMessage(getI18nPath("addFriendFail"));
    }
  } catch (error) {
    console.error("处理好友请求失败:", error);
    createMessage(getI18nPath("addFriendFail"));
  }
};

/**
 * 将好友请求数据转换为 selectedfriend 格式
 * @param {Object} requestItem - 好友请求数据
 * @param {Object} userInfo - 用户详细信息
 * @returns {Object} 转换后的 selectedfriend 数据
 */
const convertFriendRequestToSelectedFriend = (requestItem, userInfo) => {
  const friendInfo = findFriendInList(requestItem.requestUserId);
  return {
    userId: requestItem.requestUserId,
    userNick: requestItem.userNick,
    userHeadUrl: requestItem.userHeadUrl,
    markName: friendInfo?.markName || '',
    labels: userInfo.labels || [],
    userSignature: friendInfo?.userSign || userInfo.userSignature || '',
    userSign: friendInfo?.userSign || userInfo.userSignature || '',
    userName: userInfo.userName || '',
    // 添加好友请求特有的字段
    reqContent: requestItem.reqContent,
    reqState: requestItem.reqState,
    reqSource: requestItem.reqSource,
    isNewFriendRequest: true, // 标记这是一个好友请求
  };
};

// 选择新好友请求，展示详情
const selectNewFriend = async (item) => {
  try {
    // 获取用户详细信息
    const res = await useAsyncData("userUserInfo", {
      userId: item.requestUserId,
    });

    if (res.resultCode == 200) {
      // 将好友请求数据转换为 selectedfriend 格式
      const friendData = convertFriendRequestToSelectedFriend(item, res.content.data);
      
      selectedfriend.value = friendData;
      await getCommunityImg(item.requestUserId)
      setState(friendData, "selectedfriend");
    } else {
      createMessage(getI18nPath("getUserInfoFail") || "获取用户信息失败");
    }
  } catch (error) {
    console.error("获取好友请求详情失败:", error);
    createMessage(getI18nPath("getUserInfoFail") || "获取用户信息失败");
  }
};

/**
 * 根据好友请求来源代码获取来源文本
 * @param {number} reqSource - 来源代码
 *   1: 群聊, 2: 名片, 3: ID, 4: 二维码
 *   5: 博客, 6: 朋友验证, 7: 手机号, 8: 通讯录
 * @returns {string} 来源文本描述
 */
const getReqSourceText = (reqSource) => {
  return FRIEND_REQUEST_SOURCE_MAP[reqSource] || '通过其他方式添加';
};

function addFriendClick() {
  // 打开“添加好友”独立窗口
  try {
    window.electron.ipcRenderer.send("open-addfriend-window");
  } catch (e) {
    // 兼容无 ipcRenderer 的情况
    console.error("ipcRenderer 不可用，无法打开添加好友窗口", e);
  }
}

// 群聊右键菜单处理函数
const handleGroupRightClick = (event, group, groupTitle) => {
  event.preventDefault();
  event.stopPropagation();

  // 判断是否为群主（兼容多种字段）
  // 可能字段：isMaster(1/true)、role==='owner'、groupRole===1、ownerId/createUserId 等
  let isGroupOwner = false;
  try {
    const selfId = (getUserInfo && getUserInfo())?.id;
    isGroupOwner = Boolean(
      groupTitle === "isMaster" ||
        group?.isMaster === 1 ||
        group?.isMaster === true ||
        group?.role === "owner" ||
        group?.groupRole === 1 ||
        (selfId &&
          (group?.ownerId === selfId || group?.createUserId === selfId))
    );
  } catch (e) {
    isGroupOwner = Boolean(
      groupTitle === "isMaster" ||
        group?.isMaster ||
        group?.role === "owner" ||
        group?.groupRole === 1
    );
  }

  // 先关闭当前菜单
  contextMenu.value.visible = false;

  // 使用 nextTick 确保关闭后再打开新菜单
  nextTick(() => {
    contextMenu.value = {
      visible: true,
      type: "group",
      isGroupOwner: isGroupOwner,
      targetId: group.id,
      position: { x: event.clientX, y: event.clientY },
    };
  });
};

const closeContextMenu = () => {
  contextMenu.value.visible = false;
};

// 统一派发“发送消息”事件，避免模板中三元函数引用不被调用
const handleMenuSendMessage = async (targetId) => {
  try {
    if (contextMenu.value.type === "group") {
      await handleGroupSendMessage(targetId);
    } else {
      await handleContactSendMessage(targetId);
    }
  } finally {
    closeContextMenu();
  }
};

const handleGroupSendMessage = async (targetId) => {
  const group = groupList.value.find((g) =>
    g.data.some((item) => item.id === targetId)
  );
  if (group) {
    const targetGroup = group.data.find((item) => item.id === targetId);
    if (targetGroup) {
      await selectFriend(targetGroup);
      // 调用 sendMsg 方法，1 表示群聊
      await sendMsg(1);
    }
  }
};
// 退出群组
const handleGroupExit = async (targetId) => {
  try {
    const result = await showExitGroupConfirm();

    if (result.confirmed) {
      const userInfo = await getUserInfo();
      const data = {
        userId: userInfo.id,
        groupId: targetId,
      };
      const res = await apiController.request("signOutGroup", data);

      if (res?.resultCode == 200) {
        createMessage(getI18nPath("groupExitSuccess"));
        removeGroupLocally(targetId);
        closeContextMenu();
        await getGroupList();

        if (result.checkboxValue) {
          try {
            deleteSessionHistory({
              thirdID: targetId,
              thirdType: 1,
            });
            deleteSessionGroud({
              thirdID: targetId,
              thirdType: 1,
            });
            if (chatStore.nowSession.thirdID == targetId) {
              chatStore.setNowSession({});
            }
            console.log("清理会话数据成功");
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
          // TODO: 清理本地文件的逻辑
        }
      } else {
        createMessage(getI18nPath("groupExitError"));
      }
    }
  } catch (error) {
    console.error("退出群组操作失败:", error);
  }
};

// 解散群组
const handleGroupDissolve = async (targetId) => {
  try {
    const result = await showDissolveGroupConfirm();

    if (result.confirmed) {
      const userInfo = await getUserInfo();
      const res = await useAsyncData("dissGroup", {
        userId: userInfo.id,
        groupId: targetId,
      });

      if (res?.resultCode == 200) {
        const messageId = messageIdGenerator();
        const clientMessageId = messageIdGenerator();
        const messageDatetime = `${Math.floor(Date.now() / 1000)}`;
        await ipcRenderer.invoke("sendMessage", {
          messageType: 100,
          groupId: targetId,
          sendUserId: userInfo.id,
          messageId,
          clientMessageId,
          messageDatetime,
          msgTime: Date.now(),
        });
        createMessage(getI18nPath("groupDissolveSuccess"));
        // 本地移除，并关闭菜单
        removeGroupLocally(targetId); // 本地移除
        closeContextMenu(); // 关闭菜单
        await getGroupList();
        if (result.checkboxValue) {
          try {
            deleteSessionHistory({
              thirdID: targetId,
              thirdType: 1,
            });
            deleteSessionGroud({
              thirdID: targetId,
              thirdType: 1,
            });
            console.log("清理会话数据成功");
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }

          if (chatStore.nowSession.thirdID == targetId) {
            chatStore.setNowSession({});
          }
        } else {
          // 如果不清理数据，但群组已解散，可以设置群组状态
          // if(chatStore.nowSession.thirdID == targetId){
          //   chatStore.setNowSession({
          //     ...chatStore.nowSession,
          //     groupStateType:true,
          //   });
          // }
        }
      } else {
        createMessage(getI18nPath("groupDissolveError"));
      }
    }
  } catch (error) {
    console.error("解散群组操作失败:", error);
  }
};
const handleDeleteCallBack = async (targetId) => {
  
  removeContactLocally(targetId);
  await getFriendList();
  await initFriendList();
  selectedfriend.value = {};
  
}
const handleContactDelete = async (targetId) => {
  try {
    const result = await showDeleteFriendConfirm();

    if (result.confirmed) {
      const userInfo = await getUserInfo();
      const res = await useAsyncData("deleteFriend", {
        userId: userInfo.id,
        friendUserId: targetId,
      });

      if (res?.resultCode == 200) {
        createMessage(getI18nPath("deleteFriendSuccess"));
        // 本地移除联系人，并关闭菜单
        removeContactLocally(targetId); // 使用正确的联系人移除函数
        closeContextMenu(); // 关闭菜单
        await getFriendList();
        await initFriendList();
        if(selectedfriend.value.userId == targetId){
          selectedfriend.value = {};
        }
        if (result.checkboxValue) {
          try {
            deleteSessionHistory({
              thirdID: targetId,
              thirdType: 0,
            });
            deleteSessionGroud({
              thirdID: targetId,
              thirdType: 0,
            });
            if (chatStore.nowSession.thirdID == targetId) {
              chatStore.setNowSession({});
            }
            console.log("清理会话数据成功");
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
        }
      } else {
        createMessage(getI18nPath("deleteFriendError"));
      }
    }
  } catch (error) {
    console.error("删除好友操作失败:", error);
  }
};
// 联系人右键菜单处理函数
const handleContactRightClick = (event, contact) => {
  event.preventDefault();
  event.stopPropagation();

  // 检查联系人是否已注册，未注册直接返回
  if (contact.notActive === 1) {
    return;
  }

  // 先关闭当前菜单
  contextMenu.value.visible = false;
  // 使用 nextTick 确保关闭后再打开新菜单
  nextTick(() => {
    contextMenu.value = {
      visible: true,
      type: "contact",
      isGroupOwner: false,
      targetId: contact.userId || contact.id,
      isShowDelete: contact.artificialType,
      position: { x: event.clientX, y: event.clientY },
    };
  });
};
// 发送消息给联系人
const handleContactSendMessage = async (targetId) => {
  // 找到对应的联系人并选中，然后调用 sendMsg
  const contact = friendList.value.find((friend) =>
    friend.data.some((item) => (item.userId || item.id) === targetId)
  );
  if (contact) {
    const targetContact = contact.data.find(
      (item) => (item.userId || item.id) === targetId
    );
    if (targetContact) {
      await selectFriend(targetContact);
      await sendMsg(0);
    }
  }
};

// 初始化 groupCollapse，默认全部折叠（不持久化）
const getDefaultGroupCollapse = () => {
  const obj = { friend: false, newFriends: false };
  groupListData.value.forEach((item) => {
    obj[item.title] = false;
  });
  return obj;
};
const groupCollapse = ref(getDefaultGroupCollapse());

// 只补充新分组，不覆盖已有状态
watch(
  groupListData,
  (newVal) => {
    newVal.forEach((item) => {
      if (!(item.title in groupCollapse.value)) {
        groupCollapse.value[item.title] = false;
      }
    });
  },
  { immediate: true }
);

// 用户主动折叠/展开时，依然持久化
// 如需持久化展开状态可在此写入 localStorage；当前需求默认每次启动折叠，故不持久化

// 监听 inputMarkName 变化，自动聚焦输入框
watch(inputMarkName, async (newVal) => {
  if (newVal) {
    await nextTick();
    markNameInputRef.value?.focus();
  }
});

function startVoiceCall() {
  if (!online.value) {
    return createMessage(getI18nPath("netWorkTip"));
  }
  ipcRenderer.send("voice-call-start", {
    thirdID: selectedfriend.value.userId,
  });
}

// 打开个人中心
const openPersonManagement = async () => {
  try {
    const result = await ipcRenderer.invoke('open-community-window', {
      openPersonalCenter: true,
      userId: selectedfriend.value.userId
    });
  } catch (error) {
    console.error('打开个人中心失败:', error);
  }
};

function toggleFriendMenu(event) {
  // 阻止事件冒泡，防止触发全局点击事件
  if (event) {
    event.stopPropagation();
  }

  // 如果举报框正在显示或菜单处于冷却期，不切换菜单状态
  if (reportShow.value || menuCooldown.value) {
    return;
  }

  showFriendMenu.value = !showFriendMenu.value;
}

function closeFriendMenu() {
  showFriendMenu.value = false;
  reportShow.value = false;
  menuCooldown.value = false;
}
function openAddressBook() {
  ipcRenderer.send("open-address-book");
}

// 监听举报框状态变化
watch(reportShow, (newValue, oldValue) => {
  if (oldValue === true && newValue === false) {
    // 举报框从显示变为隐藏时，确保菜单状态重置
    showFriendMenu.value = false;

    // 激活冷却期，防止点击事件冒泡导致菜单重新打开
    menuCooldown.value = true;
    setTimeout(() => {
      menuCooldown.value = false;
    }, 200); // 200ms 冷却期

    // 使用 nextTick 确保状态更新完成
    nextTick(() => {
      // 状态更新完成
    });
  }
});

// 全局点击事件处理
const handleGlobalClick = (event) => {
  // 如果下拉菜单显示且不在冷却期，则关闭
  if (showFriendMenu.value && !menuCooldown.value) {
    showFriendMenu.value = false;
  }
};
const refreshAddressBook = (event, data) => {
  if (
    data.friendUserIds &&
    data.friendUserIds.includes(nowSession.value.thirdID)
  ) {
    // 如果当前的联系人是被删除的联系人，清空选中
    chatStore.setNowSession({});
    chatStore.setLastSelectedThirdID(null);
  }
  initFriendList();
}

const getLabelNames = (labels) => {
  const labelNames = labels.map(label => label.labelName).join(", ");
  if(labelNames.endsWith(",")){
    return labelNames.slice(0, -1);
  }
  return labelNames;
};
const selectFriendMarkName = ref('')
const handleEditNickNameClick = () => {
  if(!inputMarkName.value){
    inputMarkName.value = true;
    selectFriendMarkName.value = selectedfriend.value.markName || selectedfriend.value.userNick 
  }
};

// 点击头像预览
const handleAvatarClick = () => {
  if (!selectedfriend.value.userHeadUrl) return;
  
  // 使用聊天中的图片预览组件
  window.electron.ipcRenderer.send('open-media-preview', {
    module: 'userCard',
    files: [selectedfriend.value.userHeadUrl],
    type: 'image',
    nowSession: {
      thirdID: selectedfriend.value.userId,
      thirdType: 0,
    },
  });
};
const previewImageList = ref([]);
const lastActiveCommunityList = ref([]);
const activeCommunityColumns = computed(() => {
  const len = lastActiveCommunityList.value?.length || 0;
  if (len <= 1) return "max-content";
  const cols = Math.min(Math.max(len, 1), 3);
  return `repeat(${cols}, minmax(0, 1fr))`;
});

const goToCommunity = async (communityId) => {
  if (!communityId) return;
  try {
    await ipcRenderer.invoke("open-community-window", {
      communityHomeId: communityId,
    });
  } catch (error) {
    console.error("打开社区失败:", error);
  }
};

// 获取个人中心头像与最近活跃社区
const getCommunityImg = async (userId) => {
  if (!userId) {
    previewImageList.value = [];
    lastActiveCommunityList.value = [];
    return;
  }

  try {
    const [previewRes, communityRes] = await Promise.all([
      useAsyncData("listOfPreviewImagesInUserCenter", {
        userId,
        size: 3,
      }),
      useAsyncData("lastActiveCommunity", {
        userId,
        size: 3,
      }),
    ]);
    if (previewRes?.resultCode == "200") {
      const rawList = previewRes.content?.data || [];
      const flatImages = rawList.flatMap((item) => item?.reduceImages || []);
      previewImageList.value = flatImages
        .slice(0, 3)
        .map((img) => (typeof img === "string" ? img.replace(/^\[/, "") : img));
    }
    if (communityRes?.resultCode == 200) {
      lastActiveCommunityList.value = communityRes.content?.data || [];
    }
  } catch (error) {
    console.error("getCommunityImg failed:", error);
    previewImageList.value = [];
    lastActiveCommunityList.value = [];
  }
};


// 监听 WebSocket 好友请求通知，实时刷新列表
const handleFriendRequestNotification = async () => {
  await getFriendReqList();
};

onMounted(() => {
  ipcRenderer.on("refreshAddressBook", refreshAddressBook);
  ipcRenderer.on("send-friend-request", handleFriendRequestNotification);
  // 添加全局点击事件监听器
  document.addEventListener("click", handleGlobalClick);
});

onUnmounted(() => {
  ipcRenderer.removeListener("refreshAddressBook", refreshAddressBook);
  ipcRenderer.removeListener("send-friend-request", handleFriendRequestNotification);
  // 移除全局点击事件监听器
  document.removeEventListener("click", handleGlobalClick);
});
onActivated(() => {
  initFriendList();
});
</script>
<template>
  <div class="friendList"  >
    <div class="list-box"  :style="{ width: `${sidebarWidth}px` }">
      <ul class="friend-list">
        <div class="sidebar-top">
          <SearchComponent />
          <!-- <div class="addFriend" @click="addFriendClick">
            <img src="../assets/images/addfriend.png" alt="" />
          </div> -->
        </div>
        <div v-custom-scroll class="sidebar-scroll">
        <!-- 新的好友分组折叠 -->
        <li>
          <p
            class="list-title"
            v-if="newFriendsList.length > 0"
            @click="groupCollapse.newFriends = !groupCollapse.newFriends"
            style="cursor: pointer"
          >
            <span>
              <el-icon v-if="groupCollapse.newFriends" color="#BABABA" size="18"
                ><ArrowDown
              /></el-icon>
              <el-icon v-else color="#BABABA" size="18"><ArrowRight /></el-icon>
            </span>
            {{ getI18nPath('newFriend') }}
            <span 
              v-if="pendingFriendRequestCount > 0"
              class="grouplength grouplength-badge"
            >
              {{ pendingFriendRequestCount }}
            </span>
          </p>
          <div v-show="groupCollapse.newFriends && newFriendsList.length > 0" class="new-friends-list">
            <div
              class="new-friend-item"
              :class="{ 'new-friend-item-active': selectedfriend.userId === item.requestUserId }"
              v-for="item in newFriendsList"
              :key="item.id"
              @click="selectNewFriend(item)"
            >
              <div class="new-friend-avatar-wrapper">
                <CommonAvatarImage
                  class="new-friend-avatar"
                  :url="item.userHeadUrl"
                  :name="`user-${item.requestUserId}`"
                />
                <span v-if="item.reqState == 0" class="new-friend-badge">1</span>
              </div>
              <div class="new-friend-content">
                <authBadge
                  :nickname="getNewFriendDisplayName(item)"
                  :userId="item.requestUserId"
                  type="user"
                  class="new-friend-name"
                />
                <p class="new-friend-message">{{ item.reqContent }}</p>
              </div>
              <el-button
                type="info"
                link
                disabled
                class="new-friend-btn"
                v-if="item.reqState == FRIEND_REQUEST_STATE.PENDING"
              >
                {{ getI18nPath("verifyed") }}
              </el-button>
              <el-button
                type="info"
                link
                disabled
                class="new-friend-btn"
                v-if="item.reqState == FRIEND_REQUEST_STATE.ACCEPTED"
              >
                {{ getI18nPath("added") }}
              </el-button>
              <el-button
                type="info"
                link
                disabled
                class="new-friend-btn"
                v-if="item.reqState == FRIEND_REQUEST_STATE.REJECTED"
              >
                {{ getI18nPath("refused") }}
              </el-button>
            </div>
          </div>
        </li>
           <!-- 群组分组折叠（独立控制） -->
        <li v-for="item in groupListData" :key="item.title">
          <p
            class="list-title"
            v-if="item.data.length > 0"
            @click="groupCollapse[item.title] = !groupCollapse[item.title]"
            style="cursor: pointer"
          >
            <span>
              <el-icon
                v-if="groupCollapse[item.title]"
                color="#B5B5B5"
                size="18"
                ><ArrowDown
              /></el-icon>
              <el-icon v-else color="#B5B5B5" size="18"><ArrowRight /></el-icon>
            </span>
            {{ GROUPTITLEMAP[item.title] }}
            <span class="grouplength">{{ item.data.length }}</span>
          </p>
          <div v-show="groupCollapse[item.title]">
            <div
              :class="{
                'friend-list-box': true,
                'friend-list-box-act': data.id === selectedfriend.id,
              }"
              v-for="data in item.data"
              :key="data.userId"
              @click="selectFriend(data)"
              @contextmenu="handleGroupRightClick($event, data, item.title)"
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  style="border-radius: 12px"
                  :url="data.groupHeadUrl"
                  :name="`group-${data.id}`"
                />
              </div>
              <p class="nick-name">
                <authBadge
                  :nickname="data.groupName"
                  :groupId="data.id"
                  type="group"
                />
              </p>
            </div>
          </div>
        </li>
        <!-- 联系人分组折叠 -->
        <li>
          <p
            class="list-title"
            @click="groupCollapse.friend = !groupCollapse.friend"
            style="cursor: pointer"
          >
            <span>
              <el-icon v-if="groupCollapse.friend" color="#BABABA" size="18"
                ><ArrowDown
              /></el-icon>
              <el-icon v-else color="#BABABA" size="18"><ArrowRight /></el-icon>
            </span>
            {{ getI18nPath("contacts") }}
            <span class="grouplength">{{ contactTotalCount }}</span>
          </p>
          <div v-show="groupCollapse.friend">
            <!-- 通讯录管理 -->
            <div class="address-book-btn" @click="openAddressBook">
              <img src="../assets/images/addressBook/address.png" alt="" />
              <span>{{ getI18nPath("addressBook") }}</span>
            </div>
            <div v-for="item in filteredData" :key="item.friendNickLetter">
              <p class="list-title" style="padding-left: 18px">
                {{ item.friendNickLetter }}
              </p>
              <div
                :class="{
                  'friend-list-box': true,
                  'friend-list-box-act': data.userId === selectedfriend.userId,
                }"
                v-for="data in item.data"
                :key="data.userId"
                @click="selectFriend(data)"
                @contextmenu="handleContactRightClick($event, data)"
              >
                <div class="header-box">
                  <CommonAvatarImage
                    class="header"
                    style="border-radius: 12px"
                    fit="cover"
                    :url="data.userHeadUrl"
                    :name="`user-${data.userId}`"
                  />
                </div>
                <p class="nick-name">
                  <authBadge
                    :nickname="data.markName || data.userNick"
                    :userId="data.userId"
                    type="user"
                  />
                </p>
                <div class="notActive" v-if="data.notActive == 1">
                  {{ getI18nPath("notActive") }}
                </div>
              </div>
            </div>
          </div>
        </li>
        </div>
      </ul>
    </div>
    <div class="drag-bar" :style="{ width: `${dragBarwidth}px` }">
      <div @mousedown="startDrag" @touchstart="startDrag"></div>
    </div>
    <div
      class="friend-detail"
      :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }"
      v-if="selectedfriend.userId || selectedfriend.id"
    >
      <div class="friend-box" v-if="selectedfriend.userId">
        <ul class="friend-info-list">
          <li :class="{ 'no-border': selectedfriend.isNewFriendRequest && (selectedfriend.reqState == FRIEND_REQUEST_STATE.PENDING || selectedfriend.reqState == FRIEND_REQUEST_STATE.REJECTED) && selectedfriend.reqContent }">
            <CommonAvatarImage
              class="img-info-header"
              :url="selectedfriend.userHeadUrl"
              :name="`user-${selectedfriend.userId}`"
              @click="handleAvatarClick"
            />
            <div class="friend-info-box">
              <div class="friend-info-box-top">
                <p class="friend-info-markName">
                  <authBadge
                    :nickname="
                      selectedfriend.markName || selectedfriend.userNick
                    "
                    :userId="selectedfriend.userId"
                    type="user"
                  />
                </p>
                <div
                  class="friend-menu-btn"
                  @click="toggleFriendMenu($event)"
                  @click.stop
                  v-if="selectedfriend.artificialType != 2 && !(selectedfriend.isNewFriendRequest && (selectedfriend.reqState == FRIEND_REQUEST_STATE.PENDING || selectedfriend.reqState == FRIEND_REQUEST_STATE.REJECTED))"
                >
                  <el-icon><MoreFilled /></el-icon>
                  <UserMenuDropdown
                    :visible="showFriendMenu"
                    :userInfo="selectedfriend"
                    :reportShow="reportShow"
                    @close="closeFriendMenu"
                    @deleteContact="handleDeleteCallBack"
                    @update:reportShow="reportShow = $event"
                    @updateAddressBook="initFriendList"
                    :style="{right:0}"
                  />
                </div>
              </div>
              <div class="friend-info-box-top" style="margin-bottom: 5px;">
                <p class="friend-info-text" :style="{marginBottom:0}">
                  {{ `${getI18nPath("cid")}：${selectedfriend.userName}` }}
                  <el-icon
                    @click="copyOrderNumber(selectedfriend.userName)"
                    style="cursor: pointer"
                    ><CopyDocument
                  /></el-icon>
                </p>
                <p v-if="selectedfriend.isSpecial"><img src="@/assets/images/star.png" :style="{width: '15px', height: '15px'}"></p>
              </div>
              <p class="friend-info-text" v-if="selectedfriend.userSign">
                {{ `${getI18nPath("sign")} ${selectedfriend.userSign}` }}
              </p>
            </div>
          </li>
          <li
            style="align-items: center"
            :style="{ cursor: inputMarkName ? 'default' : 'pointer' }"
            v-if="!selectedfriend.isNewFriendRequest || (selectedfriend.reqState !== 0 && selectedfriend.reqState !== 2)"
          >
            <p class="friend-info-title"  >{{ getI18nPath("remark") }}</p>
            <el-input
              v-model="selectFriendMarkName"
              :placeholder="getI18nPath('inputRemark')"
              class="remark-input"
              v-if="inputMarkName"
              @blur="handleBlur"
              @input="handleInput"
              @keydown.enter="updateFriendMarkName"
              ref="markNameInputRef"
              @click.stop
            />
            <p class="friend-info-value mark-value" v-else @click="handleEditNickNameClick">
              <span v-if="selectedfriend.markName">{{
                selectedfriend.markName
              }}</span>
              <span class="mark" v-else>{{ selectedfriend.userNick }}</span>
            </p>
            <el-icon
              size="16"
              v-show="!inputMarkName"
              style="margin-left: auto; cursor: pointer"
              @click="handleEditNickNameClick"
              ><Edit
            /></el-icon>
            <div
              class="updateBtn"
              v-show="inputMarkName"
              @click="updateFriendMarkName"
            >
              {{ getI18nPath("save") }}
            </div>
          </li>
          <!-- 好友请求消息预览 -->
          <li v-if="selectedfriend.isNewFriendRequest && (selectedfriend.reqState == FRIEND_REQUEST_STATE.PENDING || selectedfriend.reqState == FRIEND_REQUEST_STATE.REJECTED) && selectedfriend.reqContent" class="friend-req-message-container">
            <div class="friend-req-message-card">
              <span class="friend-req-username">{{ selectedfriend.userNick }}：</span>
              <span class="friend-req-content">{{ selectedfriend.reqContent }}</span>
            </div>
          </li>
          <!-- 好友请求来源信息 -->
          <li v-if="selectedfriend.isNewFriendRequest && (selectedfriend.reqState == FRIEND_REQUEST_STATE.PENDING || selectedfriend.reqState == FRIEND_REQUEST_STATE.REJECTED)">
            <p class="friend-info-title">来源：</p>
            <p class="friend-info-value">{{ getReqSourceText(selectedfriend.reqSource) }}</p>
          </li>
          <li v-if="!selectedfriend.isNewFriendRequest || (selectedfriend.reqState !== 0 && selectedfriend.reqState !== 2)">
            <p class="friend-info-title">{{ getI18nPath("labels") }}：</p>
            <p class="friend-info-value">
              <div v-if="selectedfriend.labels && selectedfriend.labels.length > 0" class="tag-names" :title="getLabelNames(selectedfriend.labels)">{{ getLabelNames(selectedfriend.labels) }}</div>
              <div v-else>{{ getI18nPath("noTag") }}</div>
            </p>
            <!-- <editLabel selectedLabels="selectedfriend.selectedLabels" /> -->
            <editLabel
              :friendUserId="selectedfriend.userId"
              :selectedLabels="selectedfriend.labels || []"
              @labelChanged="updateFriendInfo"
            />
          </li>
          <li class="personal-center-row" @click="openPersonManagement" style="cursor: pointer;">
            <p class="friend-info-title">{{ getI18nPath("personalCenter") }}</p>
            <div class="personal-center__preview">
              <div
                v-for="item in previewImageList"
                :key="item.thumbnailImages"
                class="personal-center__preview-item"
              >
                <img :src="item" :alt="item.description || ''" />
              </div>
            </div>
            <img src="../assets/images/icon_arrow.png" alt="" class="icon-arrow">
          </li>
          <li
            v-if="lastActiveCommunityList && lastActiveCommunityList.length>0"
            class="recent-active-row"
          >
            <p class="friend-info-title">{{ getI18nPath("recentlyActive") }}</p>
            <div
              class="recent-active__list"
              :style="{ gridTemplateColumns: activeCommunityColumns }"
            >
              <el-tooltip
                v-for="item in lastActiveCommunityList"
                :key="item.communityId"
                effect="light"
                placement="top-start"
                :content="item.communityName"
                :show-after="200"
                popper-class="recent-active-tooltip"
                :teleported="true"
                :popper-options="{
                  strategy: 'fixed',
                  modifiers: [
                    { name: 'offset', options: { offset: [0, 8] } },
                    { name: 'preventOverflow', options: { boundary: 'viewport', padding: 12 } },
                    { name: 'flip', options: { fallbackPlacements: ['bottom-start', 'right-start', 'left-start'] } },
                  ],
                }"
              >
                <button
                  type="button"
                  class="activeCommunity"
                  :style="{ width: lastActiveCommunityList.length === 1 ? 'auto' : '100%' }"
                  @click="goToCommunity(item.communityId)"
                >
                  <span class="name">{{ item.communityName }}</span>
                </button>
              </el-tooltip>
            </div>
          </li>
          <!-- 产品说先不展示 -->
          <!-- <li>
            <p class="friend-info-title">共同群聊</p>
            <p class="friend-info-value">0个</p>
          </li> -->
        </ul>
        <ul class="friend-operating-list">
          <!-- 好友请求待处理状态：显示拒绝和同意按钮 -->
          <template v-if="selectedfriend.isNewFriendRequest && selectedfriend.reqState == FRIEND_REQUEST_STATE.PENDING">
            <div class="friend-request-actions">
              <el-button
                class="btn-refuse"
                @click="handleFriendReq(selectedfriend.userId, FRIEND_REQUEST_ACTION.REJECT)"
              >
                {{ getI18nPath("refuse") }}
              </el-button>
              <el-button
                class="btn-accept"
                @click="handleFriendReq(selectedfriend.userId, FRIEND_REQUEST_ACTION.ACCEPT)"
              >
                {{ getI18nPath("accept") }}
              </el-button>
            </div>
          </template>
          <!-- 已拒绝状态：显示"已拒绝"文本 -->
          <template v-else-if="selectedfriend.isNewFriendRequest && selectedfriend.reqState == FRIEND_REQUEST_STATE.REJECTED">
            <div class="friend-request-rejected">
              <el-button
                type="info"
                disabled
              >
                {{ getI18nPath("refused") }}
              </el-button>
            </div>
          </template>
          <!-- 正常好友状态：显示发消息和语音通话 -->
          <template v-else-if="!selectedfriend.isNewFriendRequest || selectedfriend.reqState == FRIEND_REQUEST_STATE.ACCEPTED">
            <li @click="sendMsg(0)">
              <img
                src="../assets/images/xiaoxi.png"
                alt=""
                class="icon-operating"
              />
              <p>{{ getI18nPath("sendMsg") }}</p>
            </li>
            <li @click="startVoiceCall">
              <img
                src="../assets/images/svg/call.png"
                alt=""
                class="icon-operating"
              />
              <p>{{ getI18nPath('startVoiceCall') }}</p>
            </li>
          </template>
          <!-- <li @click="voiceCall">
            <img
              src="../assets/images/dianhua.png"
              alt=""
              class="icon-operating"
            />
            <p>打电话</p>
          </li> -->
          <!-- <li>
            <img src="../assets/images/blog.png" alt="" class="icon-operating">
            <p>博客</p>
          </li> -->
        </ul>
      </div>
      <div class="group-box" v-else-if="selectedfriend.id">
        <CommonAvatarImage
          class="img-header"
          :url="selectedfriend.groupHeadUrl"
          :name="`group-${selectedfriend.id}`"
        />
        <p class="group-name">
          <authBadge
            :nickname="selectedfriend.groupName"
            :groupId="selectedfriend.id"
            type="group"
            :showAuthText="true"
          />
        </p>
        <p class="group-send-btn" @click="sendMsg(1)">
          {{ getI18nPath("joinGroup") }}
        </p>
        <!-- <p class="group-del">删除并退出群聊</p> -->
      </div>
      <!-- 空状态 -->
    </div>
    <div
      v-else
      :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }"
      class="friend-detail empty-detail"
    >
      <img src="../assets/images/simiEmpty.png" alt="" style="width: 120px;height: 120px;" />
    </div>
    <!-- 通用右键菜单 -->
    <UniversalContextMenu
      :visible="contextMenu.visible"
      :type="contextMenu.type"
      :isGroupOwner="contextMenu.isGroupOwner"
      :targetId="contextMenu.targetId || ''"
      :position="contextMenu.position"
      :isShowDelete="contextMenu.isShowDelete"
      @close="closeContextMenu"
      @sendMessage="handleMenuSendMessage"
      @exitGroup="handleGroupExit"
      @dissolveGroup="handleGroupDissolve"
      @deleteContact="handleContactDelete"
    />
  </div>
</template>
<style scoped lang="less">
.friendList {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: calc(100% - 64px);
  height: 100%;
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
    app-region: drag;
    .el-icon-menu {
      width: 1.5em;
      height: 1.5em;
      cursor: pointer;
    }
    .addFriend {
      margin-left: 12px;
      background: #eaeaea;
      padding: 4px;
      border-radius: 7px;
      cursor: pointer;
      img {
        width: 18px;
        height: 18px;
      }
    }
  }

  .address-book-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 5px 15px;
    margin: 10px 15px;
    background: #fff;
    border-radius: 8px;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background: #ececec;
    }

    img {
      width: 28px;
      height: 28px;
      margin-right: 6px;
    }

    span {
      font-size: 14px;
      color: #333;
    }
  }
  :deep(.el-input__wrapper) {
    background: #eaeaea !important;
    border-radius: 6px !important;
    outline: none !important;
  }
  :deep(.recent-active-tooltip) {
    z-index: 2147483647 !important;
    max-width: 320px;
    white-space: normal;
    word-break: break-word;
    line-height: 1.5;
    padding: 10px 12px;
  }
  .list-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    // max-width: 320px;
    height: 100%;
    background-color: #f7f7f7;
    overflow: hidden;
    .friend-list {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      min-height: 0;
      li {
        width: 100%;
        .list-title {
          width: 100%;
          height: 40px;
          font-size: calc(var(--global-font-size) * 0.9);
          color: #1a1a1a;
          padding: 20px 0 0 10px;
          box-sizing: border-box;
          font-weight: 500;
          margin-bottom: 8px;
          display: flex;
          // justify-content: space-between;
          align-items: center;
        }
        .friend-list-box {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          width: 100%;
          padding: 10px 18px;
          box-sizing: border-box;
          .header-box {
            display: flex;
            flex-wrap: wrap;
            width: 36px;
            height: 36px;
            object-fit: cover;
            .header {
              width: 36px;
              height: 36px;
              object-fit: cover;
            }
          }
          .nick-name {
            width: fit-content;
            max-width: 65%;
            font-size: var(--global-font-size);
            color: #1a1a1a;
            margin-left: 5px;
            padding-bottom: 2px;
            display: inline-block;
            // authBadge 组件样式适配 - 确保边框不被裁切
            :deep(.auth-container) {
              max-width: 100%;
              display: inline-flex;
              align-items: center;

              .nickname {
                font-size: var(--global-font-size);
                font-weight: 500;
                text-overflow: ellipsis;
                white-space: nowrap;
                overflow: hidden;
                flex: 1;
                min-width: 0;
              }

              // 用户认证容器样式
              &.user-auth {
                max-width: calc(100% - 4px);
                margin: 0 2px;
                min-width: 0;

                .user-auth-icon {
                  width: 16px;
                  height: 16px;
                  margin-right: 3px;
                  flex-shrink: 0;
                }

                .nickname {
                  flex: 1;
                  min-width: 0;
                }
              }

              // 群组认证样式
              .group-auth-badge {
                width: 16px;
                height: 16px;
                margin-left: 3px;
                flex-shrink: 0;
              }
            }
          }
        }
        .friend-list-box:hover {
          background-color: #dedede;
          cursor: pointer;
        }
        .friend-list-box-act {
          background-color: #dedede;
        }
        .friend-list-box-act:hover {
          background-color: #dedede;
        }
      }
    }

    .sidebar-scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior-y: contain;
    }
  }
  .drag-bar {
    width: 1px;
    height: 100%;
    background-color: #e0e0e0;
    position: relative;
    // app-region: drag;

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
  .friend-detail {
    // app-region: drag;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
    white-space: nowrap; /*让文字不换行*/
    overflow: hidden; /*超出要隐藏*/
    background-color: #fff;
    position: relative;

    .friend-detail-menu-btn {
      position: absolute;
      top: 20px;
      right: 20px;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border-radius: 4px;
      transition: background-color 0.2s ease;

      &:hover {
        background-color: #f5f5f5;
      }

      .el-icon {
        font-size: 16px;
        color: #666;
      }
    }

    .friend-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      width: 390px;
      height: 100%;
      box-sizing: border-box;
      padding-top: 70px;
      position: relative;

      .friend-menu-btn {
        position: relative;
        right: 0px;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 4px;
        transition: background-color 0.2s ease;
        z-index: 10000;

        &:hover {
          background-color: #f5f5f5;
        }

        .el-icon {
          font-size: 16px;
          color: #666;
        }
      }
      .friend-info-list {
        width: 100%;
        margin-bottom: 40px;
        li {
          display: flex;
          align-items: flex-start;
          justify-content: flex-start;
          width: 100%;
          padding: 20px 0;
          box-sizing: border-box;
          border-bottom: 1px solid #ebebeb;
          
          &.no-border {
            border-bottom: none;
          }
          .img-info-header {
            width: 65px;
            height: 65px;
            border-radius: 16px;
            flex-shrink: 0;
            object-fit: cover;
            cursor: pointer;
            transition: opacity 0.2s ease;
            
            &:hover {
              opacity: 0.8;
            }
          }
          .friend-info-box {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: flex-start;
            margin-left: 20px;
            width: 100%;
            .friend-info-box-top {
              width: 100%;
              display: flex;
              align-items: center;
              justify-content: space-between;
            }
            .friend-info-markName {
              width: calc(100% - 65px);
              font-weight: 600;
              font-size: calc(var(--global-font-size) * 1.0625);
              color: #1a1a1a;
              margin: 8px 0;
              :deep(.auth-container) {
                overflow: hidden;

                .nickname {
                  display: inline-block;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  white-space: nowrap;
                }
              }
            }
            .friend-info-text {
              font-size: calc(var(--global-font-size) * 0.8125);
              color: #7f7f7f;
              margin-bottom: 6px;
              white-space: normal;
              line-height: 1.5;
              word-break: break-all;
              overflow-wrap: anywhere;
            }
          }
          .friend-info-title {
            min-width: 83px;
            font-size: calc(var(--global-font-size) * 0.9375);
            color: #7f7f7f;
          }
          .friend-info-value {
            font-size: calc(var(--global-font-size) * 0.9375);
            color: #7f7f7f;
            max-width: calc(100% - 100px);
            .mark {
              font-size: calc(var(--global-font-size) * 0.9375);
              color: #bababa;
            }
            .tag-names{
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
          }
          .center-value {
            flex: 1;
            display: flex;
            img{
              width: 36px;
              height: 36px;
              border-radius: 6px;
            }
          }
          &.personal-center-row {
            align-items: center;
            gap: 12px;
            padding: 16px 0;

            .personal-center__preview {
              display: grid;
              grid-auto-flow: column;
              grid-auto-columns: 36px;
              gap: 8px;
              flex: 1;
              align-items: center;
              min-height: 36px;
            }

            .personal-center__preview-item {
              width: 36px;
              height: 36px;
              border-radius: 6px;
              overflow: hidden;
              background: #e2e2e2;
              display: flex;
              align-items: center;
              justify-content: center;
            }

            .personal-center__preview-item img {
              width: 100%;
              height: 100%;
              object-fit: cover;
              display: block;
            }
          }
          &.recent-active-row {
            gap: 12px;
            padding: 16px 0;
            display: flex;/*  */
            align-items:center;

            .recent-active__list {
              display: grid;
              gap: 8px;
              width: 100%;
              justify-content: flex-start;
            }

            .activeCommunity {
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              justify-content: flex-start;
              padding: 8px 10px;
              background: #f6f8fb;
              border: 1px solid #e5e9f0;
              border-radius: 8px;
              color: #1a1a1a;
              font-size: 12px;
              min-height: 32px;
              line-height: 1.3;
              overflow: hidden;
              white-space: nowrap;
              text-overflow: ellipsis;
              box-sizing: border-box;
              width: auto;

              &:hover {
                background: #eef3ff;
                border-color: #d2defe;
              }

              .name {
                flex: 1;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
            }
          }
          .icon-arrow {
            width: 18px;
            height: 18px;
            margin-left: auto;
          }
          .mark-value{
            flex:1;
            max-width: 240px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .updateBtn {
            color: #3d8af5;
            cursor: pointer;
            margin-left: 15px;
          }
        }
        // 好友请求消息卡片样式
        .friend-req-message-container {
          display: block;
          width: 100%;
          padding: 20px 0;
          
          .friend-req-message-card {
            background: #f5f5f5;
            border-radius: 8px;
            padding: 12px 16px;
            width: 100%;
            box-sizing: border-box;
            line-height: 1.6;
            
            .friend-req-username {
              font-size: calc(var(--global-font-size) * 0.9375);
              color: #1a1a1a;
              font-weight: 500;
            }
            
            .friend-req-content {
              font-size: calc(var(--global-font-size) * 0.9375);
              color: #1a1a1a;
              white-space: pre-wrap;
              word-wrap: break-word;
              word-break: break-word;
            }
          }
        }
      }
      .friend-operating-list {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-around;
        
        // 好友请求操作按钮容器
        .friend-request-actions {
          width: 100%;
          display: flex;
          gap: 16px;
          padding: 0 20px;
          
          .el-button {
            flex: 1;
            height: 40px;
            font-size: 14px;
            border-radius: 8px;
          }
          
          .btn-refuse {
            color: #000000;
            background-color: #D9D9D9;
            border-color: #D9D9D9;
            
            &:hover {
              color: #000000;
              background-color: #c4c4c4;
              border-color: #c4c4c4;
            }
            
            &:active {
              color: #000000;
              background-color: #b8b8b8;
              border-color: #b8b8b8;
            }
          }
          
          .btn-accept {
            color: #FFFFFF;
            background-color: #3D8AF5;
            border-color: #3D8AF5;
            
            &:hover {
              background-color: #5c9ef6;
              border-color: #5c9ef6;
            }
            
            &:active {
              background-color: #2a7ae4;
              border-color: #2a7ae4;
            }
          }
        }
        
        .friend-request-rejected {
          width: 100%;
          display: flex;
          justify-content: center;
          padding: 0 20px;
          
          .el-button {
            width: 40%;
            height: 40px;
            font-size: 14px;
            border-radius: 8px;
            color: #000000;
            background-color: #D9D9D9;
            border-color: #D9D9D9;
          }
        }
        
        li {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          .icon-operating {
            width: 24px;
            height: 24px;
            margin-bottom: 10px;
          }
          p {
            font-size: 13px;
            color: #5b6b92;
          }
        }
      }
    }
    .group-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      .img-header {
        width: 120px;
        height: 120px;
        border-radius: 16px;
        margin-bottom: 14px;
      }
      .group-name {
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 1.375);
        color: #1a1a1a;
        margin-bottom: 60px;
        white-space: normal;
        line-height: 1.5;
        padding: 0 50px;
        width: 90%;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: center;
        overflow: hidden;

        :deep(.auth-container) {
          max-width: 100%;
          overflow: hidden;

          .nickname {
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }
      }
      .group-send-btn {
        width: 151px;
        height: 42px;
        background: #3d8af5;
        border-radius: 21px;
        text-align: center;
        line-height: 42px;
        color: #fff;
        font-size: var(--global-font-size);
        cursor: pointer;
        margin-bottom: 63px;
      }
      .group-del {
        cursor: pointer;
        font-size: calc(var(--global-font-size) * 0.9375);
        color: hsl(223, 23%, 46%);
      }
    }
  }
  .notActive {
    font-size: calc(var(--global-font-size) * 0.875);
    margin-left: auto;
    text-align: center;
  }
  .grouplength {
    font-size: calc(var(--global-font-size) * 0.875);
    margin-left: auto;
    text-align: center;
    color: #7b7b7b;
    margin-right: 15px;
  }
  
  .grouplength-badge {
    background: #ff4d4f;
    color: #fff;
    min-width: 16px;
    height: 16px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}
.empty-detail{
  app-region: drag;
}

// 新的好友列表样式
.new-friends-list {
  // padding: 0 10px;
  
  .new-friend-item {
    display: flex;
    align-items: center;
    padding: 8px 10px 8px 15px;
    cursor: pointer;
    transition: background-color 0.2s;
    
    &:hover {
      background-color: #dedede;
    }
    
    &.new-friend-item-active {
      background-color: #dedede;
    }
    
    .new-friend-avatar-wrapper {
      position: relative;
      flex-shrink: 0;
      
      .new-friend-avatar {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        margin-right: 10px;
        object-fit: cover;
      }
      
      .new-friend-badge {
        position: absolute;
        top: -4px;
        right: 6px;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        background: #ff4d4f;
        color: #fff;
        font-size: 11px;
        font-weight: 500;
        line-height: 16px;
        text-align: center;
        border-radius: 8px;
        box-sizing: border-box;
      }
    }
    
    .new-friend-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-around;
      min-width: 0;
      
      .new-friend-name {
        color: #000;
        font-size: 14px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        width: fit-content;
      }
      
      .new-friend-message {
        font-size: 12px;
        font-weight: 400;
        line-height: 18px;
        color: #737373;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        margin-top: 2px;
      }
    }
    
    .new-friend-btn,
    .new-friend-btn-primary {
      margin-left: 8px;
      flex-shrink: 0;
      height: 28px;
      padding: 0 12px;
      font-size: 12px;
    }
    
    .new-friend-btn {
      background: #f3f3f3;
      color: #000;
      border: none;
      
      &:disabled {
        background: transparent;
        color: #999;
      }
    }
  }
}
</style>
<style>
/* 确保消息框与遮罩不受窗口可拖拽区域影响，按钮可点击 */
.el-overlay,
.el-message-box,
.el-message-box__btns,
.el-message-box__btns .el-button,
.group-name-confirm-dialogFriendList {
  -webkit-app-region: no-drag;
}

/* 圆形复选框样式 */
.group-name-confirm-dialogFriendList .el-checkbox__input .el-checkbox__inner {
  border-radius: 50% !important;
  width: 16px;
  height: 16px;
}

.group-name-confirm-dialogFriendList
  .el-checkbox__input.is-checked
  .el-checkbox__inner {
  border-radius: 50% !important;
}

.group-name-confirm-dialogFriendList
  .el-checkbox__input.is-checked
  .el-checkbox__inner::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: 4px;
  height: 8px;
  border: 2px solid white;
  border-left: 0;
  border-top: 0;
  transform: translate(-50%, -60%) rotate(45deg);
  background: transparent;
}

/* 确保对话框内容不出现滚动条 */
.group-name-confirm-dialogFriendList .el-message-box__message {
  max-width: none !important;
  overflow: visible !important;
}

.group-name-confirm-dialogFriendList .el-message-box__content {
  max-height: none !important;
  overflow: visible !important;
}
/* 群名称修改确认对话框样式 */
.group-name-confirm-dialogFriendList {
  text-align: center;
  width: 350px;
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
  /* border: none; */
  outline: none;
}

/* 置顶替换确认框长文本处理 */
.pin-replace-message-box .el-message-box__message {
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.pin-replace-message-box .pin-replace-title {
  font-weight: 600;
  color: #111;
  margin-bottom: 8px;
}

.pin-replace-message-box .pin-replace-content {
  color: #333;
}

.pin-replace-message-box .el-message-box__message::-webkit-scrollbar {
  width: 6px;
}

.pin-replace-message-box .el-message-box__message::-webkit-scrollbar-track {
  background: transparent;
}

.pin-replace-message-box .el-message-box__message::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.18);
  border-radius: 999px;
}
</style>
