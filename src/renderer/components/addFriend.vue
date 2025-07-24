<!-- 添加好友 -->
<script setup>
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { getState } from "@/store";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import { ElMessage } from "element-plus";
const { ipcRenderer } = window.electron;
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import useNowSession from "@/hook/useNowSeesion";
const { getNowSessionItem } = useNowSession();
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  addFriendShow: {
    type: Boolean,
    default: false,
  },
});
// 获取用户个人信息
const userInfo = ref({});
async function getUserInfo() {
  const global = await getState();
  userInfo.value = Object.assign({}, global.userInfo);
}
getUserInfo();
// 搜索
const keyWord = ref("");
const addFriendSearchResultList = ref([]);
const fnkeyWordChange = async (val) => {
  addFriendSearchResultList.value = [];
  const reData = {
    myUserId: userInfo.value.id,
    searchContent: keyWord.value,
  };
  const userInfoByUserNameOrUserAccountObj = await useAsyncData(
    "userInfoByUserNameOrUserAccount",
    reData
  );
  addFriendSearchResultList.value =
    userInfoByUserNameOrUserAccountObj.content.list;
};
const emit = defineEmits(["update:modelValue"]);
const cancelAddFriend = async () => {
  emit("update:addFriendShow", false);
};
const sendAddFriendDialogTableVisible = ref(false); // 发送好友申请
const greetWord = ref(""); //添加好友时给好友发送的问候语
const notesWord = ref(""); //添加好友时给好友设置的备注
const friendUserId = ref(-99);
const source = ref(""); // 好友来源
const openAddFriendDialog = async (item) => {
  if (userInfo.value.id == item.userId) {
    return ElMessage.error(getI18nPath('addMyselfFriend'));
  }
  sendAddFriendDialogTableVisible.value = true;
  friendUserId.value = item.userId;
  source.value = item.source;
  greetWord.value = "";
  notesWord.value = "";
};
// 去聊天
const goSendMsg = async (item) => {
  const thirdID = item.userId;
  const data = await getNowSessionItem(thirdID);
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 0,
    sessionPic: item.userHeadUrl,
    sessionName: item.userNick,
    // isTop: data.isTop || 0,
    sessionContent: "",
    sessionTime: data.length > 0 ? data[0].sessionTime : new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.getChaList({ thirdID, isFirst: true });
  chatStore.setLastSelectedThirdID(thirdID);
  cancelAddFriend();
};

const addFriendSend = async () => {
  if (friendUserId.value == -99) {
    cancelAddFriend();
    return false;
  }
  const reData = {
    userId: userInfo.value.id,
    friendUserId: friendUserId.value,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
    requestSource: source.value,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    sendMessage({
      messageType: 21,
      targetID: friendUserId.value,
      chartType: 0,
    });
    ElMessage.success(getI18nPath('sendSuccess'));
    cancelAddFriend();
  } else {
    ElMessage.error(userAddFriendObj.resultDesc);
  }
};
</script>
<template>
  <div class="friendBox">
    <!-- 搜索并添加好友弹窗 -->
    <el-dialog
      class="add-friend-dialog"
      style="border-radius: 10px; width: 500px"
      :model-value="addFriendShow"
      :title="getI18nPath('friendBoxtittle')"
      @close="cancelAddFriend"
      :append-to-body="true"
    >
      <div class="searInput">
        <el-input
          v-model="keyWord"
          class="addFriend-search"
          :placeholder="getI18nPath('searchTips')"
          prefix-icon="Search"
          clearable
          @clear="fnkeyWordChange"
        ></el-input>
        <el-button type="primary" @click="fnkeyWordChange">{{ getI18nPath('search') }}</el-button>
      </div>

      <ul class="add-friend-list" v-if="addFriendSearchResultList?.length > 0">
        <li v-for="item in addFriendSearchResultList" :Key="item.userId">
          <el-image class="img-head" :src="item.userHeadUrl" fit="cover" />
          <div>
            <p class="username">{{ item.userNick }}</p>
            <el-tooltip
              :content="item.userSign"
              placement="bottom"
              effect="light"
              v-if="item.userSign && item.userSign.length > 30"
            >
              <p class="userdesc">{{ item.userSign }}</p>
            </el-tooltip>
            <p class="userdesc" v-else>{{ item.userSign }}</p>
          </div>
          <el-button
            v-if="item.isFriend == 0"
            round
            class="notification-btn"
            @click="openAddFriendDialog(item)"
            >+ {{ getI18nPath('addFriend') }}</el-button
          >
          <el-button
            v-else
            round
            class="notification-btn"
            @click="goSendMsg(item)"
            >{{ getI18nPath('goChat') }}</el-button
          >
        </li>
      </ul>
      <div v-else>
        <el-empty :description="getI18nPath('noUser')" />
      </div>
      <el-dialog
        v-if="sendAddFriendDialogTableVisible"
        v-model="sendAddFriendDialogTableVisible"
        :title="getI18nPath('sendAddFriedn')"
        append-to-body
        align-center
        style="width: 30%; border-radius: 10px"
      >
        <el-space direction="vertical" alignment="start">
          <el-input
            v-model="greetWord"
            :placeholder="getI18nPath('sendGreet')"
            maxlength="32"
          >
            <template #prepend>{{ getI18nPath('greeting') }}</template>
          </el-input>
          <el-input
            v-model="notesWord"
            :placeholder="getI18nPath('setFriendNotes')"
            maxlength="15"
          >
            <template #prepend>{{ getI18nPath('friendNotes') }}</template>
          </el-input>
        </el-space>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="sendAddFriendDialogTableVisible = false"
              >{{ getI18nPath('cancel') }}</el-button
            >
            <el-button type="primary" @click="addFriendSend">{{ getI18nPath('send') }}</el-button>
          </div>
        </template>
      </el-dialog>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
.add-friend-dialog {
  app-region: no-drag;
  .addFriend-search {
    margin-bottom: 16px;
    margin-right: 10px;
  }
  .add-friend-list {
    width: 100%;
    height: 240px;
    overflow-y: scroll;
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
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
          width: 100%;
          text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
          white-space: nowrap; /*让文字不换行*/
          overflow: hidden; /*超出要隐藏*/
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
.searInput {
  display: flex;
}
</style>
<style>
.add-friend-dialog{app-region: no-drag;}
</style>