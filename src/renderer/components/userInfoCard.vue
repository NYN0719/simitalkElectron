<script setup>
import { ref, computed } from "vue";
import { useAsyncData } from "@/api";
import { setState, getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import { ElMessage } from "element-plus";
import { displacementDecrypt } from "@/common/utils/encrypt";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import useNowSession from "@/hook/useNowSeesion";
const { getNowSessionItem } = useNowSession();
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
const userInfoCardObj = computed(() => {
  return ref(chatStore.userInfoCard).value;
});
const inputMarkName = ref(false);
//修改备注
const toggleMarkNameInput = async (event) => {
  inputMarkName.value = true;
};
const updateFriendMarkName = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: userInfoCardObj.value.userInfo.userId,
    friendMarkName: userInfoCardObj.value.userInfo.markName,
  };
  const userUpdateFriendMarkNameObj = await useAsyncData(
    "userUpdateFriendMarkName",
    reData
  );
  console.log(userUpdateFriendMarkNameObj);
  inputMarkName.value = false;
  const fiendListReData = {
    userId: userInfo.id,
  };
  const userFiendListObj = await useAsyncData("userFiendList", fiendListReData);
  setState(userFiendListObj.content.data, "fiendList");
};
const sendMsg = async (chartType, item) => {
  const thirdID = item.userId;
  const data = await getNowSessionItem(thirdID);
  let sessionItem = {};
  if (data && data.length > 0) {
    // 如果checkThirdIDExists 为true 则不更新sessionName
    const exists = data[0].thirdID  == thirdID;
    sessionItem = {
      ...data[0],
      sessionName:
        userInfoCardObj.value.userInfo.markName ||
        data[0].sessionName ||
        userInfoCardObj.value.userInfo.userNick,
      sessionTime: exists
        ? data[0].sessionTime
        : new Date().getTime(),
      unreadNum: 0,
    };
  } else {
    //从本地好友列表获取用户昵称
    const fiendListObj = await getState("fiendList");
    let userNickname = item.markName || item.userNick;
    if (fiendListObj) {
      for (const group of fiendListObj) {
        const foundUser = group.data.find((user) => user.userId === thirdID);
        if (foundUser) {
          userNickname = foundUser.markName || foundUser.userNick;
          break;
        }
      }
    }
    sessionItem = {
      thirdID: thirdID,
      thirdType: chartType,
      sessionPic: item.userHeadUrl,
      sessionName: userNickname,
      sessionContent: "",
      sessionTime: new Date().getTime(),
      unreadNum: 0,
      show: 0,
    };
  }
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.setLastSelectedThirdID(sessionItem.thirdID);
  if (chartType === 0) {
    chatStore.chatList = [];
    chatStore.getChaList({ thirdID: sessionItem.thirdID, isFirst: true });
    hideCard();
  }
};
const hideCard = () => {
  chatStore.setUserInfoCard({
    show: false,
    x: 0,
    y: 0,
    userInfo: {},
  });
};
const sendMoudleType = ref(false); // 添加好友弹框
const greetWord = ref(""); // 添加好友问候
const notesWord = ref(""); // 备注
const addfriendObj = ref({});
const sendFriendFun = async () => {
  addfriendObj.value = userInfoCardObj?.value.userInfo;
  hideCard();
  sendMoudleType.value = true;
  greetWord.value = "";
  notesWord.value = "";
};
function cancle() {
  sendMoudleType.value = false;
}
const friendUserId = ref(-99);
// 发送事件
const addFriendSend = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: addfriendObj.value.userId,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    ElMessage({
      type: "success",
      message: "已发送",
    });
    sendMessage({
      messageType: 21,
      targetID: addfriendObj.value.userId,
      chartType: 0,
    });
    sendMoudleType.value = false;
    cancle();
  } else {
    ElMessage({
      type: "error",
      message: userAddFriendObj.resultDesc,
    });
  }
};
function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    ElMessage({
      type: "success",
      message: "复制成功",
    });
  });
}
</script>
<template>
  <div class="userinfo-card" v-if="userInfoCardObj.show">
    <div class="userinfo-card-shadow" @click="hideCard"></div>
    <div
      :style="{ top: `${userInfoCardObj.y}px`, left: `${userInfoCardObj.x}px` }"
      class="userinfo-card-main"
    >
      <template v-if="userInfoCardObj.userInfo">
      <ul class="userinfo-list">
        <div class="userinfo-list-top">
          <li>
            <el-image
              :src="userInfoCardObj.userInfo.userHeadUrl"
              class="img-info-header"
            />
            <div class="userinfo-box">
              <p class="userinfo-markName" @dblclick="copyOrderNumber( userInfoCardObj.userInfo.markName ||
                  userInfoCardObj.userInfo.userNick)">
                {{
                  userInfoCardObj.userInfo.markName ||
                  userInfoCardObj.userInfo.userNick
                }}
              </p>
              <p
                class="userinfo-text"
                v-if="
                  !userInfoCardObj.userInfo.isMe &&
                  userInfoCardObj.userInfo.addCardType !== 0
                "
              >
                昵称：<span style="cursor: pointer;" @dblclick="copyOrderNumber(userInfoCardObj.userInfo.userNick)">{{ userInfoCardObj.userInfo.userNick }}</span>
              </p>
              <p class="userinfo-text" v-if="userInfoCardObj.userInfo.userName">
                {{ `CID:${userInfoCardObj.userInfo.userName}` }}
                <el-icon
                  @click="copyOrderNumber(userInfoCardObj.userInfo.userName)"
                  style="cursor: pointer"
                  ><CopyDocument
                /></el-icon>
              </p>
              <p class="userinfo-text" v-if="userInfoCardObj.userInfo.tpUserId">
                {{
                  `无链ID：${displacementDecrypt(userInfoCardObj.userInfo.tpUserId)}`
                }}
                <el-icon
                  @click="
                    copyOrderNumber(
                      displacementDecrypt(userInfoCardObj.userInfo.tpUserId)
                    )
                  "
                  style="cursor: pointer"
                  ><CopyDocument
                /></el-icon>
              </p>
            </div>
          </li>
        </div>

        <!-- <li
          class="userinfo-list-bot"
          v-if="
            userInfoCardObj.userInfo.isFriend && !userInfoCardObj.userInfo.isMe
          "
        > -->
        <!-- <p class="userinfo-title">备注：</p> -->
        <!-- <el-input
            v-model="userInfoCardObj.userInfo.markName"
            placeholder="请输入备注"
            class="remark-input"
            v-if="inputMarkName"
            @blur="updateFriendMarkName"
          /> -->
        <!-- v-else -->
        <!-- <p class="userinfo-value">
            <span v-if="userInfoCardObj.userInfo.markName">{{
              userInfoCardObj.userInfo.markName
            }}</span>
            <span class="mark" v-else>暂无</span>
          </p> -->
        <!-- </li> -->
        <li
          class="userinfo-list-bot"
          v-if="userInfoCardObj.userInfo.addCardType !== 0"
        >
          <p class="userinfo-text">
            个性签名: {{ userInfoCardObj.userInfo.userSign || "暂未设置" }}
          </p>
        </li>
        <!-- <li v-if="userInfoCardObj.userInfo.isFriend">
          <p class="userinfo-title">共同群聊</p>
          <p class="userinfo-value">0个</p>
        </li> -->
      </ul>
      <div v-if="!userInfoCardObj.userInfo.isMe">
        <ul
          class="friend-operating-list"
          v-if="userInfoCardObj.userInfo.isFriend"
        >
          <li @click="sendMsg(0, userInfoCardObj.userInfo)">
            <img
              src="../assets/images/xiaoxi.png"
              alt=""
              class="icon-operating"
            />
            <p>发消息</p>
          </li>
          <!-- <li>
          <img src="../assets/images/dianhua.png" alt="" class="icon-operating">
          <p>打电话</p>
        </li> -->
          <!-- <li>
          <img src="../assets/images/blog.png" alt="" class="icon-operating">
          <p>博客</p>
        </li> -->
        </ul>
        <p class="add-friend-btn" v-else @click="sendFriendFun">添加好友</p>
      </div>
      </template>
      <div v-else style="padding:20px">
        <el-skeleton />
      </div>

    </div>

  </div>
  <el-dialog
    v-model="sendMoudleType"
    title="发送好友申请信息"
    align-top
    style="width: 30%; border-radius: 10px"
    @close="cancle"
  >
    <el-space direction="vertical" alignment="start">
      <el-input
        v-model="greetWord"
        placeholder="跟新朋友打个招呼吧！"
        maxlength="32"
      >
        <template #prepend>问候</template>
      </el-input>
      <el-input v-model="notesWord" placeholder="设置好友备注" maxlength="15">
        <template #prepend>备注</template>
      </el-input>
    </el-space>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="sendMoudleType = false">取消</el-button>
        <el-button type="primary" @click="addFriendSend"> 发送 </el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped>
