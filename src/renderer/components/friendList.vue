<script setup>
import { ref, computed } from "vue";
import { useAsyncData, shengWangGetToken } from "@/api";
import { setState, getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import CommonAvatarImage from "./commonAvatarImage.vue"
const chatStore = useChatStore();
import { ElMessage } from "element-plus";
import { initAgora } from "@/common/utils/basicEngagement";
import addFriend from "./addFriend.vue";
import useNowSession from "@/hook/useNowSeesion";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents";

const { ipcRenderer } = window.electron;
const { getNowSessionItem } = useNowSession();
const GROUPTITLEMAP = {
  isMaster: "我拥有的群",
  isDeputyMaster: "我管理的群",
  isUser: "我加入的群",
};
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const sessionList = computed(() => {
  return ref(chatStore.sessionList).value;
});
const inputMarkName = ref(false);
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

//好友列表
const friendList = ref([]);
//群列表
const groupList = ref([]);
//被选中好友、群
const selectedfriend = ref({});
const initFriendList = async () => {
  const fiendListObj = await getState("fiendList");
  const groupListObj = await getState("groupList");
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
  const existingSession = sessionList.value.some(
    (session) => session.thirdID === thirdID
  );
  const data = await getNowSessionItem(thirdID);
  let sessionItem = {};
  if (data && data.length > 0) {
    sessionItem = {
      ...data[0],
      // isTop: data.isTop,
      sessionTime: existingSession ? data[0].sessionTime : new Date().getTime(),
      unreadNum: 0,
    };
  } else {
    sessionItem = {
      thirdID: thirdID,
      thirdType: chartType,
      sessionPic:
        chartType === 0
          ? selectedfriend.value.userHeadUrl
          : selectedfriend.value.groupHeadUrl,
      sessionName:
        chartType === 0
          ? selectedfriend.value.markName || selectedfriend.value.userNick
          : selectedfriend.value.groupName,
      // isTop: data.isTop,
      sessionContent: "",
      sessionTime: existingSession ? data[0].sessionTime : new Date().getTime(),
      unreadNum: 0,
      show: 0,
      disturbSetting: nowSession.value.disturbSetting,
    };
  }
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.setNavInd(1);
  //当前会话
  if (chartType === 1) {
    const groupList = await getState("groupList");
    const nowGroup = groupList
      .flatMap((group) => group.data)
      .find((item) => item.id === thirdID);
    chatStore.setNowGroup(nowGroup);
    sessionItem.sessionName = nowGroup.groupName;
  }

  // chatStore.getChaList({ thirdID });
  // chatStore.chatList = [];
  sessionList.value.forEach((ele) => {
    if (selectedfriend.value.userId == ele.thirdID) {
      ele.sessionName = selectedfriend.value.groupName;
    }
  });
  updateSessionobj(sessionItem);
  chatStore.getChaList({ thirdID, isFirst: true });
  chatStore.setLastSelectedThirdID(thirdID);
};
const currentLength = ref(null); //输入的群名称长度
const handleInput = (val) => {
  currentLength.value = calculateEffectiveLength(val);
  // 检查输入的有效性
  if (currentLength.value > 20) {
    ElMessage.error("总计不能超过20个字符");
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
  setState(userFiendListObj.content.data, "fiendList");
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
    ElMessage({
      type: "success",
      message: "复制成功",
    });
  });
}
const voiceCall = async (type) => {
  const userInfo = await getUserInfo();
  const channel = `simi${userInfo.id}-${selectedfriend.value.userId}`;
  //获取音视频通话token
  const reData = {
    uid: userInfo.id,
    channelName: channel,
    role: 1,
  };
  const shengWangGetTokenObj = await shengWangGetToken(reData);
  if (shengWangGetTokenObj.code === "200") {
    const data = {
      token: shengWangGetTokenObj.token,
      channel: channel,
      uid: userInfo.id,
    };
    initAgora(data);
  } else {
    $message.error("获取音视频通话token失败！");
  }
};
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
</script>
<template>
  <div class="friendList">
    <div class="list-box" :style="{ width: `${sidebarWidth}px` }">
      <ul class="friend-list">
        <div class="sidebar-top">
          <el-input
            v-model="searchText"
            class="sidebar-top-search"
            placeholder="搜索"
          >
            <template #prefix>
              <el-icon class="el-input__icon"><search /></el-icon>
            </template>
          </el-input>
          <div class="addFriend" @click="addFriendClick">
            <img src="../assets/images/addfriend.png" alt="" />
          </div>
        </div>
        <addFriend
          v-if="addFriendShow"
          v-model:addFriendShow="addFriendShow"
        ></addFriend>
        <li v-for="item in groupListData" :key="item.title">
          <p class="list-title" v-if="item.data.length > 0">
            {{ GROUPTITLEMAP[item.title] }}
          </p>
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
        </li>
        <li v-for="item in filteredData" :key="item.friendNickLetter">
          <p class="list-title">{{ item.friendNickLetter }}</p>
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
                :name="`friend-${data.userId}`"
              />
            </div>
            <p class="nick-name">{{ data.markName || data.userNick }}</p>
          </div>
        </li>
      </ul>
    </div>
    <div
      class="drag-bar"
      @mousedown="startDrag"
      @touchstart="startDrag"
      :style="{ width: `${dragBarwidth}px` }"
    ></div>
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
              :name="`friend-${selectedfriend.userId}`"
            />
            <div class="friend-info-box">
              <p class="friend-info-markName">
                {{ selectedfriend.markName || selectedfriend.userNick }}
              </p>
              <p class="friend-info-text">
                {{ `昵称：${selectedfriend.userNick}` }}
              </p>
              <p class="friend-info-text">
                {{ `CID：${selectedfriend.userName}` }}
                <el-icon
                  @click="copyOrderNumber(selectedfriend.userName)"
                  style="cursor: pointer"
                  ><CopyDocument
                /></el-icon>
              </p>
              <p class="friend-info-text" v-if="selectedfriend.userSign">
                {{ `个性签名：${selectedfriend.userSign}` }}
              </p>
            </div>
          </li>
          <li style="align-items: center">
            <p class="friend-info-title">备注</p>
            <el-input
              v-model="selectedfriend.markName"
              placeholder="请输入备注"
              class="remark-input"
              v-if="inputMarkName"
              @blur="updateFriendMarkName"
              @input="handleInput"
            />
            <p class="friend-info-value" v-else @dblclick="toggleMarkNameInput">
              <span v-if="selectedfriend.markName">{{
                selectedfriend.markName
              }}</span>
              <span class="mark" v-else>添加备注名</span>
            </p>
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
            <p>发消息</p>
          </li>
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
        <p class="group-send-btn" @click="sendMsg(1)">进入群聊</p>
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
    max-width: 320px;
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
          font-size: 14px;
          color: #252525;
          padding: 20px 0 0 10px;
          box-sizing: border-box;
        }
        .friend-list-box {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          width: 100%;
          padding: 10px;
          box-sizing: border-box;
          .header-box {
            display: flex;
            flex-wrap: wrap;
            width: 36px;
            height: 36px;
            .header {
              width: 36px;
              height: 36px;
            }
          }
          .nick-name {
            width: calc(100% - 41px);
            font-size: 16px;
            color: #1a1a1a;
            margin-left: 5px;
            text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
            white-space: nowrap; /*让文字不换行*/
            overflow: hidden; /*超出要隐藏*/
            padding-bottom: 2px;
          }
        }
        .friend-list-box:hover {
          background-color: rgb(230, 229, 228);
        }
        .friend-list-box-act {
          background-color: rgb(196, 196, 196);
        }
        .friend-list-box-act:hover {
          background-color: rgb(196, 196, 196);
        }
      }
    }
  }
  .drag-bar {
    width: 1px;
    height: 100%;
    background-color: #e0e0e0;
    cursor:
      url("../assets/images/svg/cursor-top-right.svg") 16 16,
      move;
  }
  .friend-detail {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
    white-space: nowrap; /*让文字不换行*/
    overflow: hidden; /*超出要隐藏*/
    background-color: #fff;
    .friend-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      width: 390px;
      height: 100%;
      box-sizing: border-box;
      padding-top: 70px;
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
          }
          .friend-info-box {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: flex-start;
            margin-left: 20px;
            .friend-info-markName {
              font-weight: 600;
              font-size: 17px;
              color: #1a1a1a;
              margin: 8px 0;
            }
            .friend-info-text {
              font-size: 13px;
              color: #7f7f7f;
              margin-bottom: 6px;
              white-space: normal;
              line-height: 1.5;
            }
          }
          .friend-info-title {
            min-width: 83px;
            font-size: 15px;
            color: #7f7f7f;
          }
          .friend-info-value {
            font-size: 15px;
            color: #7f7f7f;
            .mark {
              font-size: 15px;
              color: #bababa;
            }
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
        font-size: 22px;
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
        font-size: 16px;
        cursor: pointer;
        margin-bottom: 63px;
      }
      .group-del {
        cursor: pointer;
        font-size: 15px;
        color: hsl(223, 23%, 46%);
      }
    }
  }
}
</style>
