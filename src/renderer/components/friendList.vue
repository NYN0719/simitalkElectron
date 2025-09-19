<script setup>
import { ref, computed, watch, onMounted, nextTick } from "vue";
import { useAsyncData, shengWangGetToken } from "@/api";
import { setState, getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import CommonAvatarImage from "./commonAvatarImage.vue";
const chatStore = useChatStore();

import addFriend from "./addFriend.vue";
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
import {
  ArrowDown,
  ArrowRight,
  Edit,
  MoreFilled,
  User,
} from "@element-plus/icons-vue";
import UserMenuDropdown from "./userMenuDropdown.vue";
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;

const GROUPTITLEMAP = {
  isMaster: getI18nPath("haveGroupList"),
  isDeputyMaster: getI18nPath("mangeGroupList"),
  isUser: getI18nPath("joinGroupList"),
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
const initFriendList = async () => {
  const fiendListObj = await window.api.getFriendListOriginal();
  const groupListObj = await window.api.getGroupListOriginal();
  const selectedfriendObj = await getState("selectedfriend");
  if (fiendListObj && fiendListObj.length > 0) {
    friendList.value = fiendListObj;
  }
  if (groupListObj && groupListObj.length > 0) {
    groupList.value = groupListObj;
  }
  if (selectedfriendObj && (selectedfriendObj.userId || selectedfriendObj.id)) {
    selectedfriend.value = selectedfriendObj;
  }
};
initFriendList();
const selectFriend = async (item) => {
  if (item.notActive == 1) {
    createMessage(getI18nPath("noRegistered"));
    return;
  }
  const obj = JSON.parse(JSON.stringify(item));
  // if (obj.id) {
  //   const global = await getState();
  //   const reData = {
  //     userId: global.userInfo.id,
  //     groupId: obj.id,
  //     orderName: 4,
  //   };
  //   const groupGetGroupUserByOrderObj = await useAsyncData(
  //     "groupGetGroupUserByOrder",
  //     reData
  //   );
  //   obj.groupUser = groupGetGroupUserByOrderObj?.content.data;
  // }
  selectedfriend.value = item;
  setState(obj, "selectedfriend");
};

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
//更新好友备注
const updateFriendMarkName = async () => {
  const global = await getState();
  const reData = {
    userId: global.userInfo.id,
    friendUserId: selectedfriend.value.userId,
    friendMarkName: selectedfriend.value.markName,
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
  const updatedSelectedFriend = {
    ...selectedfriend.value,
    markName: selectedfriend.value.markName, // 更新备注名称
  };
  setState(updatedSelectedFriend, "selectedfriend"); // 存储更新后的 selectedfriend
  sessionList.value.forEach((ele) => {
    if (selectedfriend.value.userId == ele.thirdID) {
      ele.sessionName = selectedfriend.value.markName;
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
const addFriendShow = ref(false);
function addFriendClick() {
  addFriendShow.value = true;
}
const GROUP_COLLAPSE_KEY = "groupCollapseState";

// 初始化 groupCollapse
const getDefaultGroupCollapse = () => {
  const obj = { friend: true };
  groupListData.value.forEach((item) => {
    obj[item.title] = true;
  });
  return obj;
};
const groupCollapse = ref(
  (() => {
    const local = localStorage.getItem(GROUP_COLLAPSE_KEY);
    if (local) return JSON.parse(local);
    return getDefaultGroupCollapse();
  })()
);

// 只补充新分组，不覆盖已有状态
watch(
  groupListData,
  (newVal) => {
    let changed = false;
    newVal.forEach((item) => {
      if (!(item.title in groupCollapse.value)) {
        groupCollapse.value[item.title] = true;
        changed = true;
      }
    });
    if (changed) {
      localStorage.setItem(
        GROUP_COLLAPSE_KEY,
        JSON.stringify(groupCollapse.value)
      );
    }
  },
  { immediate: true }
);

// 用户主动折叠/展开时，依然持久化
watch(
  groupCollapse,
  (val) => {
    localStorage.setItem(GROUP_COLLAPSE_KEY, JSON.stringify(val));
  },
  { deep: true }
);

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

function toggleFriendMenu() {
  showFriendMenu.value = !showFriendMenu.value;
}

function handleFriendRecommend() {
  console.log("推荐名片给朋友");
  // TODO: 实现推荐功能
}

function handleFriendReport() {
  console.log("举报");
  // TODO: 实现举报功能
}

function handleFriendBlacklist() {
  console.log("加入黑名单");
  // TODO: 实现黑名单功能
}

function handleFriendDelete() {
  console.log("删除联系人");
  // TODO: 实现删除功能
}

function closeFriendMenu() {
  showFriendMenu.value = false;
}
function openAddressBook() {
  ipcRenderer.send('open-address-book');
}
</script>
<template>
  <div class="friendList">
    <div class="list-box" :style="{ width: `${sidebarWidth}px` }">
      <ul class="friend-list">
        <div class="sidebar-top">
          <SearchComponent />
          <div class="addFriend" @click="addFriendClick">
            <img src="../assets/images/addfriend.png" alt="" />
          </div>
        </div>
        <addFriend
          v-if="addFriendShow"
          v-model:addFriendShow="addFriendShow"
        ></addFriend>
        <!-- 通讯录管理 -->
        <div class="address-book-btn" @click="openAddressBook">
          <img src="../assets/images/addressBook/address.png" alt="">
          <span>通讯录管理</span>
        </div>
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
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  style="border-radius: 12px"
                  :url="data.groupHeadUrl"
                  :name="`group-${data.id}`"
                />
              </div>
              <p class="nick-name">{{ data.groupName }}</p>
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
            <span class="grouplength">{{
              filteredData.reduce((sum, group) => sum + group.data.length, 0)
            }}</span>
          </p>
          <div v-show="groupCollapse.friend">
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
                <p class="nick-name">{{ data.markName || data.userNick }}</p>
                <div class="notActive" v-if="data.notActive == 1">
                  {{ getI18nPath("notActive") }}
                </div>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </div>
    <div class="drag-bar" :style="{ width: `${dragBarwidth}px` }">
      <div @mousedown="startDrag" @touchstart="startDrag"></div>
    </div>
    <div
      class="friend-detail"
      :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }"
    >
      <div class="friend-box" v-if="selectedfriend.userId">
        <ul class="friend-info-list">
          <li>
            <CommonAvatarImage
              class="img-info-header"
              :url="selectedfriend.userHeadUrl"
              :name="`user-${selectedfriend.userId}`"
            />
            <div class="friend-info-box">
              <div class="friend-info-box-top">
                <p class="friend-info-markName">
                  {{ selectedfriend.markName || selectedfriend.userNick }}
                </p>
                <div class="friend-menu-btn" @click="toggleFriendMenu" @click.stop>
                  <el-icon><MoreFilled /></el-icon>
                  <UserMenuDropdown
                    :visible="showFriendMenu"
                    :userId="Number(selectedfriend?.userId)"
                    @close="closeFriendMenu"
                  />
                </div>
              </div>
              <p class="friend-info-text">
                {{ `${getI18nPath("name")} ${selectedfriend.userNick}` }}
              </p>
              <p class="friend-info-text">
                {{ `${getI18nPath("cid")} ${selectedfriend.userName}` }}
                <el-icon
                  @click="copyOrderNumber(selectedfriend.userName)"
                  style="cursor: pointer"
                  ><CopyDocument
                /></el-icon>
              </p>
              <p class="friend-info-text" v-if="selectedfriend.userSign">
                {{ `${getI18nPath("sign")} ${selectedfriend.userSign}` }}
              </p>
            </div>
          </li>
          <li
            style="align-items: center"
            @click="!inputMarkName && (inputMarkName = true)"
            :style="{ cursor: inputMarkName ? 'default' : 'pointer' }"
          >
            <p class="friend-info-title">{{ getI18nPath("remark") }}</p>
            <el-input
              v-model="selectedfriend.markName"
              :placeholder="getI18nPath('inputRemark')"
              class="remark-input"
              v-if="inputMarkName"
              @blur="updateFriendMarkName"
              @input="handleInput"
              ref="markNameInputRef"
              @click.stop
            />
            <p class="friend-info-value" v-else>
              <span v-if="selectedfriend.markName">{{
                selectedfriend.markName
              }}</span>
              <span class="mark" v-else>{{ selectedfriend.userNick }}</span>
            </p>
            <el-icon
              size="16"
              v-show="!inputMarkName"
              style="margin-left: auto; cursor: pointer"
              ><Edit
            /></el-icon>
            <div
              class="updateBtn"
              @mousedown.prevent="updateFriendMarkName"
              v-show="inputMarkName"
              @click.stop
            >
              {{ getI18nPath("save") }}
            </div>
          </li>

          <!-- 产品说先不展示 -->
          <!-- <li>
            <p class="friend-info-title">共同群聊</p>
            <p class="friend-info-value">0个</p>
          </li> -->
        </ul>
        <ul class="friend-operating-list">
          <li @click="sendMsg(0)">
            <img
              src="../assets/images/xiaoxi.png"
              alt=""
              class="icon-operating"
            />
            <p>{{ getI18nPath("sendMsg") }}</p>
          </li>
          <!-- <li @click="startVoiceCall">
            <img
              src="../assets/images/svg/call.svg"
              alt=""
              class="icon-operating"
            />
            <p>{{ getI18nPath('startVoiceCall') }}</p>
          </li> -->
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
      <div class="group-box" v-if="selectedfriend.id">
        <CommonAvatarImage
          class="img-header"
          :url="selectedfriend.groupHeadUrl"
          :name="`group-${selectedfriend.id}`"
        />
        <p class="group-name">
          {{ `${selectedfriend.groupName}` }}
        </p>
        <p class="group-send-btn" @click="sendMsg(1)">
          {{ getI18nPath("joinGroup") }}
        </p>
        <!-- <p class="group-del">删除并退出群聊</p> -->
      </div>
    </div>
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
    border-radius:8px;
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
  .list-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    // max-width: 320px;
    height: 100%;
    background-color: #f7f7f7;
    overflow-y: scroll;
    .friend-list {
      width: 100%;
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
          justify-content: space-between;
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
            width: 65%;
            font-size: var(--global-font-size);
            color: #1a1a1a;
            margin-left: 5px;
            text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
            white-space: nowrap; /*让文字不换行*/
            overflow: hidden; /*超出要隐藏*/
            padding-bottom: 2px;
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
  }
  .drag-bar {
    width: 1px;
    height: 100%;
    background-color: #e0e0e0;
    position: relative;
    // app-region: drag;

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
        right: 20px;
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
          .img-info-header {
            width: 65px;
            height: 65px;
            border-radius: 16px;
            flex-shrink: 0;
            object-fit: cover;
          }
          .friend-info-box {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: flex-start;
            margin-left: 20px;
            width: 100%;
            .friend-info-box-top {
              display: flex;
              align-items: center;
              justify-content: space-between;
              width: 100%;
            }
            .friend-info-markName {
              font-weight: 600;
              font-size: calc(var(--global-font-size) * 1.0625);
              color: #1a1a1a;
              margin: 8px 0;
            }
            .friend-info-text {
              font-size: calc(var(--global-font-size) * 0.8125);
              color: #7f7f7f;
              margin-bottom: 6px;
              white-space: normal;
              line-height: 1.5;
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
            .mark {
              font-size: calc(var(--global-font-size) * 0.9375);
              color: #bababa;
            }
          }
          .updateBtn {
            color: #3d8af5;
            cursor: pointer;
            margin-left: 15px;
          }
        }
      }
      .friend-operating-list {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-around;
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
        margin-bottom: 100px;
        white-space: normal;
        line-height: 1.5;
        padding: 0 50px;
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
}
</style>
