<template>
  <div class="friendBox">
    <el-dialog
      :model-value="forwardSessionShow"
      width="600px"
      center
      style="border-radius: 15px"
      :show-close="false"
      @close="cancle"
    >
      <div class="content" v-loading="pageLoading">
        <div class="contentFrientList">
          <el-input v-model="searkey" :placeholder="getI18nPath('search')"> </el-input>
          <div class="frientListArr">
            <div
              v-for="(data, i) in filteredList"
              :key="i"
              class="contentListItem"
            >
              <div class="checkBox">
                <el-checkbox
                  v-model="data.checkBox"
                  @change="checkChange(data, i)"
                >
                  <div class="header-box">
                    <CommonAvatarImage
                      class="header"
                      :url="data.userHeadUrl || data.groupHeadUrl"
                      :name="
                        data.userHeadUrl
                          ? `user-${data.userId}`
                          : `group-${data.id}`
                      "
                      style="width: 100%; height: 100%"
                    />
                  </div>
                  <span>{{ data.markName || data.groupName || data.userNick}}</span>
                </el-checkbox>
              </div>
            </div>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">{{ getI18nPath('sendUser') }}</div>
          <div class="frientListArr" ref="selectedListRef">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
              style="margin-top: 20px"
            >
              <div class="header-box">
                <!-- <el-image
                  class="header"
                  :src="data.userHeadUrl || data.groupHeadUrl"
                  style="width: 100%; height: 100%"
                /> -->
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl || data.groupHeadUrl"
                  :name="
                    data.userHeadUrl
                      ? `user-${data.userId}`
                      : `group-${data.id}`
                  "
                  style="width: 100%; height: 100%"
                />
              </div>
              <span>{{ data.markName || data.groupName || data.userNick }}</span>
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <div v-if="selectList.length > 0">
            <!-- 转发消息列表 -->
            <!-- 单条转发 -->
            <div
              class="forward-msg-list"
              v-if="forwardMsgType == FORWARD_MSG_TYPE.SINGLE"
            >
              <div
                class="forward-msg-item"
                v-for="(item, index) in forwardMsgList"
                :key="index"
              >
                <!-- 如果是转发的类型是25 取quteData数据 -->
                <div v-if="item.msgType == 25">
                  <div class="contentClass">
                    {{ parsedData(item).text }}
                  </div>
                </div>
                <div v-else>
                  <div v-if="item.msgType == 0">
                    <el-tooltip
                      class="item"
                      v-model="tooltipvisible"
                      effect="tooltip_customized1"
                      trigger="click"
                      placement="right-start"
                      v-if="item.msgContent.length > 20"
                    >
                      <div class="sessionMsg" @click="tooltipvisible = true">
                        <div class="sessionMsgContent">
                          {{ item.msgContent }}
                        </div>
                        <div>
                          <el-icon>
                            <ArrowRight />
                          </el-icon>
                        </div>
                      </div>
                      <template #content>
                        <div class="notice">
                          {{ item.msgContent }}
                        </div>
                      </template>
                    </el-tooltip>
                    <div class="sessionMsg" v-else>
                      {{ item.msgContent }}
                    </div>
                  </div>
                  <div
                    v-if="item.msgType == 1"
                    class="contentClass image-content"
                  >
                    <el-image
                      :src="`file://${item.localUrl}`"
                      :preview-src-list="[`file://${item.localUrl}`]"
                      :hide-on-click-modal="true"
                      fit="cover"
                      style="width: 100px; height: 100px"
                    ></el-image>
                  </div>
                  <div v-if="item.msgType == 2" class="contentClass">
                    {{ getI18nPath('voiceMsg') }}
                  </div>
                  <div v-if="item.msgType == 13" class="contentClass">
                    <!-- <video
                  :src="`file://${item.localUrl}`"
                  controls
                  class="content-video"
                  style="width: 100px; height: 100px"
                ></video> -->
                    {{ getI18nPath('audioMsg') }}
                  </div>
                  <div v-if="item.msgType == 5" class="contentClass">
                    {{ item.fileName }}文件
                  </div>
                </div>
              </div>
            </div>
            <!-- 逐条转发 -->
            <div v-if="forwardMsgType == FORWARD_MSG_TYPE.ONE_BY_ONE">
              <div class="forward-msg-item">
                <div class="contentClass">
                  {{ getI18nPath('forwardMsg1') }} {{ forwardMsgList.length }} {{ getI18nPath('forwardMsg2') }}
                </div>
              </div>
            </div>
            <!-- 合并转发 -->
            <div v-if="forwardMsgType == FORWARD_MSG_TYPE.MERGED">
              <div class="forward-msg-item">
                <div class="contentClass">
                  <ChatItemForward
                    :chatItem="mergedForwardMsg"
                    :nowSession="nowSession"
                    :multiSelect="chatStore.multiSelect"
                  />
                </div>
              </div>
            </div>
            <!-- 留言 -->
            <div class="messageInput">
              <el-input
                v-model="leaveMessage"
                :placeholder="getI18nPath('friendMsg')" 
                style="border-radius: 32px"
              >
              </el-input>
            </div>
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="cancle" :loading="loading">{{ getI18nPath('cancel') }}</el-button>
        <el-button
          type="primary"
          @click="submit"
          :loading="loading"
          :disabled="selectList.length == 0"
          >{{ getI18nPath('confirm') }}</el-button
        >
      </span>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, nextTick } from "vue";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { ElMessage } from "element-plus";
