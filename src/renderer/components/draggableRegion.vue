<script setup>
import {
  ref,
  computed,
  getCurrentInstance,
  onMounted,
  onBeforeUnmount,
  watch,
} from "vue";
import { useRouter } from "vue-router";
import { ElMessageBox, ElMessage } from "element-plus";
import { useAsyncData } from "@/api";
import { getState, setState,getUserInfo } from "@/store";
import { debounce, logoutFunction } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import { getFriendListAndGroupList,getGroupList } from "@/common/utils/init";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import notificationList from "@/components/notificationList.vue";
import EditProfile from "./editProfile.vue";
import aboutUsModel from "./aboutUsModel.vue";
import setingUp from "./setUp.vue";
import eventBus from "../hook/eventBus.js";
import CommonAvatarImage from "./commonAvatarImage.vue";
const { ipcRenderer } = window.electron;

const props = defineProps({
  hasUnreadNotice: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['open-notice-drawer','close-notice-drawer']);

const menuRef = ref(null);

watch(
  () => eventBus.callB,
  (newValue) => {
    if (newValue) {
      showCard(event,userInfo.value.id,false);
      eventBus.callB = false; // 重置事件
    }
  }
);
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;

// router钩子，返回路由器实例
const router = useRouter();

const version = ref("2.6.0");
const getVersion = async () => {
  version.value = await getState("appVersion");
};
getVersion();
//nav传值
const navInd = computed(() => {
  return ref(chatStore.navInd).value;
});
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const toggleNav = (ind) => {
  if(ind == 4){
    // 打开社区窗口
    ipcRenderer.invoke('open-community-window', {
      home: true
    });
    return;
  }
  chatStore.setNavInd(ind);
  chatStore.getChaList({ thirdID: nowSession.value.thirdID, isFirst: true });
  chatStore.clearUnreadInfo(nowSession.value.thirdID);
  emit('close-notice-drawer'); // 关闭通知抽屉
  if (ind == 2) {
    getFriendListAndGroupList();
    setState({}, "selectedfriend");
  }
  _stat.push("toggleNav",ind);
};
// 统一处理侧边栏导航点击：先关闭通知抽屉，再执行原有行为
const handleNavClick = (ind) => {
  emit('close-notice-drawer');
  if (ind === 1) {
    if (navInd === 1 || navInd.value === 1) {
      jumpUnreadSession();
      return;
    }
  }
  toggleNav(ind);
};
const jumpUnreadSession = ()=>{
  const firstNode = document.querySelector(".session-list-info-unread");
  if(firstNode){
    firstNode.parentElement.parentElement.scrollIntoView({
      behavior: "smooth",
      block: 'start'
    })
  }else{
      const dotNodes = document.querySelectorAll(".session-list .el-badge sup.is-dot");
      for(let i = 0; i < dotNodes.length; i++){
          let node = dotNodes[i];
          if(window.getComputedStyle(node).display === 'flex'){
            node.parentElement.parentElement.parentElement.scrollIntoView({
              behavior: "smooth",
              block: 'start'
            })
            return;
          }
      }
  }
}
ipcRenderer.on('getGroupList', () => {
  getGroupList()
})

const openCommunityManagement = async () => {
  try {
    const result = await ipcRenderer.invoke('open-community-window', {
      module: 'admin',
      refresh: true
    });
    if (!result?.success) {
      throw new Error(result?.error || 'failed to open community management');
    }
  } catch (error) {
    console.error('打开社区管理失败:', error);
  }
};
const openPersonManagement = async () => {
  try {
    const result = await ipcRenderer.invoke('open-community-window',{
      openPersonalCenter: true,
      userId: userInfo.value.id
    });
    
  } catch (error) {
    console.error('打开个人中心失败:', error);
  }
};
const friendReqNum = computed(() => {
  return ref(chatStore.friendRequestNum).value;
});

// 打开通知抽屉
const openNoticeDrawer = () => {
  emit('open-notice-drawer');
};

// 打开局域网快传窗口
const openLocalSend = () => {
  ipcRenderer
    .invoke('open-local-send-window')
    .catch((err) => {
      console.error('open-local-send-window failed', err);
      ElMessage.error(getI18nPath('networkTips') || '打开局域网快传失败');
    });
};

// 获取用户个人信息
const userInfo = ref({});
async function getUserInfoClick() {
  const global = await getState();
  userInfo.value = Object.assign({}, global.userInfo);
}
getUserInfoClick();
//打开菜单
const drawer = ref(true);
const innerDrawer = ref(false); // 通知提醒
const aboutUsModelShow = ref(false); // 关于我们
const setUpModelShow = ref(false); // 设置
const handleSelect = async (key, keyPath) => {
  switch (key) {
    case "1":
      //编辑个人资料
      const userUserInfo = await useAsyncData("userUserInfo", {
        userId: userInfo.value.id,
      });
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.userInfo.userHeadUrl = userUserInfo.content.data?.userHeadUrl;
      newGlobal.userInfo.userNick = userUserInfo.content.data?.userNick;
      newGlobal.userInfo.twitter = userUserInfo.content.data?.twitter;
      newGlobal.userInfo.email = userUserInfo.content.data?.email;
      newGlobal.userInfo.userSex = userUserInfo.content.data?.userSex;
      newGlobal.userInfo.userSign = userUserInfo.content.data?.userSign;
      newGlobal.userInfo.facebook = userUserInfo.content.data?.facebook;
      setState(newGlobal, "state");
      editProfileShow.value = true;
      getUserInfoClick();
      break;
    case "3":
      //消息通知
      // getFriendReqList();
      // innerDrawer.value = true;
      // chatStore.setFriendRequestNum(0);
      window.electron.ipcRenderer.send('open-friend-notice-window');
      break;
    case "6":
      //设置
      window.electron.ipcRenderer.send('open-setup-window');
      break;
    default:
      break;
  }
  setMsgShow.value = false;
};

const fnkeyWordChange = async (val) => {
  const reData = {
    myUserId: userInfo.value.id,
    searchContent: val,
  };
  const userInfoByUserNameOrUserAccountObj = await useAsyncData(
    "userInfoByUserNameOrUserAccount",
    reData
  );
  addFriendSearchResultList.value =
    userInfoByUserNameOrUserAccountObj.content.list;
};
const keyWordChange = debounce(fnkeyWordChange, 500);


//获取好友请求列表
const notificationListObj = ref([]);
// const getFriendReqList = async () => {
//   const reData = {
//     userId: userInfo.value.id,
//   };
//   const userFriendReqListObj = await useAsyncData("userFriendReqList", reData);
//   if (userFriendReqListObj.resultCode === "200") {
//     notificationListObj.value = userFriendReqListObj.content.data;
//   }
// };


//退出登录
// const logout = () => {
//   ElMessageBox.confirm(getI18nPath('confirmLogout'), getI18nPath('tip'), {
//     confirmButtonText: getI18nPath('confirm'),
//     cancelButtonText: getI18nPath('cancel'),
//     type: "warning",
//   })
//     .then((e) => {
//       logoutFunction();
//       chatStore.setLastSelectedThirdID(0)
//       setState({}, "selectedfriend");
//     })
//     .catch((e) => {
//       console.log(e);
//     });
// };
const unreadNum = computed(() => {
  return ref(chatStore.unreadNumber).value;
});
// 个人资料
const editProfileShow = ref(false);
const showCard = async (event, id,val) => {
  // 先从本地拿然后再去请求异步插入
  const userInfo = await getUserInfo();
  console.log(userInfo);
  chatStore.setUserInfoCard({
    show: val,
    x: event?.pageX || 0,
    y: event?.pageY || 0,
    userInfo: {
      isMe: userInfo.id == id ? true : false,
      ...userInfo,
      isFriend: false,
    },
  });
  api.downloadAvatar(`user-${id}`,userInfo.userHeadUrl)
  const userUserInfo = await useAsyncData("userUserInfo", { userId: id });
  const userInfoCardObj = {
    show: val,
    x: event?.pageX || 0,
    y: event?.pageY || 0,
    userInfo: {
      isMe: userInfo.id == id ? true : false,
      ...userUserInfo.content.data,
      isFriend: false,//自己不算好友
    },
  };
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.userInfo.userHeadUrl = userUserInfo.content.data?.userHeadUrl;
  newGlobal.userInfo.userNick = userUserInfo.content.data?.userNick;
  setState(newGlobal, "state");
  getUserInfoClick();
  chatStore.setUserInfoCard(userInfoCardObj);
};
// 处理点击其他地方隐藏menu
const setMsgShow = ref(false);
const menu = ref(null);
const handleClickOutside = (event) => {
  if (menu.value && !menu.value.contains(event.target)) {
    setMsgShow.value = false; // 点击菜单外部时关闭菜单
  }
};
onMounted(() => {
  document.addEventListener("click", handleClickOutside);
  
  // 监听来自设置窗口的退出登录请求
  ipcRenderer.on('execute-logout', () => {
    logoutFunction();
    chatStore.setLastSelectedThirdID(0);
    setState({}, "selectedfriend");
    setState(false, "sessionListFoldStatus");
  });
});
const getIconUrl = (activeIcon, inactiveIcon, index) => {
  if(navInd.value == index){
    return new URL(`../assets/images/${activeIcon}`, import.meta.url).href;
  }else{
    return new URL(`../assets/images/${inactiveIcon}`, import.meta.url).href;
  }
}
const getNoticeIconUrl = (activeIcon, inactiveIcon) => {
  if(showNoticeDrawer.value){
    return new URL(`../assets/images/${activeIcon}`, import.meta.url).href;
  }else{
    return new URL(`../assets/images/${inactiveIcon}`, import.meta.url).href;
  }
}
onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
  // 清理 IPC 监听器
  ipcRenderer.removeAllListeners('execute-logout');
});
</script>
<template>
  <div class="menu" ref="menuRef">
    <ul class="menu-list">
      <li @click="showCard($event, userInfo.id,true)">
        <CommonAvatarImage  class="img-head" :url="userInfo.userHeadUrl" :name='`user-${userInfo.id}`' />
      </li>
      <li>
        <div class="nav-item" :data-title="getI18nPath('chat') || '聊天'" @click="handleNavClick(1)">
          <img
            :src="getIconUrl('chaticon-chat.png', 'chaticon.png', 1)"
            alt="聊天"
            class="icon-nav"
          />
        </div>
        <i class="unread" v-if="unreadNum > 0">{{
          unreadNum <= 99 ? unreadNum : "···"
        }}</i>
      </li>
      <li>
        <div class="nav-item" :data-title="getI18nPath('contacts') || '通讯录'" @click="handleNavClick(2)">
          <img
            :src="getIconUrl('txl_click-chat.png', 'txl_click.png', 2)"
            alt="通讯录"
            class="icon-nav"
          />
          <span class="contacts-badge" v-if="friendReqNum > 0">{{ friendReqNum }}</span>
        </div>
      </li>
      <li>
        <div class="nav-item" :data-title="getI18nPath('favorites') || '收藏'" @click="handleNavClick(3)">
          <img
            :src="getIconUrl('collect-select.png', 'collect.png', 3)"
            alt="收藏"
            class="icon-nav"
          />
        </div>
      </li>
      <li>
        <div class="nav-item" :data-title="getI18nPath('community') || '社区'" @click="handleNavClick(4)">
          <img
            :src="getIconUrl('shequ.png', 'shequ.png', 4)"
            alt="社区"
            class="icon-nav icon-shequ"
          />
        </div>
      </li>
    </ul>
    <!-- 通知 -->
    <div class="notification-icon" @click.stop="openNoticeDrawer">
      <div class="nav-item" :data-title="getI18nPath('notification') || '通知'">
        <img
          src="../assets/images/notice.png"
          alt="通知"
        />
        <span class="notice-dot" v-if="hasUnreadNotice"></span>
      </div>
    </div>
    <!-- 局域网快传（LocalSend） -->
    <div class="localsend-icon" @click.stop="openLocalSend">
      <div class="nav-item" :data-title="'LocalSend'">
        <svg class="localsend-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#3988ff"
            d="M4 10.5a8 8 0 0 1 16 0v1a1.5 1.5 0 0 1-3 0v-1a5 5 0 0 0-10 0v1a1.5 1.5 0 0 1-3 0v-1Z"
          />
          <path
            fill="#3988ff"
            d="M7 14.5a5 5 0 0 1 10 0v1a1.5 1.5 0 0 1-3 0v-1a2 2 0 0 0-4 0v1a1.5 1.5 0 0 1-3 0v-1Z"
            opacity="0.8"
          />
          <path
            fill="#3988ff"
            d="M10 18.25a2 2 0 1 1 4 0V19a1.5 1.5 0 0 1-3 0v-.75Z"
            opacity="0.6"
          />
        </svg>
      </div>
    </div>
    <!-- 社区管理 -->
      <div class="community-management" @click="openCommunityManagement">
        <div class="nav-item" :data-title="getI18nPath('communityManagement') || '社区管理'">
          <img src="../assets/images/community-management.png" alt="社区管理" />
        </div>
      </div>
     <!-- 个人中心 -->
      <div class="personal-center" @click="openPersonManagement">
        <div class="nav-item" :data-title="getI18nPath('personalCenter') || '个人中心'">
          <img src="../assets/images/personal-center.png" alt="个人中心" />
        </div>
      </div>
      

    <div class="img-menu" ref="menu">
      <div class="nav-item" :data-title="getI18nPath('more') || '更多'" @click="setMsgShow = !setMsgShow">
        <img
          src="../assets/images/svg/menu.svg"
        />
        <span class="badge" v-if="friendReqNum > 0"></span>
      </div>
      <div class="menu-list-edit" v-if="setMsgShow">
        <div @click="handleSelect('1')">
          {{ getI18nPath('editProfile') }}
        </div>
        <!-- <div @click="handleSelect('3')" class="notifiBase">
         {{ getI18nPath('newFriend') }}
          <span class="notifiBaseNum" v-if="friendReqNum >0"></span>
        </div> -->
        <div @click="handleSelect('6')">
          {{ getI18nPath('set') }}
        </div>
      </div>
      <!-- 修改个人资料 -->
      <EditProfile
        v-if="editProfileShow"
        v-model:editProfileShow="editProfileShow"
        @getInfo="getUserInfoClick"
      ></EditProfile>
      <!-- 通知提醒 -->
      <notification-list
        v-if="innerDrawer"
        v-model:innerDrawer="innerDrawer"
        :notificationListObj="notificationListObj"
      ></notification-list>
      <!-- 设置 -->
      <setingUp  v-if="setUpModelShow"
      v-model:setUpModelShow="setUpModelShow"></setingUp>
    </div>
   
    <!-- 搜索并添加好友弹窗 -->
  </div>
