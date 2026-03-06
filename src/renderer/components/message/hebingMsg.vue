<template>
  <el-dialog
    v-model="dialogVisible"
    :title="`${chatStore.hebingMsgData.title} ${getI18nPath('chatHistory')}`"
    width="600px"
    :close-on-click-modal="false"
    :show-close="true"
    center
    destroy-on-close
    class="hebing-dialog"
    style="border-radius: 9px; background: #f3f3f3"
  >
    <div class="hebing-messages">
      <div v-for="(msg, index) in messages" :key="index" class="message-item">
        <div class="message-header-left" v-if="!isSameUserAsPrevious(index)">
          <img v-if="msg.messageType==71" :src="msg.user.avatar" alt="">
          <CommonAvatarImage v-else class="message-header-left_img" :url="msg.user.avatar" :name="`user-${msg.user._id}`" />
        </div>
        <div class="message-header-left-placeholder" v-else></div>
        <div class="message-header-right">
          <div class="message-header-right_top">
            <div class="user-name">
              <authBadge 
              :nickname="msg.user.userNick"
              :userId="msg.user._id"
              type="user"
              />
            </div>
            <div class="user-time">{{ chatFormatTimestamp(msg.createdAt) }}</div>
          </div>
          <div
            class="message-header-right_bot"
            @contextmenu.prevent="(e) => handleContextMenu(e, msg)"
          >
            <!-- 文本 -->
            <textHebingMsg :msg="msg" v-if="msg.messageType == 0" />
            <!-- 图片 -->
            <imgHebingMsg :msg="msg" :chatItemData="chatItemData" v-else-if="msg.messageType == 1" />
            <!-- 视频 -->
            <videoHebingMsg
              :msg="msg"
              v-else-if="msg.messageType == 13"
              :chatItemData="chatItemData"
              :nowSession="nowSession"
            />
            <!-- 语音 -->
            <voiceHebingMsg :msg="msg" v-else-if="msg.messageType == 2" />
            <!-- 文件 -->
            <fileHebingMsg :nowSession="nowSession" :msg="msg" v-else-if="msg.messageType == 5" />
            <!-- 文章 -->
            <articleHebingMsg :msg="msg" v-else-if="msg.messageType == 69" />
            <!-- 语音通话 -->
            <voiceCallHebingMsg :msg="msg" v-else-if="msg.messageType == 131" />
            <!-- 外部转发 -->
            <outLinkHebingMsg :msg="msg" v-else-if="msg.messageType == 70" />
            <!-- 系统公告 -->
            <systemNoticeHebingMsg :msg="msg" v-else-if="msg.messageType == 71" />
            <div v-else class="noSupportMsgType">{{ getI18nPath('noSupportMsgType') }}</div>
            <!-- 名片 -->
            <!-- <cardHebingMsg :msg="msg" v-if="msg.messageType == 6" /> -->
            <SensitiveWordsCheck :msg="msg" />
          </div>
        </div>
      </div>
    </div>

    <!-- 统一的上下文菜单 -->
    <contextMenuHebing
      ref="contextMenuRef"
      :currentContextContent="currentContextContent"
    />
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useChatStore } from "@/store/pinia";
const dialogVisible = ref(true);
const chatStore = useChatStore();
import { chatFormatTimestamp } from "@/common/utils";
import textHebingMsg from "@/components/message/textHebingMsg.vue";
import videoHebingMsg from "@/components/message/videoHebingMsg.vue";
import imgHebingMsg from "@/components/message/imgHebingMsg.vue";
import voiceHebingMsg from "@/components/message/voiceHebingMsg.vue";
import fileHebingMsg from "@/components/message/fileHebingMsg.vue";
import voiceCallHebingMsg from "@/components/message/voiceCallHebingMsg.vue";
import articleHebingMsg from "@/components/message/articleHebingMsg.vue";
import contextMenuHebing from "@/components/message/contextMenuHebing.vue"; // 确保导入上下文菜单组件
import SensitiveWordsCheck from "@/components/sensitiveWordsCheck.vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import outLinkHebingMsg from "@/components/message/outLinkHebingMsg.vue";
import authBadge from "@/components/authBadge.vue";
import systemNoticeHebingMsg from "@/components/message/systemNoticeHebingMsg.vue";
// import cardHebingMsg from "./cardHebingMsg.vue";

// 添加上下文菜单相关变量
const contextMenuRef = ref(null);
const currentContextContent = ref({});