import { MessageManager } from "@/common/utils/message";
import { FORWARD_MSG_TYPE, MESSAGE_TYPE } from "@/constants";
import { messageIdGenerator } from "@/common/utils/encrypt";
const { getImageBase64 } = window.api;
import useNowSession from "@/hook/useNowSeesion";
const { nowSession } = useNowSession();
import ChatItemForward from "@/components/chatItems/chatItemForward.vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
const pageLoading = ref(true);
const leaveMessage = ref(""); // 给朋友留言
const chatStore = useChatStore();
const tooltipvisible = ref(false);
// 获取当前会话列表
const sessionList = ref(chatStore.sessionList);
const allFriendList = ref([]);
const selectedListRef = ref(null);

// 获取好友列表
const initFriendList = async () => {
  try {
    const global = await getState();
    // 获取所有好友
    // const userFiendListArr = await useAsyncData("userFiendList", {
    //   userId: global.userInfo.id,
    // });
    pageLoading.value = false;
    // 获取所有的群
    const groupListObj = await getState("groupList");
    const friendListObj = await getState("fiendList");
    friendList.value = [...friendListObj, ...groupListObj];
  } catch {
    pageLoading.value = false;
  }
};
initFriendList();
const props = defineProps({
  forwardSessionShow: {
    type: Boolean,
    default: false,
  },
  forwardMsgList: {
    type: Array,
    default: [],
  },
});

const emit = defineEmits(["update:forwardSessionShow"]);

const parsedData = (item) => {
  try {
    if (item?.msgType == 25) {
      return JSON.parse(item?.msgContent);
    }
  } catch (e) {
    return item?.msgContent;
  }
};
const getUrl = async (localUrl) => {
  const message = await getImageBase64(localUrl);
  if (message.code == 200) {
    return message.data;
  } else {
    return "";
  }
};
// const imgUrl = ref("");
// watchEffect(async () => {
//   if (props.picOriginalURL) {
//     imgUrl.value = props.picOriginalURL;
//   } else {
//     imgUrl.value = await getUrl(props.item.localUrl);
//   }
// });

