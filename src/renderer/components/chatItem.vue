<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import useNowSession from "@/hook/useNowSeesion";
import AvatarImage from "@/components/AvatarImage.vue";
import { useChatStore } from "@/store/pinia";
import { chatFormatTimestamp } from "@/common/utils";
import { useAsyncData } from "@/api";
import { getUserInfo, getState } from "@/store";
import LoadingComponent from "./LoadingComponent.vue";
import WarnComponent from "./WarnComponent.vue";
import { ElMessage } from "element-plus";
const { nowSession } = useNowSession();
const props = defineProps(["chatItem", "lastItemTime"]);
const chatStore = useChatStore();
import { MESSAGE_TYPE } from "@/constants";
import ChatItemText from "./chatItems/chatItemText.vue";
import ChatItemImage from "./chatItems/chatItemImage.vue";
import ChatItemVideo from "./chatItems/chatItemVideo.vue";
import ChatItemFile from "./chatItems/chatItemFile.vue";
import ChatItemVoice from "./chatItems/chatItemVoice.vue";
import ChatItemCard from "./chatItems/chatItemCard.vue";
import ChatItemArticle from "./chatItems/chatItemArticle.vue";
import ChatItemCall from "./chatItems/chatItemCall.vue";
import ChatItemForward from "./chatItems/chatItemForward.vue";
import ChatItemQuote from "./chatItems/chatItemQuote.vue";

const isShowTime = ref(false);
const timeout = 2 * 60 * 1000;
if (props.lastItemTime === false) {
  isShowTime.value = true;
} else {
  if (props.chatItem.msgTime - props.lastItemTime.msgTime > timeout) {
    isShowTime.value = true;
  }
}

//右键增强菜单
const showMenu = (event, item) => {
  chatStore.setChatItem(item);
  chatStore.setContextMenu({
    show: true,
    x: event.pageX - 50,
    y: event.pageY,
  });
};

const reEdit = (withdrawText) => {
  chatStore.setWithdrawText(withdrawText);
};

