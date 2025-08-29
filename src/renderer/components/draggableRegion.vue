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

// 检测是否为Windows系统
const isWindows = ref(navigator.platform.indexOf('Win') !== -1);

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
  chatStore.setNavInd(ind);
  chatStore.getChaList({ thirdID: nowSession.value.thirdID, isFirst: true });
  chatStore.clearUnreadInfo(nowSession.value.thirdID);
  if (ind == 2) {
    getFriendListAndGroupList();
    setState({}, "selectedfriend");
  }
  _stat.push("toggleNav",ind);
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

const friendReqNum = computed(() => {
  return ref(chatStore.friendRequestNum).value;
});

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
      getFriendReqList();
      innerDrawer.value = true;
      chatStore.setFriendRequestNum(0);
      break;
    case "4":
      //关于我们
      aboutUsModelShow.value = true;
      break;
    case "5":
      //退出登录
      logout();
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

//搜索并添加好友
const addFriendDialogTableVisible = ref(false); //搜索好友对话框
const sendAddFriendDialogTableVisible = ref(false); //发送添加好友对话框
const keyWord = ref(""); //搜索好友的关键词
const greetWord = ref(""); //添加好友时给好友发送的问候语
const notesWord = ref(""); //添加好友时给好友设置的备注
const addFriendSearchResultList = ref([]); //搜索结果list
const friendUserId = ref(-99);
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

const addFriend = async () => {
  if (friendUserId.value == -99) {
    cancelAddFriend();
    return false;
  }
  const reData = {
    userId: userInfo.value.id,
    friendUserId: friendUserId.value,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    $message.success(getI18nPath('sendSuccess'));
    cancelAddFriend();
  } else {
    $message.error(userAddFriendObj.resultDesc);
  }
};

// 取消添加好友弹窗
const cancelAddFriend = () => {
  sendAddFriendDialogTableVisible.value = false;
  greetWord.value = "";
  notesWord.value = "";
  addFriendDialogTableVisible.value = false;
  addFriendSearchResultList.value = [];
};

//获取好友请求列表
const notificationListObj = ref([]);
const getFriendReqList = async () => {
  const reData = {
    userId: userInfo.value.id,
  };
  const userFriendReqListObj = await useAsyncData("userFriendReqList", reData);
  if (userFriendReqListObj.resultCode === "200") {
    notificationListObj.value = userFriendReqListObj.content.data;
  }
};
//退出登录
const logout = () => {
  ElMessageBox.confirm(getI18nPath('confirmLogout'), getI18nPath('tip'), {
    confirmButtonText: getI18nPath('confirm'),
    cancelButtonText: getI18nPath('cancel'),
    type: "warning",
  })
    .then((e) => {
      logoutFunction();
      chatStore.setLastSelectedThirdID(0)
      setState({}, "selectedfriend");
    })
    .catch((e) => {
      console.log(e);
    });
};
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
      isFriend: true,
      isMe: userInfo.id == id ? true : false,
      ...userInfo,
    },
  });
  api.downloadAvatar(`user-${id}`,userInfo.userHeadUrl)
  const userUserInfo = await useAsyncData("userUserInfo", { userId: id });
  const userInfoCardObj = {
    show: val,
    x: event?.pageX || 0,
    y: event?.pageY || 0,
    userInfo: {
      isFriend: true,
      isMe: userInfo.id == id ? true : false,
      ...userUserInfo.content.data,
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

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
  // 清理 IPC 监听器
  ipcRenderer.removeAllListeners('execute-logout');
});

// Windows窗口控制方法
const minimizeWindow = () => {
  if (window.api && window.api.windowMinimize) {
    window.api.windowMinimize();
  }
};

const maximizeWindow = () => {
  if (window.api && window.api.windowMaximize) {
    window.api.windowMaximize();
  }
};