const cancle = async () => {
  emit("update:forwardSessionShow", false);
};
// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    selectList.value.push(val);
  } else {
    selectList.value.forEach((ele, index) => {
      if (
        (val.userId && val.userId == ele.userId) ||
        (val.id && val.id == ele.id)
      ) {
        selectList.value.splice(index, 1);
      }
    });
  }
  nextTick(() => {
    if (selectedListRef.value) {
      selectedListRef.value.scrollTop = selectedListRef.value.scrollHeight;
    }
  });
}
// 点击删除左侧取消选中并且右边删除
function deleSelectFriend(data, i) {
  // 提取 friendList 的数据
  const friends = friendList.value;
  // 遍历每个 friendList 项
  friends.forEach((ele) => {
    // 查找匹配的用户
    const matchedFriend = ele.data.find((res) => {
      if (!data.checkBox) {
        return false;
      }
      if (data.userId) {
        return data.userId == res.userId;
      } else if (data.id) {
        return data.id == res.id;
      } else {
        return false;
      }
    });
    // 如果找到了匹配的用户
    if (matchedFriend) {
      matchedFriend.checkBox = false; // 取消选中
    }
  });
  // 更新 selectList，移除对应的项
  selectList.value = selectList.value.filter((_, index) => index !== i);
  nextTick(() => {
    if (selectedListRef.value) {
      selectedListRef.value.scrollTop = selectedListRef.value.scrollHeight;
    }
  });
}
// 过滤好友列表
const filteredList = computed(() => {
  const searchKeyLower = searkey.value.toLowerCase();

  const fList = friendList.value
    .map((item) => {
      // 保留原始选中状态
      const filteredData = item.data
        .map((ele) => ({
          ...ele,
          checkBox: selectList.value.some(
            (selected) =>
              (ele.userId && ele.userId === selected.userId) ||
              (ele.id && ele.id === selected.id)
          ),
        }))
        .filter(
          (ele) =>
            ele.markName?.toLowerCase().includes(searchKeyLower) ||
            ele.groupName?.toLowerCase().includes(searchKeyLower) ||
            ele.userNick?.toLowerCase().includes(searchKeyLower)
        );

      return filteredData;
    })
    .reduce((p, c, index) => {
      return p.concat(c);
    }, []);

  return fList
    .sort((a, b) => {
      let bIndex = sessionList.value.findIndex(
        (s) => s.thirdID == b.userId || s.thirdID == b.id
      );
      let aIndex = sessionList.value.findIndex(
        (s) => s.thirdID == a.userId || s.thirdID == a.id
      );

      if (aIndex === -1) {
        aIndex = sessionList.value.length + fList.indexOf(a);
      }
      if (bIndex === -1) {
        bIndex = sessionList.value.length + fList.indexOf(b);
      }

      return aIndex - bIndex;
    })
    .sort((a, b) => {
      const sa = sessionList.value.find(
        (s) => s.thirdID == a.userId || s.thirdID == a.id
      );
      const sb = sessionList.value.find(
        (s) => s.thirdID == b.userId || s.thirdID == b.id
      );
      
      if (sa && sb){
        if(sa.isTop == sb.isTop){
          return sb.sessionTime - sa.sessionTime;
        }else{
          return sb.isTop - sa.isTop;
        }
      }
      
      return 0;
    });
});
const submit = async () => {
  if (forwardMsgType.value == FORWARD_MSG_TYPE.MERGED) {
    submitForwardMerged();
  } else {
    submitForwardOneByOne();
  }
};
const submitForwardOneByOne = async () => {
  const messageManager = new MessageManager();
  //获取转发消息
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = props.forwardMsgList;
  if (leaveMessage && leaveMessage.value) {
    messageList.push({
      msgType: MESSAGE_TYPE.TEXT,
      messageType: MESSAGE_TYPE.TEXT,
      msgContent: leaveMessage.value,
    });
  }
  for (let i = 0; i < messageList.length; i++) {
    const { msgContent, msgType, localUrl } = messageList[i];
    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType,
        msgContent,
        localUrl,
      };
      if (ele.markName || ele.userNick) {
        // 好友聊天
        data.chartType = 0;
        data.targetID = ele.userId;
      } else if (ele.groupName) {
        // 群聊
        data.chartType = 1;
        data.targetID = ele.id;
      }
      // const message = getMessage(data);
      if (msgType === 25) {
        data.msgType = 0;
        data.msgContent = JSON.parse(data.msgContent).text;
      }
      const message = messageManager.getMessage(data);
      sendForwardMessage.messageList[i].push(message);
    });
  }
  //发送消息
  messageManager.sendMessage(sendForwardMessage);
  cancle();
  chatStore.setMultiSelect(false);
  ElMessage({
    type: "success",
    message: getI18nPath('forwardSuccess'),
  });
};

const submitForwardMerged = async () => {
  const messageManager = new MessageManager();
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = props.forwardMsgList.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  messageList.forEach((item) => {
    const { msgType } = item;
    const data = {
      ...item,
    };

    if (msgType === MESSAGE_TYPE.QUOTE) {
      data.msgType = 0;
      data.msgContent = JSON.parse(data.msgContent).text;
    }
    sendForwardMessage.messageList.push(data);
  });
  const userList = selectList.value.map((item) => {
    return {
      ...item,
      targetID: item.userId || item.id,
      chartType: item.userId ? 0 : 1,
      msgType: item.msgType,
      clientMessageId: messageIdGenerator(),
      messageId: messageIdGenerator(),
    };
  });

  sendForwardMessage.userList = userList;
  sendForwardMessage.forwardMsgType = FORWARD_MSG_TYPE.MERGED;
  messageManager.sendMessage(JSON.parse(JSON.stringify(sendForwardMessage)));
  // 单独发送留言
  if (leaveMessage && leaveMessage.value) {
    //  单独发送
    const messageManager = new MessageManager();
    //获取转发消息
    const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType: 0,
        msgContent: leaveMessage.value,
      };
      if (ele.markName || ele.userNick) {
        // 好友聊天
        data.chartType = 0;
        data.targetID = ele.userId;
      } else if (ele.groupName) {
        // 群聊
        data.chartType = 1;
        data.targetID = ele.id;
      }
      const message = messageManager.getMessage(data);
      sendForwardMessage.messageList[0].push(message);
    });
    messageManager.sendMessage(sendForwardMessage);
  }
  cancle();
  chatStore.setMultiSelect(false);
  ElMessage({
    type: "success",
    message: getI18nPath('forwardSuccess'),
  });
};
// 转发消息类型
const forwardMsgType = computed(() => {
  return chatStore.forwardMsgType;
});
// 合并转发消息 给组件展示使用
const mergedForwardMsg = ref(null);
const getMergedForwardMsg = async () => {
  const messageList = props.forwardMsgList.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  const userInfo = await getState(`state.userInfo`);
  const msgList = messageList.map((item) => {
    let user = {};
    // 自己发的
    if (item.msgBelong === 0) {
      user = {
        _id: userInfo.id,
        name: userInfo.userName,
        avatar: userInfo.userHeadUrl,
        userGroupNick: "",
        userNick: userInfo.userNick,
      };
    } else {
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: item.userName ?? item.nickName,
        avatar: item.userHeadUrl ?? item.avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: item.userNick ?? "",
      };
    }
    if (item.msgType === MESSAGE_TYPE.QUOTE) {
      item.msgType = 0;
      item.msgContent = JSON.parse(item.msgContent).text;
    }
    const target = {
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      user,
      quoteData: item.quoteData ? JSON.stringify(item.quoteData) : null,
    };
    return target;
  });
  const forwardMsg = {
    objectType: "1",
    msgType: 30,
    msgContent: JSON.stringify(msgList),
  };
  return forwardMsg;
};

