<template>
  <div>
    <!-- 合并转发消息 -->
    <div
      class="content-quote forward-message"
      v-if="msgContent.length > 0"
      @click="openHebingMsg('1')"
    >
      <div class="forward-header">
        <span class="forward-title">{{ msgContent[0].user.userNick }}{{ getI18nPath('userMsgHistory') }}</span>
      </div>
      <div class="forward-content">
        <div
          class="forward-item"
          v-for="(msg, index) in msgContent.slice(0, 4)"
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
              {{ msg.user.userNick || '' }}：{{ getMessageTypeText(msg.messageType) }}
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
import { Share } from '@element-plus/icons-vue';
import { computed, ref } from 'vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));

const getMessageTypeText = (msgType) => {
  switch (msgType) {
    case 1:
      return getI18nPath('imgge');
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
    case 71:
      return getI18nPath('systemNotice');
    default:
      return getI18nPath('noSupportMsgType');
  }
};
</script>

<style scoped lang="less">
.forward-message {
  cursor: pointer;
  width: 260px;
  background: #ffffff;
  border-radius: 4px;
  padding: 10px;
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
  font-size: 14px;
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
  font-size: var(--global-font-size);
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
  font-size: 13px;
  line-height: 1.2;
}

.forward-info {
  display: flex;
  align-items: center;
  width: 100%;
  color: #b2b2b2;
  white-space: wrap;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; /* 限制文本显示为2行 */
  overflow: hidden;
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