</template>
<style scoped lang="less">
.menu {
  width: 64px;
  height: 100%;
  background-color: #e0e1e2;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  position: relative;
  flex-shrink: 0;
  app-region: drag;
  z-index: 10;
  .draggable-region {
    width: 100%;
    height: 50%;
    -webkit-app-region: drag;
    position: relative;
    z-index: 10;
  }
  .menu-list {
    app-region: no-drag;
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    position: absolute;
    top: 45px;
    left: 0;
    z-index: 2;
    li {
      margin-bottom: 12px;
      cursor: pointer;
      position: relative;
      .img-head {
        width: 36px;
        height: 36px;
        border-radius: 12px;
      }
      .icon-nav {
        width: 30px;
        height: 30px;
      }
      .icon-shequ{
        width: 26px;
        height: 26px;
      }
      .icon-nav2 {
        width: 36px;
        height: 36px;
      }
      .unread {
        position: absolute;
        top: 8px;
        right: 8px;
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
      .notice-dot {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: #ff0000;
        transform: translate(50%, -50%);
      }
      .contacts-badge {
        position: absolute;
        top: 4px;
        right: 4px;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 8px;
        background-color: #ff4d4f;
        color: #fff;
        font-size: 11px;
        font-weight: 500;
        line-height: 16px;
        text-align: center;
        transform: translate(50%, -50%);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
      }
    }
  }
  .notification-icon {
    position: absolute;
    bottom: 180px;
    z-index: 2;
    width: 40px;
    height: 40px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    app-region: no-drag;
    .nav-item {
      width: 100%;
      height: 100%;
      padding: 2px;
      border-radius: 8px;
      box-sizing: border-box;
      position: relative;
    }
    img {
      width: 32px;
      height: 32px;
      object-fit: contain;
    }
    .notice-dot {
      position: absolute;
      top: 2px;
      right: 2px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background-color: #ff0000;
    }
  }

  .localsend-icon {
    position: absolute;
    bottom: 230px;
    z-index: 2;
    width: 40px;
    height: 40px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    app-region: no-drag;

    .nav-item {
      width: 100%;
      height: 100%;
      padding: 6px;
      border-radius: 10px;
      box-sizing: border-box;
      background: #fff;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    &:hover .nav-item {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
    }

    .localsend-svg {
      width: 26px;
      height: 26px;
    }
  }
  .community-management {
    position: absolute;
    bottom: 132px;
    z-index: 2;
    width: 40px;
    height: 40px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    app-region: no-drag;
    .nav-item {
      width: 100%;
      height: 100%;
      padding: 2px;
      border-radius: 8px;
      box-sizing: border-box;
    }
    img {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }
  }
  .personal-center {
    position: absolute;
    bottom: 84px;
    z-index: 2;
    width: 40px;
    height: 40px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    app-region: no-drag;
   
    .nav-item {
      width: 100%;
      height: 100%;
      padding: 2px;
      border-radius: 10px;
      box-sizing: border-box;
    }
    img {
      width: 34px;
      height: 34px;
      object-fit: contain;
    }
  }
  .img-menu {
    app-region: no-drag;
    width: 44px;
    height: 44px;
    position: absolute;
    bottom: 32px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    .nav-item {
      width: 100%;
      height: 100%;
      padding: 4px;
      border-radius: 10px;
      box-sizing: border-box;
    }
    img {
      width: 24px;
      height: 24px;
      object-fit: contain;
    }
    .badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 8px;
      height: 8px;
      background-color: #ff0000;
      border-radius: 50%;
      position: absolute;
      top: 6px;
      right: 6px;
    }
    .menu-list-edit {
      position: absolute;
      left: 140%;
      min-width: 110px;
      bottom: 20px;
      background: #fff;
      border-radius:8px;
      padding: 10px;
      box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
      div {
        display: flex;
        height: 40px;
        // line-height: 40px;
        align-items: center;
        // line-height: 30px;
        align-items: center;
        justify-content: flex-start;
        padding: 0 10px;
        color: #000;
        // margin-bottom: 20px;
        font-size: calc(var(--global-font-size) * 0.875);
      }
      div:hover {
        background: #3d8af5;
        // margin: 0 10px;
        border-radius: 4px;
        color: #fff;
      }
    }
  }
  .menu-drawer {
    .userinfo {
      border-bottom: 1px solid rgba(0, 0, 0, 0.1);
      padding: 16px;
      .img-head {
        width: 60px;
        height: 60px;
        border-radius: 50%;
      }
      .username {
        color: #171717;
        font-weight: 600;
        font-size: calc(var(--global-font-size) * 0.9375);
        margin-top: 16px;
        white-space: pre-wrap;
        overflow-wrap: break-word; /* 强制长单词换行 */
        line-height: 1.5;
      }
    }
    .badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      font-size: calc(var(--global-font-size) * 0.75);
      font-weight: 600;
      background: #ff0000;
      color: #fff;
      border-radius: 50%;
      text-align: center;
      line-height: 18px;
      margin-left: 5px;
    }
  }
  .add-friend-dialog {
    .addFriend-search {
      margin-bottom: 16px;
    }
    .add-friend-list {
      width: 100%;
      height: 240px;
      overflow-y: scroll;
      li {
        display: flex;
        align-items: center;
        // justify-content: space-between;
        margin-bottom: 10px;
        .img-head {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          margin-right: 10px;
          flex: 0 0 auto;
        }
        div {
          display: flex;
          flex: 1;
          flex-direction: column;
          align-items: flex-start;
          justify-content: space-around;
          width: 240px;
          height: 50px;
          .username {
            font-size: calc(var(--global-font-size) * 0.875);
            font-weight: 600;
            color: #000;
          }
          .userdesc {
            width: 100%;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #999;
            text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
            white-space: nowrap; /*让文字不换行*/
            overflow: hidden; /*超出要隐藏*/
          }
        }
      }
    }
  }
  .notification-btn {
    margin-left: auto;
    flex: 0 0 auto;
  }
}
:deep(.el-drawer__body) {
  padding: 0 !important;
}
.notifiBase {
  position: relative;
  .notifiBaseNum {
    width: 8px;
    height: 8px;
    background-color: #ff0000;
    border-radius: 50%;
    position: absolute;
    top: 10px;
    right: 15px;
  }
}

/* Sidebar hover background + tooltip */
.nav-item {
  position: relative;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  padding: 4px; /* give inner space so background looks larger */
}
.nav-item img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.nav-item:hover {
  background: rgba(0,0,0,0.05); /* bluish hover like messaging app */
}
.nav-item::after {
  content: attr(data-title);
  position: absolute;
  left: 56px;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0,0,0,0.85);
  color: #fff;
  padding: 8px 10px;
  border-radius: 6px;
  white-space: nowrap;
  font-size: 13px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.06s ease, transform 0.06s ease;
  transform-origin: left center;
  z-index: 9999;
}
.nav-item:hover::after {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}
</style>
