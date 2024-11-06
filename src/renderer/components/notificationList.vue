<script setup>
import { getCurrentInstance } from "vue";
import { useAsyncData } from "@/api";
import { getState, getUserInfo } from "@/store";
import { getFriendListAndGroupList } from "@/common/utils/init";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;

import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
const props = defineProps({
  innerDrawer: {
    type: Boolean,
    default: false,
  },
  notificationListObj: {
    type: Array, // 根据实际情况选择合适的类型
    required: true, // 如果这个 prop 是必需的，可以设置为 true
  },
});
const emit = defineEmits(["update:modelValue"]);
const cancelAddFriend = async () => {
  emit("update:innerDrawer", false);
};
//验证好友请求
const handleFriendReq = async (id, ind, item) => {
  const global = await getState();
  const reData = {
    userId: global.userInfo.id,
    friendUserId: id,
    verifyState: 1, //验证状态(1:同意，2:拒绝)
  };
  const userVerifyFriendObj = await useAsyncData("userVerifyFriend", reData);
  if (userVerifyFriendObj.resultCode === "200") {
    // await ipcRenderer.invoke("sendAddFriend", {});
    sendMessage({
      messageType: 21,
      fromUserId: global.userInfo.id,
      chartType:0,
    });
    props.notificationListObj[ind].reqState = 1;
    $message.success("已添加");
    cancelAddFriend()
    getFriendListAndGroupList();
    sendMsg(item);
  }
};
const sendMsg = async (item) => {
  const thirdID = item.requestUserId;
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 0,
    sessionPic: item.userHeadUrl,
    sessionName: item.userNick,
    isTop: 0,
    sessionContent: "",
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  const userInfo = await getUserInfo();
  // 在这里可以执行你想要的逻辑
  const chatList = await ipcRenderer.invoke("getChat", thirdID);
  chatList.forEach((ele) => {
    ele.avatar = ele.msgBelong === 1 ? item.userHeadUrl : userInfo.userHeadUrl;
    ele.nickName = ele.msgBelong === 1 ? item.markName : userInfo.userName;
  });
  chatStore.setChatList(chatList);
};
</script>
<template>
  <el-dialog
    class="add-friend-dialog"
    style="border-radius: 10px; width: 600px"
    :model-value="innerDrawer"
    title="好友添加通知提醒"
    @close="cancelAddFriend"
  >
    <ul class="notification-list">
      <li v-for="(item, index) in notificationListObj" :key="item.id">
        <el-image class="img-head" :src="item.userHeadUrl" fit="cover" />
        <div class="notification-content">
          <p>{{ item.userNick }}</p>
          <p>{{ item.reqContent }}</p>
        </div>
        <el-button
          type="primary"
          round
          class="notification-btn"
          v-if="item.reqState === 0"
          @click="handleFriendReq(item.requestUserId, index, item)"
          >接受</el-button
        >
        <el-button type="info" link disabled class="notification-btn" v-else
          >已添加</el-button
        >
        <!-- <span v-else>已添加</span> -->
      </li>
      <li v-if="notificationListObj.length === 0">
        <el-empty description="暂无消息" />
      </li>
    </ul>
  </el-dialog>
</template>
<style scoped lang="less">
.notification-list {
  // width: 360px;
  padding: 0 20px;
  margin: 0 auto;
  max-height: 500px;
  min-height: 500px;
  overflow-y: scroll;
  li {
    display: flex;
    align-items: center;
    // justify-content: center;
    border-bottom: 1px solid rgba(0, 0, 0, 0.2);
    padding: 12px 0;
    .img-head {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      margin-right: 10px;
    }
    .notification-content {
      width: 390px;
      height: 50px;
      margin-right: 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-around;
      align-items: flex-start;
      box-sizing: border-box;
      padding-right: 30px;
      p {
        width: 100%;
        font-size: 14px;
        font-weight: 500;
        line-height: 22px;
        text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
        white-space: nowrap; /*让文字不换行*/
        overflow: hidden; /*超出要隐藏*/
      }
    }
    .notification-btn {
      width: 60px;
      margin-left: auto;
    }
  }
  li:last-child {
    border-bottom: none;
  }
}
</style>
