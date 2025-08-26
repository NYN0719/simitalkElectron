<script setup>
import { getCurrentInstance } from "vue";
import { useAsyncData } from "@/api";
import { getState, getUserInfo } from "@/store";
import { getFriendListAndGroupList } from "@/common/utils/init";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;

import { useChatStore } from "@/store/pinia";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { messageIdGenerator } from "@/common/utils/encrypt";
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
  try {
    const global = await getState();
    const reData = {
      userId: global.userInfo.id,
      friendUserId: id,
      verifyState: 1, //验证状态(1:同意，2:拒绝)
    };

    const userVerifyFriendObj = await useAsyncData("userVerifyFriend", reData);
    if (userVerifyFriendObj.resultCode === "200") {
      props.notificationListObj[ind].reqState = 1;
      $message.success(getI18nPath("added"));

      // 先刷新好友列表和群组列表
      await getFriendListAndGroupList();

      // 延迟关闭对话框，确保数据更新完成
      setTimeout(() => {
        cancelAddFriend();
        // 发送欢迎消息
        sendMsg(item);
      }, 500);
    } else {
      $message.error("添加好友失败，请重试");
    }
  } catch (error) {
    console.error("处理好友请求失败:", error);
    $message.error("添加好友失败，请重试");
  }
};
const sendMsg = async (item) => {
  const thirdID = item.requestUserId;
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 0,
    sessionPic: item.userHeadUrl,
    sessionName: item.userNick,
    sessionContent: "",
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };

  // 设置导航和会话

  // 等待一段时间确保好友关系建立完成
  setTimeout(async () => {
    try {
      console.log("准备发送欢迎消息给用户:", thirdID);

      const welcomeMessage = "我已成为你的好友，可以进行聊天了！";
      const clientMessageId = messageIdGenerator();

      const messageData = {
        messageType: 0, // 文本消息
        chartType: 0, // 好友消息
        msgContent: welcomeMessage,
        targetID: thirdID,
        disturbSetting: 0,
        isTop: 0,
        messageBody: {
          clientMessageId,
        },
      };

      // 发送消息
      const result = await sendMessage(messageData);
      console.log("欢迎消息发送成功，结果:", result);

      // 更新会话内容
      const updatedSessionItem = {
        ...sessionItem,
        sessionContent: welcomeMessage,
        sessionTime: new Date().getTime(),
      };

      // 更新会话列表
      ipcRenderer.send("insertOrReplaceSessionToTable", updatedSessionItem);

      console.log("会话列表更新完成");
    } catch (error) {
      console.error("发送欢迎消息失败:", error);
      // 如果发送失败，可以尝试重新发送
      setTimeout(() => {
        console.log("尝试重新发送欢迎消息...");
        sendMessage(messageData).catch((err) => {
          console.error("重试发送欢迎消息失败:", err);
        });
      }, 2000);
    }
    chatStore.setNavInd(1);
    ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
    chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
    chatStore.getChaList({ thirdID: thirdID, isFirst: true });
  }, 1000); // 延迟1秒发送，确保好友关系建立完成
};
</script>
<template>
  <el-dialog
    class="add-friend-dialog"
    style="border-radius: 10px; width: 600px"
    :model-value="innerDrawer"
    :title="getI18nPath('addFriendTips')"
    @close="cancelAddFriend"
    :append-to-body="true"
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
          >{{ getI18nPath("accept") }}</el-button
        >
        <el-button type="info" link disabled class="notification-btn" v-else>{{
          getI18nPath("added")
        }}</el-button>
        <!-- <span v-else>已添加</span> -->
      </li>
      <li v-if="notificationListObj.length === 0" class="disCenter">
        <el-empty :description="getI18nPath('noMsg')" />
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
        font-size: var(--global-font-size);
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
.disCenter {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
<style>
.add-friend-dialog {
  app-region: no-drag;
}
</style>
