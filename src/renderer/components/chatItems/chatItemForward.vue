<template>
  <div>
    <!-- 合并转发消息 -->
    <div
      class="content-quote forward-message"
      v-if="messages.length > 0"
      @click="handleForwardClick('1')"
    >
      <div class="forward-header">
        <span class="forward-title">{{ getMessageSenders }}{{ getI18nPath('userForward') }}</span>
      </div>
      <div class="forward-content">
        <div
          class="forward-item"
          v-for="(msg, index) in messages.slice(0, 4)"
          :key="index"
        >
          <div class="forward-info">
            <div
              class="forward-name"
              v-if="msg.messageType == 0 || msg.messageType == 25"
            >
              <span class="user-name">{{ msg.user.userNick || '' }}</span>：
              <span class="message-text">{{ msg.text }}</span>
            </div>
            <div class="forward-text" v-else>
              {{ msg?.user?.userNick || '' }}：{{ getMessageTypeText(msg.messageType) }}
            </div>
          </div>
        </div>
      </div>
      <p class="forward-footer">{{ getI18nPath('msgHistory') }}</p>
    </div>
    <!-- 兼容之前的老数据 -->
    <div v-else>
      {{ getI18nPath('noSupportMsgTips') }}
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  },
  nowSession: {
    type: Object,
    required: true
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
});

// 处理合并转发消息的点击
const handleForwardClick = (num) => {
  if (props.multiSelect) {
    return null;
  }
  return openHebingMsg(num);
};

const chatStore = useChatStore();

const messages = computed(() => {
  if (!props.chatItem?.msgContent) return [];
  try {
    let parsed = [];
    if (Array.isArray(props.chatItem.msgContent)) {
      parsed = props.chatItem.msgContent;
    } else if (props.chatItem.msgType == 30 && typeof props.chatItem.msgContent === "string") {
      parsed = JSON.parse(props.chatItem.msgContent) || [];
    } else {
      return [];
    }
    const transParsed = parsed.map((e) => {
      let originAuthor = null;
      const originStr = e.messageOrigin || e.messageOriginAuthor;
      if (originStr) {
        if (typeof originStr === "object") {
          originAuthor = originStr;
        } else {
          try {
            originAuthor = JSON.parse(originStr);
          } catch (error) {
            console.error("Parsing messageOrigin failed:", error);
          }
        }
      }
      return {
        ...e,
        // 记录外层的消息id
        originClientMsgID: props.chatItem.clientMsgID,
        isForward: true,
        msgContentJson: e.msgContent ? JSON.parse(e.msgContent) : {},
        originAuthor: originAuthor,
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
});

const getMessageTypeText = (msgType) => {
  switch (msgType) {
    case 1:
      return getI18nPath('image');
    case 2:
      return getI18nPath('voice');
    case 5:
      return getI18nPath('file');
    case 6:
      return getI18nPath('card');
    case 13:
      return getI18nPath('audio');
    case 69:
      return getI18nPath('article');
    case 131:
      return getI18nPath('voiceCall');
    case 70:
      return getI18nPath('outLink');
    case 71:
      return getI18nPath('systemNotice');
    default:
      return getI18nPath('noSupportMsgType');
  }
};

// 打开合并转发
const openHebingMsg = (num) => {
  if (num == 1) {
    //正常点击的合并转发消息
    if (messages.value && messages.value.length > 0) {
      chatStore.setHebingMsgData({
        show: true,
        messages: messages.value,
        title: getMessageSenders.value,
        data: props.chatItem,
        nowSession: props.nowSession,
        msgRiskInfo: props.chatItem.msgRiskInfo,
      });
    }
  }
};

// 合并转发上的名字tilte展示
const getMessageSenders = computed(() => {
  // 处理普通合并转发消息
  if (!messages.value || messages.value.length === 0) return "";
  const hasGroupNick = messages.value.some((msg) => msg.user?.userGroupNick);
  if (hasGroupNick) {
    return getI18nPath('groupChat');
  }
  // 只用userNick
  const uniqueUsers = new Set(
    messages.value.map(
      (msg) => msg.user?.userNick ?? ''
    )
  );
  const userArray = Array.from(uniqueUsers);
  return processUserArray(userArray);
});

// 抽取公共的用户数组处理逻辑
const processUserArray = (userArray) => {
  if (!userArray || userArray.length === 0) {
    return getI18nPath('groupChat');
  }

  // 直接返回第一个用户名
  if (userArray.length === 1) {
    return userArray[0];
  }

  if (userArray.length === 2) {
    if(userArray[1]){
      return `${userArray[0]} ${getI18nPath('and')} ${userArray[1]}`;
    }else{
      return userArray[0];
    }
  }

  return getI18nPath('groupChat');
};
</script>

<style scoped lang="less">
.forward-message {
  min-width: 220px;
  cursor: pointer;
  max-width: 260px;
  background: #ffffff;
  border-radius: 4px;
}

.forward-header {
  padding: 6px 0 4px;
  display: flex;
  align-items: center;
}

.forward-footer {
  border-top: 0.5px solid #f2f2f2;
  padding-top: 10px;
  color: #b2b2b2;
  font-size: 14px;
  margin-top: 5px;
}

.forward-title {
  font-size: var(--global-font-size);
  color: #191919;
  white-space: nowrap; /* 不换行 */
  overflow: hidden; /* 隐藏超出部分 */
  text-overflow: ellipsis;
  padding-bottom: 2px;
}

.forward-content {
  max-height: 105px;
  overflow: hidden;
  padding-bottom: 5px;
}

.forward-item {
  align-items: flex-start;
  justify-content: center;
}

.forward-item:last-child {
  margin-bottom: 0;
}

.forward-text {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-bottom: 2px;
  color: #b2b2b2;
  font-size: calc(var(--global-font-size) * 0.8125);
  line-height: 1.2;
}

.forward-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  color: #b2b2b2;
  white-space: wrap;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; /* 限制文本显示为2行 */
  overflow: hidden;
}

.forward-origin {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.forward-name {
  flex-wrap: wrap;
  align-items: flex-start;
  word-break: break-all;
  padding: 1px 0;
  line-height: 1.3;
  color: #b2b2b2;
  font-size: calc(var(--global-font-size) * 0.8125);
  font-family: PingFang SC;
  font-weight: normal;
  
  .user-name {
    white-space: nowrap;
    margin-right: 2px;
    display: inline;
  }

  .message-text {
    flex: 1;
    min-width: 0;
    word-break: break-all;
    display: inline;
    overflow: hidden;
  }
}
</style> 