const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  const friendListObj = (await getState("fiendList")) || [];
  const friend =
    friendListObj
      .flatMap((friend) => friend.data)
      .find((item) => item.userId === id) || null;
  const reData = {
    userId: id,
  };
  let userUserInfoObj = await useAsyncData("userUserInfo", reData);
  if (userUserInfoObj.resultCode === "200") {
    if (friend) {
      userUserInfoObj.content.data.markName = objInfo.markName;
      userUserInfoObj.content.data.userNick =
        userUserInfoObj.content.data.userNick || objInfo.nickName;
      const userInfoCardObj = {
        show: true,
        x: event.pageX,
        y: event.pageY,
        userInfo: {
          isFriend: true,
          isMe: userInfo.id == id ? true : false,
          ...userUserInfoObj.content.data,
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    } else {
      const userInfoCardObj = {
        show: userInfo.id == id ? false : true,
        x: userInfo.id != id ? event.pageX : event.pageX - 300,
        y: event.pageY,
        userInfo: {
          isFriend: false,
          isMe: userInfo.id == id ? true : false,
          ...userUserInfoObj.content.data,
          userNick: objInfo.nickName,
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    }
  }
};
// 左键点击事件
const startLongPress = async (event, item, objInfo) => {
  showCard(event, item, objInfo);
};
// 右键点击事件
const stopRightLongPress = async (event, friendId, objInfo) => {
  const userInfo = await getUserInfo();
  // 如果群组点击自己直接return
  if (nowSession.value.thirdType == 0 || userInfo.id == friendId) return;
  const friendListObj = (await getState("fiendList")) || [];
  const friend =
    friendListObj
      .flatMap((friend) => friend.data)
      .find((item) => item.userId === friendId) || null;
  if (friend?.userId) {
    objInfo.isFriend = true;
  } else {
    objInfo.isFriend = false;
  }
  chatStore.setChatItem(objInfo);
  chatStore.setContextMenu({
    avatarRightShow: true,
    x: event.pageX,
    y: event.pageY,
  });
};

const messages = computed(() => {
  if (props.chatItem.msgType == 30 && props.chatItem.msgContent) {
    try {
      // 检查msgContent是否为字符串类型
      if (typeof props.chatItem.msgContent !== "string") {
        return [];
      }
      const parsed = JSON.parse(props.chatItem.msgContent) || [];
      const transParsed = parsed.map((e) => {
        return {
          ...e,
          // 记录外层的消息id
          originClientMsgID: props.chatItem.clientMsgID,
          isForward: true,
          msgContentJson: e.msgContent ? JSON.parse(e.msgContent) : {},
        };
      });
      // 检查解析结果是否为数组
      if (Array.isArray(transParsed)) {
        return transParsed;
      } else {
        console.warn("解析后的msgContent不是数组类型:", parsed);
        return []; // 返回空数组
      }
    } catch (error) {
      console.error("解析 msgContent 时出错:", error);
      return []; // 返回空数组
    }
  }
});

// 在 onMounted 中初始化检查
onMounted(async () => {
  document.removeEventListener("click", handleLinkClick);
  document.addEventListener("click", handleLinkClick);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", handleLinkClick);
});
// 处理链接点击的函数
const handleLinkClick = async (event) => {
  // 检查点击的元素是否是我们的链接
  if (event.target.classList.contains("message-link")) {
    // 阻止默认行为
    event.preventDefault();
    event.stopPropagation();

    // 获取存储在data-url属性中的URL
    const url = event.target.getAttribute("data-url");

    try {
      // 验证URL
      new URL(url);
      // 使用一个标志变量防止重复打开
      if (!window._isOpeningLink) {
        window._isOpeningLink = true;
        // 使用electron的shell模块打开链接
        window.api.openExternal(url).finally(() => {
          // 操作完成后重置标志
          setTimeout(() => {
            window._isOpeningLink = false;
          }, 1000); // 设置一个延迟，防止快速点击
        });
      }
    } catch (e) {
      console.error("无效的URL:", url);
      ElMessage.error("无效的链接");
    }
  }
};

const contentTextStyle = computed(() => {
  let background = "";
  let marginTop = "";
  const chatItem = props.chatItem;
  if (
    chatItem.msgBelong === 0 &&
    (chatItem.msgType === MESSAGE_TYPE.CARD ||
      chatItem.msgType === MESSAGE_TYPE.ARTICLE ||
      chatItem.msgType === MESSAGE_TYPE.IMAGE ||
      chatItem.msgType == MESSAGE_TYPE.VIDEO ||
      chatItem.msgType == MESSAGE_TYPE.FORWARD)
  ) {
    background = "#fff";
  } else if (chatItem.msgType == MESSAGE_TYPE.QUOTE) {
    background = "transparent";
  }
  if (nowSession.thirdType === 0 && chatItem.msgBelong == 1) {
    marginTop = "6px";
  }
  return {
    background: background,
    marginTop: marginTop,
  };
});
</script>
<template>
  <div class="chat-item-box" v-if="chatItem">
    <p
      class="chat-item-time"
      v-if="
        isShowTime &&
        chatItem.msgContent &&
        chatItem.msgType !== MESSAGE_TYPE.GROUPANNOUNCEMENT
      "
    >
      {{ chatFormatTimestamp(chatItem.msgTime) }}
    </p>
    <div
      v-if="chatItem.msgType === MESSAGE_TYPE.REVOKE"
      class="chat-item-revoke"
    >
      <!-- 撤回消息 -->
      <p>
        {{
          `${chatItem.msgBelong === 1 ? chatItem.nickName : "你"}撤回了一条消息`
        }}<span
          @click="reEdit(chatItem.msgContent)"
          v-if="chatItem.msgState === 4"
          >重新编辑</span
        >
      </p>
    </div>
    <div
      v-if="chatItem.msgType === MESSAGE_TYPE.GROUPANNOUNCEMENT"
      class="chat-item-revoke"
    >
      <!-- 修改群名称消息 -->
      <p>{{ chatItem.msgContent }}</p>
    </div>

    <div
      :class="{
        'chat-item': true,
        'chat-item-right': chatItem.msgBelong === 0,
      }"
      v-else-if="
        chatItem.msgType !== MESSAGE_TYPE.REVOKE &&
        chatItem.msgContent &&
        chatItem.msgType !== MESSAGE_TYPE.GROUPANNOUNCEMENT &&
        chatItem.msgType !== MESSAGE_TYPE.CHANGEDGROUPNAME
      "
    >
      <div class="avatar">
        <AvatarImage
          :src="chatItem.avatar"
          @click="(e) => startLongPress(e, chatItem.senderID, chatItem)"
          @contextmenu.prevent="
            stopRightLongPress($event, chatItem.senderID, chatItem)
          "
        />
      </div>
      <div class="content">
        <div
          :class="{
            chatItemClass: true,
            chatItemClassRight: chatItem.msgBelong === 0,
          }"
        >
          <!-- 发送中loading -->
          <div
            :class="{
              'self-left': true,
              'self-left-right': chatItem.msgBelong === 1,
              'self-left-left': chatItem.msgBelong === 0,
            }"
          >
            <div
              class="self-loading"
              v-if="
                chatItem.msgState === 1 &&
                chatItem.msgType != MESSAGE_TYPE.FILE &&
                chatItem.msgBelong == 0 &&
                chatItem.msgType != MESSAGE_TYPE.VIDEO &&
                chatItem.msgBelong == 0
              "
            >
              <LoadingComponent />
            </div>
            <div class="self-loading">
              <WarnComponent
                :chatItem="chatItem"
                v-if="chatItem.msgState === 3"
              />
            </div>
          </div>
          <div
            class="content-nick"
            v-if="chatItem.msgBelong !== 0 && nowSession.thirdType == 1"
          >
            <span
              v-if="nowSession.thirdType == 1 && chatItem.userName"
              class="userCid"
              :style="{
                width: 90,
                padding: 0,
                display: 'inline-block',
                color:
                  chatItem.isDeputyGroupMaster == 1
                    ? '#07C160'
                    : chatItem.isGroupMaster == 1
                      ? '#EF872B'
                      : '',
              }"
              >{{ chatItem.userName }}</span
            >

            {{ chatItem.markName || chatItem.nickName || chatItem.userNick }}
          </div>
          <div
            class="content-box"
            :style="contentTextStyle"
            @contextmenu.prevent="showMenu($event, chatItem)"
          >
            <!-- 消息类型组件 -->
            <ChatItemText
              v-if="chatItem.msgType === MESSAGE_TYPE.TEXT"
              :chatItem="chatItem"
            />
            <ChatItemImage
              v-else-if="chatItem.msgType === MESSAGE_TYPE.IMAGE"
              :chatItem="chatItem"
              :nowSession="nowSession"
            />
            <ChatItemVideo
              v-else-if="chatItem.msgType === MESSAGE_TYPE.VIDEO"
              :chatItem="chatItem"
              :nowSession="nowSession"
            />
            <ChatItemFile
              v-else-if="chatItem.msgType === MESSAGE_TYPE.FILE"
              :chatItem="chatItem"
              :nowSession="nowSession"
            />
            <ChatItemVoice
              v-else-if="chatItem.msgType === MESSAGE_TYPE.VOICE"
              :chatItem="chatItem"
            />
            <ChatItemCard
              v-else-if="chatItem.msgType === MESSAGE_TYPE.CARD"
              :chatItem="chatItem"
            />
            <ChatItemArticle
              v-else-if="chatItem.msgType === MESSAGE_TYPE.ARTICLE"
              :chatItem="chatItem"
            />
            <ChatItemForward
              v-else-if="chatItem.msgType === MESSAGE_TYPE.FORWARD"
              :chatItem="chatItem"
              :nowSession="nowSession"
            />
            <ChatItemQuote
              v-else-if="chatItem.msgType === MESSAGE_TYPE.QUOTE"
              :chatItem="chatItem"
              :nowSession="nowSession"
            />
            <ChatItemCall
              v-else-if="
                chatItem.msgType === MESSAGE_TYPE.VOICECALL ||
                chatItem.msgType === 130 ||
                chatItem.msgType === 131
              "
              :chatItem="chatItem"
            />

            <!-- 特殊处理 -->
            <div v-else-if="chatItem.msgType == 30 && !messages?.length">
              暂不支持该消息，请前往移动端查看
            </div>
            <div class="content-quote" v-else>
              <p class="content-text">暂不支持消息类型，请前往移动端查看</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="less">
