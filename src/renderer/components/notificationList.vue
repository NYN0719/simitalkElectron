<script setup>
import { getCurrentInstance, ref,onMounted } from "vue";
import { useAsyncData } from "@/api";
import { getState, getUserInfo } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { proxy } = getCurrentInstance();
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
const $message = proxy?.$message;
import eventBus from "@/common/utils/eventBus";

import { useChatStore } from "@/store/pinia";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { createMessage } from "@/common/plugins/globalMessage";
import { getFriendReq } from "@/api/addressBook";
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
const notificationListObj = ref([]);
const getFriendReqList = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
  };
  const userFriendReqListObj = await useAsyncData("userFriendReqList", reData);
  if (userFriendReqListObj.resultCode === "200") {
    notificationListObj.value = userFriendReqListObj.content.data;
    const reqStateOneElements = notificationListObj.value.filter(element => element.reqState == 0);
    console.log('更新好友请求数量:', reqStateOneElements.length);
    chatStore.setFriendRequestNum(reqStateOneElements.length);
   
  }
};
const emit = defineEmits(["update:modelValue"]);
onMounted(() => {
  getFriendReqList();
});
// 关闭窗口函数
const cancelAddFriend = () => {
  emit("update:modelValue", false);
};

//验证好友请求
const handleFriendReq = async (id, ind, item, type) => {
  try {
    const global = await getState();
    const reData = {
      userId: global.userInfo.id,
      friendUserId: id,
      verifyState: type, //验证状态(1:同意，2:拒绝)
    };

    const userVerifyFriendObj = await useAsyncData("userVerifyFriend", reData);
    if (userVerifyFriendObj.resultCode === "200") {
      // 在刷新列表之前保存必要的信息
      const friendInfo = {
        requestUserId: item.requestUserId,
        userHeadUrl: item.userHeadUrl,
        userNick: item.userNick
      };
      
      getFriendReqList();
      // 刷新好友请求列表
      getFriendReq()
      if (type === 1) {
        createMessage(getI18nPath("addFriendSuccess"));
        setTimeout(() => {
          cancelAddFriend();
          // 发送欢迎消息，使用保存的信息
          sendMsg(friendInfo);
        }, 500);
      } else {
        createMessage(getI18nPath("refuseFriendSuccess"));
      }
      // 刷新列表
    
    } else {
      createMessage(getI18nPath("addFriendFail"));
    }
  } catch (error) {
    console.error("处理好友请求失败:", error);
    createMessage(getI18nPath("addFriendFail"));
  }
};
const sendMsg = async (item) => {
  // 检查 item 是否存在
  if (!item) {
    console.error("sendMsg: item is null or undefined");
    return;
  }
  
  const thirdID = item.requestUserId;
  const welcomeMessage = "我已成为你的好友，可以进行聊天了！";
  
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 0,
    sessionPic: item.userHeadUrl || '', // 添加默认值
    sessionName: item.userNick || '', // 添加默认值
    sessionContent: welcomeMessage, // 立即设置欢迎消息内容
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };

  // 设置导航和会话
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.getChaList({ thirdID: thirdID, isFirst: true });
  eventBus.emit("scrollToBottom");

  // 发送欢迎消息
  try {
    const clientMessageId = messageIdGenerator();

    const messageData = {
      messageType: 0, // 文本消息
      chartType: 0, // 好友消息
      msgContent: welcomeMessage,
      groupId: thirdID,
      targetID: thirdID,
      disturbSetting: 0,
      isTop: 0,
      messageBody: {
        clientMessageId,
      },
    };
    setTimeout(async () => {
      await sendMessage(messageData);
      chatStore.getIsFriendFn(thirdID);
      // 消息发送成功后，重新获取聊天列表以显示欢迎消息
      chatStore.getChaList({ thirdID: thirdID, isFirst: true });
    }, 1000);
    console.log("欢迎消息发送成功");
  } catch (error) {
    console.error("发送欢迎消息失败:", error);
  }
};
</script>
<template>
  <div>
   
    <ul class="notification-list">
      <li v-for="(item, index) in notificationListObj" :key="item.id">
        <CommonAvatarImage
          class="img-head"
          :url="item.userHeadUrl"
          :name="`user-${item.requestUserId}`"
        />
        <div class="notification-content">
          <authBadge
            :nickname="item.userNick"
            :userId="item.requestUserId"
            type="user"
            class="notification-auth-badge"
          />
          <p>{{ item.reqContent }}</p>
        </div>
        <el-button
          type="info"
          class="notification-btn"
          v-if="item.reqState == 0"
          @click="handleFriendReq(item.requestUserId, index, item, 2)"
          >{{ getI18nPath("refuse") }}</el-button
        >
        <el-button
          type="primary"
          class="notification-btn1"
          v-if="item.reqState == 0"
          @click="handleFriendReq(item.requestUserId, index, item, 1)"
          >{{ getI18nPath("accept") }}</el-button
        >
        <el-button type="info" link disabled class="notification-btn" v-if="item.reqState === 1">{{
          getI18nPath("added")
        }}</el-button>
        <el-button type="info" link disabled class="notification-btn" v-if="item.reqState === 2">{{
          getI18nPath("refused")
        }}</el-button>
        <!-- <span v-else>已添加</span> -->
      </li>
      <li v-if="notificationListObj.length === 0" class="disCenter">
        <el-empty :description="getI18nPath('noMsg')" />
      </li>
    </ul>
  </div>
</template>
<style scoped lang="less">
.notification-list {
  // width: 360px;
  padding: 0 20px;
  margin: 0 auto;
  // max-height: 500px;
  // height: 500px;
  overflow-y: scroll;
  background: #fff;
  // margin-top: 40px;
  li {
    display: flex;
    align-items: center;
    // justify-content: center;
    // border-bottom: 1px solid rgba(0, 0, 0, 0.2);
    // padding: 12px 0;
    margin-top: 10px;
    .img-head {
      width: 36px;
      height: 36px;
      border-radius: 12px;
      margin-right: 10px;
      object-fit: cover;
      flex-shrink: 0;
    }
    .notification-content {
      // width: 390px;
      height: 50px;
      // margin-right: 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-around;
      align-items: flex-start;
      box-sizing: border-box;
      // padding-right: 30px;
      padding-top: 5px;
      p {
        width: 100%;
        font-size: 12px;
        font-weight: 500;
        line-height: 22px;
        text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
        white-space: nowrap; /*让文字不换行*/
        overflow: hidden; /*超出要隐藏*/
        color: #737373;
      }
    }
    .notification-btn {
      // width: 60px;
      margin-left: auto;
      // margin-right: 10px;
      background: #f3f3f3;
      color: #000;
      border: none;
    }
  }
  li:last-child {
    border-bottom: none;
  }
}
.notification-auth-badge {
  color: #000;
  font-size: 16px;
  // width: 90%;
  // width:calc(100% - 30px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.disCenter {
  display: flex;
  align-items: center;
  justify-content: center;
}
.toolbar {
  height: 40px;
  width: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-app-region: drag;
  background: transparent;
  border-bottom: 1px solid #e5e5e5;
  // position: fixed;
  // top: 0;
  // left: 0;
  // right: 0;
  // z-index: 9999;
  // background: #fff;

  .toolbar-center {
    display: flex;
    align-items: center;
    justify-content: center;

    .title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }
  }
}
</style>