// 处理上下文菜单
const handleContextMenu = (event, msg) => {
  // 根据消息类型设置不同的内容
  if (msg.messageType === 0) {
    // 文本消息
    currentContextContent.value = msg;
    contextMenuRef.value.show(event.clientX, event.clientY);
  } else if (msg.messageType === 1) {
    // 图片消息
    currentContextContent.value = msg;
    contextMenuRef.value.show(event.clientX, event.clientY);
  } else if([5,13].includes(msg.messageType)){
    // 文件消息
    currentContextContent.value = msg;
    contextMenuRef.value.show(event.clientX, event.clientY);
  } else {
    // 其他类型消息，可以根据需要扩展
    currentContextContent.value = {};
  }
  // 显示上下文菜单
};

// 判断是否是同一用户的连续消息
const isSameUserAsPrevious = (currentIndex) => {
  if (currentIndex === 0) return false;
  const currentMsg = messages.value[currentIndex];
  const previousMsg = messages.value[currentIndex - 1];
  // console.log(2222,previousMsg,messages.value,currentIndex)
  return currentMsg.user.name === previousMsg.user.name;
};

// 监听 store 中的显示状态
watch(
  () => chatStore.hebingMsgData.show,
  (newVal) => {
    dialogVisible.value = newVal;
  },
  { immediate: true }
);

watch(dialogVisible, (newVal) => {
  if (!newVal) {
    handleClose();
  }
});


const messages = computed(() => chatStore.hebingMsgData.messages || []);
const chatItemData = computed(() => chatStore.hebingMsgData.data || []);
const nowSession = computed(()=> chatStore.hebingMsgData.nowSession || {})
const handleClose = () => {
  dialogVisible.value = false;
  chatStore.setHebingMsgData({ show: false, messages: [] });
};

// const getMessageTypeText = (msgType) => {
//   switch (msgType) {
//     case 1:
//       return "[图片]";
//     case 2:
//       return "[语音]";
//     case 5:
//       return "[文件]";
//     case 6:
//       return "[名片]";
//     case 13:
//       return "[视频]";
//     case 69:
//       return "[文章]";
//     case 131:
//       return "[语音通话]";
//     default:
//       return "暂不支持的消息类型";
//   }
// };
const showMenu = ref(false);
// const handleMouseUp = () => {
//   const selection = window.getSelection();
//   if (selection.toString().trim()) {
//     selectedContent.value = selection.toString();
//   }
// };
// 点击其他地方关闭菜单
const handleClickOutside = (event) => {
  // 检查点击是否在菜单外部
  if (contextMenuRef.value && typeof contextMenuRef.value.hide === "function") {
    // 调用菜单组件的hide方法
    contextMenuRef.value.hide();
  }
  showMenu.value = false;
};
onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.hebing-dialog {
  background: #F3F3F3 !important;
  :deep(.el-dialog__header) {
    margin: 0;
    padding: 15px 20px;
    border-bottom: 1px solid #eee;
    .el-dialog__title {
      font-size: var(--global-font-size);
      font-weight: 500;
      color: #333;
    }
  }
  :deep(.el-dialog__body) {
    padding: 0;
  }
}

.hebing-messages {
  max-height: 450px;
  overflow-y: auto;
  padding: 0 20px;

  .message-item {
    padding: 8px 0;
    display: flex;

    .message-header {
      margin-bottom: 4px;

      .user-name {
        font-size: calc(var(--global-font-size) * 0.8125);
        color: #999;
      }
    }

    .message-content {
      color: #333;
      font-size: var(--global-font-size);
      line-height: 1.6;
      word-break: break-all;
      margin: 0;
    }
  }
}
.message-header-left {
  width: 40px;
  height: 40px;
  margin-right: 10px;
  flex-shrink: 0;
  img {
    width: 100%;
    height: 100%;
    border-radius: 10px;
  }
}
.message-header-left-placeholder {
  width: 40px;
  margin-right: 10px;
  flex-shrink: 0;
}
.message-header-right {
  display: flex;
  flex-direction: column;
  flex: 1;
  border-bottom: 1px #e7e7e7 solid;
}
.message-header-right_top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 400;
  font-size: var(--global-font-size);
  color: #aaaaaa;
}
.el-message-box__message p {
  white-space: break-spaces !important;
}
.noSupportMsgType{
  padding: 10px 0;
}

</style>