.self-left {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;

  &.self-left-right {
    top: 50%;
    transform: translateY(-50%);
    left: auto;
    right: -35px;
  }
}
.self-left-left {
  left: -25px;
}

:deep(.el-loading-spinner) {
  font-size: 10px; /* 将 30px 替换为你想要的大小 */
}
.chat-item-box {
  pre {
    white-space: pre-wrap;
    overflow-wrap: break-word; /* 允许长单词换行 */
  }
  width: 100%;
  // margin-top: 12px;
  padding-top: 15px;
  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
  .el-image {
    .el-icon {
      color: #fff;
      animation: rotate 2s linear infinite; /* 持续旋转动画 */
    }
  }

  .chat-item-time {
    width: 100%;
    text-align: center;
    font-size: 12px;
    color: #aaa;
    padding-bottom: 10px;
  }

  .chat-item-revoke {
    width: 100%;
    text-align: center;

    p {
      width: 100%;
      font-size: 14px;
      color: #aaa;
      line-height: 36px;
      padding: 10px 0;

      span {
        color: #3d8af5;
        cursor: pointer;
      }
    }
  }

  .chat-item {
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    width: 100%;
    position: relative;

    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      margin: 6px;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
      }
    }

    .content {
      width: calc(100% - 44px);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: flex-start;

      .content-nick {
        font-size: 14px;
        color: #aaa;
        padding: 6px 0 5px 4px;
        height: 14px;
        // margin-bottom: 10px;
      }
      .chatItemClass {
        max-width: 60%;
        position: relative;
        // flex-direction: column;
      }
      .chatItemClassRight {
        display: flex;
        align-items: center;
      }
      .content-box {
        border-radius: 10px;
        box-sizing: border-box;
        padding: 12px;
        background-color: #fff;
        overflow: hidden;
        display: inline-block;
        max-width: 100%;
        // margin-top: 6px;
        // width: 100%;
        // position: relative;

        .content-text {
          width: 100%;
          white-space: pre-wrap;
          word-wrap: break-word;
          color: #1a1a1a;
          font-size: 14px;
          line-height: 20px;
          user-select: text;

          .more {
            color: #3d8af5;
            cursor: pointer;
          }
        }

        .content-img {
          width: auto;
          height: auto;
          max-width: 100%;
          max-height: 400px;
          cursor: pointer;
          display: block;
          object-fit: contain;
          :deep(.el-image-viewer__wrapper) {
            top: 5% !important;
            left: 5% !important;
            position: fixed;
            right: 0;
            /* top: 0; */
            width: 90% !important;
            height: 90% !important;
            background: #fff;
            border-radius: 10px;
          }
          :deep(.el-image-viewer__mask) {
            background: transparent;
            opacity: 0;
          }
        }

        .content-video {
          max-width: 100%;
          // display: flex;
          // align-items: center;
          // justify-content: center;
          max-height: 200px;
          // object-fit: cover;
        }
        .content-video1 {
          max-width: 400px;
          max-height: 700px;
          border-radius: 4px;
        }

        .content-file {
          display: flex;
          flex-direction: row-reverse;
          align-items: flex-start;
          justify-content: space-between;
          z-index: 1;

          .content-file-info {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: space-between;
            margin-right: 20px;
            .filename {
              font-size: 15px;
              color: #191919;
              line-height: 20px;
              margin-bottom: 10px;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: break-spaces;
            }

            .filesize {
              font-size: 14px;
              color: #b2b2b2;
            }
          }

          .img-filetype {
            width: 35px;
            height: 46px;
            position: relative;
            cursor: pointer;
            flex-shrink: 0;
            img {
              width: 100%;
              height: 100%;
            }

            .percentage-box {
              width: 100%;
              height: 100%;
              box-sizing: border-box;
              padding-top: 9px;
              padding-left: 1px;
              position: absolute;
              top: 0;
              left: 0;
              background-color: rgba(0, 0, 0, 0.3);

              .percentage-value {
                display: inline-block;
                width: 23px;
                font-size: 12px;
                color: #fff;
                text-align: center;
                line-height: 23px;
                margin-left: -30%;
              }

              .download {
                width: 23px;
                height: 23px;
                color: #b2b2b2;
                position: absolute;
                top: 17px;
                left: 6px;
                cursor: pointer;
              }
            }
          }
        }

        .content-voice {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          cursor: pointer;

          .icon-voice {
            width: 16px;
            height: 16px;
          }
          .rotate-180 {
            transform: rotate(180deg);
          }

          .voice-time {
            font-size: 14px;
            line-height: 20px;
            margin-left: 5px;
          }
        }
        .voice-time {
          font-size: 14px;
          line-height: 20px;
        }

        .content-card {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          cursor: pointer;

          .card-info {
            display: flex;
            align-items: center;

            .card-avatar {
              width: 48px;
              height: 48px;
              border-radius: 13px;
            }

            .card-info-box {
              width: 200px;
              height: 44px;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              margin-left: 10px;

              .card-nick {
                font-size: 16px;
                color: #191919;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                padding-bottom: 2px;
              }

              .card-id {
                font-size: 12px;
                color: #999;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
            }
          }

          .card-text {
            width: 100%;
            font-size: 14px;
            color: #999;
            border-top: 1px solid #a0a0a82f;
            padding-top: 10px;
            margin-top: 10px;
          }
        }

        .content-article {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          cursor: pointer;

          .article-info {
            display: flex;
            align-items: center;
            justify-content: space-between;

            .article-preview {
              width: 200px;
              height: 48px;
              /* 高度设置为2行的高度，具体数值根据行高调整 */
              font-size: 14px;
              line-height: 24px;
              /* 行高 */
              overflow: hidden;
              text-overflow: ellipsis;
              display: -webkit-box;
              -webkit-line-clamp: 2;
              /* 限制显示的行数为2行 */
              -webkit-box-orient: vertical;
              word-wrap: break-word;
              /* 确保单词在达到指定宽度时换行 */
              white-space: normal;
              /* 确保文本在达到指定宽度时换行 */
            }

            .article-img {
              width: 48px;
              height: 48px;
            }
          }

          .article-userinfo {
            display: flex;
            align-items: center;
            justify-content: flex-start;
            width: 100%;
            border-top: 1px solid #a0a0a82f;
            padding-top: 10px;
            margin-top: 10px;

            .article-userheader {
              width: 16px;
              height: 16px;
              border-radius: 50%;
            }

            .article-username {
              font-size: 14px;
              color: #191919;
              margin-left: 5px;
            }
          }
        }

        .content-call {
          font-size: 14px;
          color: #1a1a1a;
          line-height: 20px;
        }
      }
    }
  }

  .chat-item-right {
    flex-direction: row-reverse;
    .avatar {
      margin-top: 0;
    }

    .content {
      align-items: flex-end;
      .content-box {
        background-color: #3d8af5;

        .content-file {
          width: calc(100% + 28px);
          min-width: 200px;
          padding: 12px;
          box-sizing: border-box;
          background-color: #fff;
          margin: -14px;
        }
      }
    }
  }
  .userCid {
    padding: 5px 8px;
    background: #ededed;
    border-radius: 3px;
  }
}
.error-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8); /* 可选：添加背景色以提高可读性 */
}
.custom-message-box {
  white-space: pre-wrap;
  white-space: break-spaces;
}
:deep(.el-message-box) {
  max-height: 600px !important;
  overflow-y: scroll !important;
}

:deep(.el-dialog__body) {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-progress__text) {
  min-width: 0 !important;
  width: 100% !important;
}

.rotated {
  transform: rotate(180deg);
}

:deep(.message-link) {
  color: blue;
  text-decoration: underline;
  cursor: pointer;
}
:deep(.message-link:hover) {
  opacity: 0.8;
}
</style>
<style>
.el-message-box__message {
  width: 400px !important;
  max-height: 500px !important;
  overflow-y: scroll !important;
}
.el-message-box__message p {
  white-space: pre-wrap !important;
  white-space: break-spaces !important;
}
/* 全局样式文件 */
.custom-message-box .el-message-box__message {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  cursor: text;
}

/* 优化文本显示 */
.custom-message-box .el-message-box__content {
  white-space: pre-wrap;
  word-break: break-word;
  padding: 10px;
  line-height: 1.4;
}
</style>