const closeWindow = () => {
  if (window.api && window.api.windowClose) {
    window.api.windowClose();
  }
};
</script>
<template>
  <!-- Windows专用标题栏 -->
  <div v-if="isWindows" class="windows-title-bar">
    <div class="title-bar-left">
      <span class="app-title">SimiTalk</span>
    </div>
    <div class="title-bar-right">
      <button class="title-bar-btn minimize-btn" @click="minimizeWindow">
        <span>─</span>
      </button>
      <button class="title-bar-btn maximize-btn" @click="maximizeWindow">
        <span>□</span>
      </button>
      <button class="title-bar-btn close-btn" @click="closeWindow">
        <span>×</span>
      </button>
    </div>
  </div>
  
  <div class="menu" ref="menuRef">
    <ul class="menu-list">
      <li @click="showCard($event, userInfo.id,true)">
        <CommonAvatarImage  class="img-head" :url="userInfo.userHeadUrl" :name='`user-${userInfo.id}`' />
      </li>
      <li>
        <img
          v-if="navInd === 1"
          src="../assets/images/chaticon-chat.png"
          alt=""
          class="icon-nav"
          @click="jumpUnreadSession"
        />
        <img
          v-else
          src="../assets/images/chaticon.png"
          alt=""
          class="icon-nav"
          @click="toggleNav(1)"
        />
        <i class="unread" v-if="unreadNum > 0">{{
          unreadNum <= 99 ? unreadNum : "..."
        }}</i>
      </li>
      <li>
        <img
          v-if="navInd === 2"
          src="../assets/images/txl_click-chat.png"
          alt=""
          class="icon-nav"
        />
        <img
          v-else
          src="../assets/images/txl_click.png"
          alt=""
          class="icon-nav"
          @click="toggleNav(2)"
        />
      </li>
    </ul>
    <div class="img-menu" ref="menu">
      <img
        src="../assets/images/svg/menu.svg"
        @click="setMsgShow = !setMsgShow"
      />

      <span class="badge" v-if="friendReqNum > 0"></span>
      <div class="menu-list-edit" v-if="setMsgShow">
        <div @click="handleSelect('1')">
          <el-icon><DocumentCopy /></el-icon>{{ getI18nPath('editProfile') }}
        </div>
        <div @click="handleSelect('3')" class="notifiBase">
          <el-icon><Bell /> </el-icon>{{ getI18nPath('newFriend') }}
          <!-- {{friendReqNum > 99 ? "99+" : friendReqNum}} -->
          <span class="notifiBaseNum" v-if="friendReqNum > 0"></span>
        </div>
        <!-- <div @click="handleSelect('4')">
          <el-icon><HomeFilled /></el-icon>
          {{ getI18nPath('aboutSimi') }}
        </div> -->
        <!-- <div @click="handleSelect('5')">
          <el-icon><SwitchButton /></el-icon>退出登录
        </div> -->
        <div @click="handleSelect('6')">
          <el-icon><Tools /></el-icon>{{ getI18nPath('set') }}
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
      <!-- 关于我们 -->
      <!-- <aboutUsModel
        v-if="aboutUsModelShow"
        v-model:aboutUsModelShow="aboutUsModelShow"
      /> -->
      <!-- 设置 -->
      <setingUp  v-if="setUpModelShow"
      v-model:setUpModelShow="setUpModelShow"></setingUp>
    </div>

    <!-- 菜单组件 -->
    <!-- <el-drawer
      v-model="drawer"
      direction="ltr"
      :with-header="false"
      class="menu-drawer"
    >
      <template #default>
        <div class="menu-box">
          <div class="userinfo">
            <el-image
              class="img-head"
              :src="userInfo.userHeadUrl"
              fit="cover"
            />
            <p class="username">{{ userInfo.userNick }}</p>
          </div>
          <el-menu @select="handleSelect" active-text-color="#303133">
            <el-menu-item index="1">
              <el-icon><DocumentCopy /></el-icon>
              <span>编辑个人资料</span>
            </el-menu-item>
            <el-menu-item index="3">
              <el-icon><Bell /></el-icon>
              <span>通知提醒</span>
              <span class="badge" v-if="friendReqNum > 0">{{
                friendReqNum > 99 ? "99+" : friendReqNum
              }}</span>
            </el-menu-item>
            <el-menu-item index="5">
              <el-icon><SwitchButton /></el-icon>
              <span>退出登录</span>
            </el-menu-item>
          </el-menu>
          <el-drawer
            size="70%"
            v-if="innerDrawer"
            title="通知提醒"
            :append-to-body="true"
            class="notification-drawer"
          >
            <template #default>
              <notification-list 
                :notificationListObj="notificationListObj"
              ></notification-list>
            </template>
          </el-drawer>
        </div>
      </template>
      <template #footer>
        <span>version:{{ version }}beta</span>
      </template>
    </el-drawer> -->

    <!-- 菜单组件 -->

    <!-- 搜索并添加好友弹窗 -->
    <!-- <el-dialog
      class="add-friend-dialog"
      style="border-radius: 20px;width: 35%;"
      v-model="addFriendDialogTableVisible"
      title="搜索并添加好友"
      @close="cancelAddFriend"
    >
      <el-input
        v-model="keyWord"
        class="addFriend-search"
        placeholder="请输入关键字"
        prefix-icon="Search"
        @input="keyWordChange"
      ></el-input>
      <ul class="add-friend-list">
        <li v-for="item in addFriendSearchResultList">
          <el-image class="img-head" :src="item.userHeadUrl" fit="cover" />
          <div>
            <p class="username">{{ item.userNick }}</p>
            <el-tooltip
              :content="item.userSign"
              placement="bottom"
              effect="light"
              v-if="item.userSign"
            >
              <p class="userdesc">{{ item.userSign }}</p>
            </el-tooltip>
          </div>
          <el-button
            type="success"
            round
            class="notification-btn"
            @click="
              (sendAddFriendDialogTableVisible = true),
                (friendUserId = item.userId)
            "
            >+ 添加好友</el-button
          >
        </li>
      </ul>
      <el-dialog
        v-model="sendAddFriendDialogTableVisible"
        title="发送好友申请信息"
        append-to-body
        align-center
		    style="width: 30%;"
      >
        <el-space direction="vertical" alignment="start">
          <el-input v-model="greetWord" placeholder="跟新朋友打个招呼吧！">
            <template #prepend>问候</template>
          </el-input>
          <el-input v-model="notesWord" placeholder="设置好友备注">
            <template #prepend>备注</template>
          </el-input>
        </el-space>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="cancelAddFriend">取消</el-button>
            <el-button type="primary" @click="addFriend"> 发送 </el-button>
          </div>
        </template>
      </el-dialog>
    </el-dialog> -->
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
  app-region: drag;
  .draggable-region {
    width: 100%;
    height: 50%;
    -webkit-app-region: drag;
    position: relative;
    z-index: 1;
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
      margin-bottom: 24px;
      cursor: pointer;
      position: relative;
      .img-head {
        width: 36px;
        height: 36px;
        border-radius: 12px;
      }
      .icon-nav {
        width: 32px;
        height: 32px;
      }
      .unread {
        position: absolute;
        top: 4px;
        right: 4px;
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
  }
  .img-menu {
    app-region: no-drag;
    width: 26px;
    height: 26px;
    position: absolute;
    bottom: 32px;
    // left: 19px;
    z-index: 2;
    align-items: normal;
    cursor: pointer;
    
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 8px;
      height: 8px;
      // font-size: 12px;
      // font-weight: 600;
      // color: #fff;
      background-color: #ff0000;
      border-radius: 50%;
      // text-align: center;
      // line-height: 18px;
      // margin-left: 5px;
      position: absolute;
      top: 2px;
      right: -2px;
    }
    .menu-list-edit {
      position: absolute;
      left: 160%;
      min-width: 155px;
      bottom: 20px;
      background: #e0e1e2;
      border-radius: 0 8px 8px 0;
      div {
        display: flex;
        height: 50px;
        align-items: center;
        padding-right: 10px;
        line-height: 30px;
        // margin-bottom: 20px;
        font-size: calc(var(--global-font-size) * 0.875);
        .el-icon {
          margin-right: 5px;
          padding-left: 10px;
        }
      }
      div:hover {
        background: #dedede;
        border-radius: 0 8px 8px 0;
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

/* Windows标题栏样式 */
.windows-title-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  z-index: 9999;
  -webkit-app-region: drag;
  user-select: none;
}

.title-bar-left {
  display: flex;
  align-items: center;
}

.app-title {
  color: white;
  font-size: 14px;
  font-weight: 500;
}

.title-bar-right {
  display: flex;
  align-items: center;
  -webkit-app-region: no-drag;
}

.title-bar-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: white;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: rgba(255, 255, 255, 0.1);
  }
  
  &:active {
    background-color: rgba(255, 255, 255, 0.2);
  }
}

.close-btn:hover {
  background-color: #e81123 !important;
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
    top: 14px;
    right: 28px;
  }
}
</style>