.userinfo-card {
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  .userinfo-card-shadow {
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0);
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1001;
  }
  .userinfo-card-main {
    width: 280px;
    background-color: #fff;
    border-radius: 10px;
    border: 1px solid #c8c8c8;
    /* padding-bottom: 28px; */

    position: absolute;
    z-index: 1002;
    .userinfo-list {
      width: 100%;
      padding: 20px 26px 20px;
      box-sizing: border-box;
      li {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        /* border-bottom: 1px solid #ebebeb; */
        box-sizing: border-box;
        /* padding: 16px 0 0; */
        .img-info-header {
          width: 52px;
          height: 52px;
          border-radius: 15px;
          flex-shrink: 0;
        }
        .userinfo-box {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: flex-start;
          margin-left: 14px;
          .userinfo-markName {
            cursor: pointer;
            padding: 1px 0;
            width: 160px;
            font-weight: 600;
            font-size: 14px;
            color: #1a1a1a;
            /* margin: 2px 0; */
            /* margin-top: 4px; */
            overflow: hidden; /* 确保超出部分隐藏 */
            white-space: nowrap; /* 确保文本在一行内显示 */
            text-overflow: ellipsis; /* 使用省略号表示超出的文本 */
          }
          .userinfo-text {
            font-size: 10px;
            color: #7f7f7f;
            margin-top: 4px;
            line-height: 1.5;
          }
        }
        .userinfo-title {
          min-width: 30px;
          font-size: 12px;
          color: #7f7f7f;
        }
        .remark-input {
          height: 18px;
          font-size: 12px;
          color: #1a1a1a;
        }
        .userinfo-value {
          font-size: 12px;
          color: #1a1a1a;
          overflow: hidden; /* 确保超出部分隐藏 */
          white-space: nowrap; /* 确保文本在一行内显示 */
          text-overflow: ellipsis; /* 使用省略号表示超出的文本 */
          .mark {
            font-size: 12px;
            color: #bababa;
          }
        }
      }
      li:last-child {
        border-bottom: none;
      }
    }
    .friend-operating-list {
      width: 100%;
      display: flex;
      align-items: center;
      padding-bottom: 20px;
      justify-content: center;
      li {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        margin: 0 25px;
        .icon-operating {
          width: 19px;
          height: 19px;
          margin-bottom: 7px;
        }
        p {
          font-size: 10px;
          color: #5b6b92;
        }
      }
    }
    .add-friend-btn {
      width: 145px;
      height: 40px;
      background: #f2f2f2;
      border-radius: 20px;
      font-weight: 500;
      font-size: 16px;
      color: #3d8af5;
      text-align: center;
      line-height: 40px;
      margin: 0 auto 20px;
      cursor: pointer;
    }
  }
  .userinfo-list-top {
    /* padding-bottom: 16px; */
  }
  .userinfo-list-bot {
    font-size: 10px;
    color: #7f7f7f;
    margin: 10px 0;
    line-height: 1.5;
    display: flex;
    .userinfo-text {
      margin-top: 4px;
      /* padding: 10px 0; */
      border: none;
      /* padding-bottom: 10px; */
    }
  }
}
</style>