onMounted(async () => {
  mergedForwardMsg.value = await getMergedForwardMsg();
});
</script>

<style scoped lang="less">
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 450px;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #d6d6d6 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.contentList {
  /* margin: 35px 0; */
  /* display: flex; */
  /* align-items: center; */

  img {
    width: 30px;
    height: 30px;
    border-radius: 20px;
  }
}

.contentCheckbox {
  width: 32px;
  height: 32px;
}

.header-box {
  width: 36px;
  height: 36px;
}
.header{
  border-radius: 20px;
}
.contentListItem {
  display: flex;
  margin-top: 35px;
  align-items: center;
  max-width: 100%;
  /* 确保不超出父容器 */
  overflow: hidden;

  /* 隐藏超出部分 */
  span {
    white-space: nowrap;
    /* 不换行 */
    overflow: hidden;
    /* 隐藏超出部分 */
    text-overflow: ellipsis;
    /* 超出部分显示为省略号 */
    display: inline-block;
    /* 使得 text-overflow 生效 */
    max-width: 165px;
    /* 设置最大宽度，根据需要调整 */
    flex: 1;
    margin-left: 10px;
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
}

.frientListArr {
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  padding: 0 24px;
  border-left: solid 1px #d6d6d6;
  display: flex;
  flex-direction: column;

  .selectTitle {
    padding-bottom: 20px;
  }

  .frientListArr {
    height: 150px;
    overflow-x: hidden;
    overflow-y: auto;
  }
}

:deep(.el-checkbox__label) {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}

.sessionMsg {
  border-top: 1px #d6d6d6 solid;
  padding: 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .sessionMsgContent {
    white-space: nowrap;
    /* 确保文本在一行内显示 */
    overflow: hidden;
    /* 隐藏超出div范围的文本 */
    text-overflow: ellipsis;
    /* 超出的文本部分显示为点点点 */
  }
}

.notice {
  margin-bottom: 10px;
  max-height: 300px;
  overflow-y: scroll;
}

.contentClass {
  margin-top: 10px;
  padding: 10px 0;
  min-height: 30px;
  border-top: solid 1px #d6d6d6;
}
.image-content {
  text-align: center;
  .el-image {
    border: 1px solid #e4e4e4;
    padding: 10px;
    border-radius: 5px;
  }
}

.friendBox .el-dialog {
  background-color: #f7f7f7;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
  width: 36px;
  height: 36px;
}

.forward-msg-list {
  max-height: 100px;
  overflow-y: auto;
  margin-bottom: 10px;
}

.messageInput {
  // margin-top: 10px;
  padding: 10px 0;
  border-top: 1px solid #e7e7e7;
}

:deep(.forward-message) {
  padding: 10px;
  width: 220px;
  // margin-bottom: 10px;
}
</style>
<style>
.friendBox .el-dialog {
  background-color: #f7f7f7;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
}

.friendBox {
  :deep(.el-dialog) {
    background: #c8c8c8 !important;
  }

  :deep(.el-input__wrapper) {
    border-radius: 15px !important;
  }

  :deep(.el-dialog__header) {
    padding-bottom: 0 !important;
  }

  :deep(.el-checkbox__inner) {
    width: 15px !important;
    height: 15px !important;
    margin-right: 10px;
  }
}

.el-popper.is-tooltip_customized1 {
  max-width: 20%;
  background: #f3f3f3;
  border-radius: 12px;
  box-shadow: 0 0 6px 1px #b0b0b0;
  margin-left: 10px;
  max-height: 400px;
  /* overflow-y: scroll; */
}

.el-popper.is-tooltip_customized1 .el-popper__arrow::before {
  border: 1px solid #c4c1c1;
  background: #f3f3f3;
}
</style>
