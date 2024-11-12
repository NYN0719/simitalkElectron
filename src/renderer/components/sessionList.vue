<script setup>
import { ref, computed, watch } from "vue";
import { formatTimestamp } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { changeSessionTable } from "@/common/utils/ipcRendererEvents";
import playvoice from "@/components/playvoice.vue";
import { getFriendListAndGroupList } from "@/common/utils/init";
const { ipcRenderer } = window.electron;
const chatStore = useChatStore();

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const sessionList = computed(() => {
  return ref(chatStore.sessionList).value;
});
watch(
  () => sessionList.value.length,
  (newLength, oldLength) => {
    getFriendListAndGroupList();
    console.log("sessionList length has changed:", newLength);
    // 在这里可以执行其他操作，比如更新 UI 或者发送请求
  }
);
const emit = defineEmits(["getList"]);
const selectSession = async (items) => {
  chatStore.setNowSession(items);
  changeSessionTable(items);
  if (items.thirdType === 1) {
    const groupList = await getState("groupList");
    const nowGroup = groupList
      .flatMap((group) => group.data)
      .find((item) => item.id === items.thirdID);
    chatStore.setNowGroup(nowGroup);
  }
  // const userInfo = await getUserInfo();
  // // 在这里可以执行你想要的逻辑
  // if (items.thirdType === 0) {
  //   const chatList = await ipcRenderer.invoke("getChat", items.thirdID);
  //   chatList.forEach((item) => {
  //     item.avatar =
  //       item.msgBelong === 1
  //         ? items.sessionPic
  //         : userInfo.userHeadUrl;
  //     item.nickName =
  //       item.msgBelong === 1
  //         ? items.sessionName
  //         : userInfo.userName;
  //   });
  //   chatStore.setChatList(chatList);
  // } else if (items.thirdType === 1) {
  //   const chatList = await ipcRenderer.invoke("getGroupChat", items.thirdID);
  //   const promises = chatList.map(async (item) => {
  //     const groupUserInfo = await ipcRenderer.invoke(
  //       "getGroupUserInfo",
  //       item.senderID,
  //       items.thirdID
  //     );
  //     if (groupUserInfo.length > 0) {
  //       item.avatar =
  //         item.msgBelong === 1
  //           ? groupUserInfo[0].userHeadUrl
  //           : userInfo.userHeadUrl;
  //       item.nickName =
  //         item.msgBelong === 1
  //           ? groupUserInfo[0].userMarkName || groupUserInfo[0].userNick
  //           : userInfo.userName;
  //     }
  //     return item;
  //   });
  //   const processedChatList = await Promise.all(promises);
  //   chatStore.setChatList(processedChatList);
  // }
  console.log("items", items);
  chatStore.setChatList({ thirdID: items.thirdID });

  const voiceObj = {
    isPlay: false,
    voiceUrl: "",
    voiceTime: 0,
  };
  // chatStore.setVoiceObj(voiceObj);
  //   if (nowSession.value.thirdType == 1) {
  emit("getList");
  //   }
};
// 右键左侧会话列表弹出menu
const showSessionMenu = (event, item) => {};
const searchText = ref(""); // 搜索
// 过滤左侧消息列表
const filterSession = computed(() => {
  // 过滤会话
  const filtered = sessionList.value.filter((item) => {
    return item.sessionName
      ?.toLowerCase()
      .includes(searchText.value.toLowerCase());
  });
  // 排序会话
  return filtered.sort((a, b) => {
    // 如果 a.isTop 和 b.isTop 都为 1，返回 0，保持原顺序
    if (a.isTop === b.isTop) return 0;
    // 如果 a.isTop 为 1，排在前面
    if (a.isTop === 1) return -1;
    // 如果 b.isTop 为 1，排在前面
    if (b.isTop === 1) return 1;
    // 其他情况保持原顺序
    return 0;
  });
});
</script>
<template>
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
  </div>
  <ul class="session-list">
    <li
      :class="{
        act: nowSession.thirdID === item.thirdID,
        act1: item.isTop === 1,
      }"
      v-for="item in filterSession"
      :key="item.ID"
      @click="selectSession(item)"
      @contextmenu="showSessionMenu($event, item)"
    >
      <div class="img-head">
        <img :src="item.sessionPic" alt="" fit="cover" />
        <i
          class="session-list-info-unread"
          v-if="item.unreadNum !== 0 && item.disturbSetting != 1"
          >{{ item.unreadNum }}</i
        >
      </div>
      <div class="session-list-box">
        <p class="session-list-info">
          <span class="session-list-info-name">{{ item.sessionName }}</span>
          <span class="session-list-info-time">{{
            formatTimestamp(item.sessionTime)
          }}</span>
        </p>
        <div class="sessionMsg">
          <p class="session-list-msg">{{ item.sessionContent }}</p>
          <div class="miandarao" v-if="item.disturbSetting == 1">
            <img src="../assets/images/miandarao.png" alt="" />
          </div>
        </div>
      </div>
    </li>
  </ul>
  <playvoice></playvoice>
</template>
<style scoped lang="less">
.sessionMsg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .miandarao {
    width: 24px;
    height: 20px;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
    }
  }
}

.session-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  height: calc(100% - 56px);
  width: 100%;
  li.act {
    background-color: #dedede;
  }
  li.act1 {
    background-color: #eaeaea;
  }
  li {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    height: 74px;
    box-sizing: border-box;
    padding: 10px 15px;
    .img-head {
      width: 39px;
      height: 39px;
      margin-right: 10px;
      position: relative;
      img {
        width: 100%;
        height: 100%;
        border-radius: 13px;
      }
      .session-list-info-unread {
        position: absolute;
        top: 0;
        right: 0;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background-color: #ff0000;
        color: #fff;
        font-size: 10px;
        text-align: center;
        line-height: 16px;
        transform: translate(50%, -50%);
      }
    }
    .session-list-box {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: space-between;
      width: calc(100% - 49px);
      height: 39px;
      .session-list-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        .session-list-info-name {
          width: calc(100% - 70px);
          line-height: 20px;
          font-size: 16px;
          color: #1a1a1a;
          font-weight: 500;
          text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap; /*让文字不换行*/
          overflow: hidden; /*超出要隐藏*/
        }
        .session-list-info-time {
          width: 70px;
          font-size: 11px;
          color: #737373;
          text-align: right;
        }
      }
      .session-list-msg {
        width: 90%;
        line-height: 16px;
        font-size: 13px;
        color: #737373;
        text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
        white-space: nowrap; /*让文字不换行*/
        overflow: hidden; /*超出要隐藏*/
      }
    }
  }
  li.act:hover {
    background-color: #dedede;
  }
  li:hover {
    background-color: #eeeeee;
  }
}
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
}
:deep(.el-input__wrapper) {
  background: #eaeaea !important;
  border-radius: 6px !important;
  outline: none !important;
}
</style>
