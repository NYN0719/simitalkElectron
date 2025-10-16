<template>
  <div
    v-if="[
      MESSAGE_TRANSLATE_STATUS.TRANSLATING,MESSAGE_TRANSLATE_STATUS.TRANSLATED ,MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED
    ].includes(chatItem.messageTranslateStatus)
    "
    class="translate-content-wrapper"
    :class="{ isRight: chatItem.msgBelong === 0 }"
    :style="{  pointerEvents: multiSelect ? 'none' : 'auto' }"
  >
    <div class="translate-content">
      <div class="translate-status" v-if="chatItem.messageTranslateStatus === MESSAGE_TRANSLATE_STATUS.TRANSLATING">
        <span
          class="translate-status-icon"
        >
        </span>
      </div>
      <div class="content-text" v-if="chatItem.messageTranslateStatus === MESSAGE_TRANSLATE_STATUS.TRANSLATED">
        <div
          class="translate-content-text"
          v-html="formattedMessage"
        >
        </div>
      </div>
      <!-- 翻译失败 -->
      <div
        class="translate-content-text translate-content-text-failed"
        @click="handleTranslateRetry"
        v-if="chatItem.messageTranslateStatus === MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED"
      >
        {{ getI18nPath("translateFailed") }}
        <el-icon><Refresh /></el-icon>
      </div>

      <div class="translate-content-tools" >
        <div class="translate-content-tools-left" >
          <template v-if="!isMySelf">
            <span>{{ getI18nPath("auto") }}</span>
            <el-switch
              :model-value="chatStore.autoTranslate"
              size="small"
              @change="handleAutoTranslateChange"
            />
          </template>
        </div>
       <div class="translate-content-tools-right">
        <span @click="handleTranslatOriginal" class="original-text"
        >
          <el-icon><Refresh /></el-icon>
          {{ getI18nPath("original") }}
        </span>
        <TranslateLanguageSelect @change="handleTranslateLanguageChange" type="chatItem" />
       </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed,onMounted,watch } from "vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import useTranslate from "@/hook/useTranslate";
import DOMPurify from 'dompurify';
import { useChatStore } from "@/store/pinia";
import TranslateLanguageSelect from "@/components/TranslateLanguageSelect.vue";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api/index";
import eventBus from "@/common/utils/eventBus.js";
import { MESSAGE_TRANSLATE_STATUS } from '@/constants'
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;
const chatStore = useChatStore();
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
  multiSelect: {
    type: Boolean,
    default: false,
  },
});


const formattedMessage = computed(() => {
  if (props.chatItem.msgType !== 0 || !props.chatItem.messageTranslateContent) {
    return props.chatItem.messageTranslateContent;
  }

  // 链接正则表达式，匹配http/https开头的链接
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]+)*)?/g;

  // 替换文本中的链接为可点击的HTML
  const formattedText = props.chatItem.messageTranslateContent.replace(urlRegex, (url) => {
    // 验证URL格式
    try {
      new URL(url);
      // 使用data-url属性存储URL，而不是直接在onclick中使用
      return `<a href="javascript:void(0)" data-url="${url}" class="message-link">${url}</a>`;
    } catch (e) {
      // 如果URL格式无效，返回原始文本
      return url;
    }
  });

  // 使用DOMPurify消毒HTML内容
  return DOMPurify.sanitize(formattedText,{
    ALLOWED_TAGS: ['a'], // 空数组表示不允许任何标签
    KEEP_CONTENT: true // 保留标签内的文本内容
  });
});
const isMySelf = computed(() => {
  return props.chatItem.msgBelong === 0;
});
const handleTranslateRetry = () => {
  const { translate } = useTranslate();
  translate({
    messageId: props.chatItem.clientMsgID,
    nowSession: chatStore.nowSession,
    chatItem: props.chatItem,
  });
};
const handleTranslateLanguageChange = async (language) => {
  // 翻译语言变化，清除所有的翻译状态(所有会话的)，并重新翻译,
  await chatStore.clearTableMsgTranslateStatus();
  const { translate } = useTranslate();
  translate({
    messageId: props.chatItem.clientMsgID,
    nowSession: chatStore.nowSession,
    chatItem: props.chatItem,
    targetLanguage: language,
  });
  // todo 清除之前的翻译状态，页面高度会变小，当前翻译消息的位置会变化，需优化
  // 滚动到消息位置
  eventBus.emit("scrollToMessage", props.chatItem.clientMsgID);
};
// 原文
const handleTranslatOriginal = () => {
  chatStore.setTranslateMsg(props.chatItem.clientMsgID,0,'')
};
// 会话自动翻译开关
const handleAutoTranslateChange = async (value) => {
  const { setSessionAutoTranslate } = useTranslate();
  await setSessionAutoTranslate(chatStore.nowSession.thirdID,value)
  chatStore.setChatAutoTranslate(value)
  // 群组
  if(chatStore.nowSession.thirdType===1){
    const userInfo = await getUserInfo();
    const data = {
      userId: userInfo.id,
      groupId: chatStore.nowSession.thirdID,
      autoTranslate:value?1:0,
    };
    await useAsyncData("groupUpdateUserSetting", data);
  }
};
// 获取会话自动翻译开关
const getSessionAutoTranslate = async () => {
  const { getSessionAutoTranslate } = useTranslate();
  await getSessionAutoTranslate(chatStore.nowSession.thirdID,chatStore.nowSession.thirdType);
};

onMounted(() => {
   getSessionAutoTranslate()
});
// 网络变化时，如果正在翻译，则重新翻译
watch(()=>online.value,(val)=>{
  if(val&&props.chatItem.messageTranslateStatus===MESSAGE_TRANSLATE_STATUS.TRANSLATING){
    handleTranslateRetry()
  }
})
</script>

<style scoped lang="less">
.translate-content-wrapper {
  display: flex;
}
.translate-content {
  min-width: 320px;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 10px;
  width: auto;
  max-width: 60%;
  padding: 12px;
  margin: 0 0 8px 0;
  .translate-content-text {
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
    font-size: var(--global-font-size);
    line-height: 1.5;
  }
  .translate-content-text-failed {
    display: flex;
    align-items: center;
    gap: 4px;
    .el-icon {
      cursor: pointer;
    }
  }
}
.isRight {
  justify-content: flex-end;
}
.translate-content-tools{
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  font-size: calc(var(--global-font-size) * 0.75);
  color: #737373;
  margin-top: 15px;
  height: 14px;
  span{
    margin-right: 4px;
  }
  &-left{
    display: flex;
    align-items: center;
    gap: 4px;
  }
  &-right{    
    display: flex;
    align-items: center;
    gap: 4px;
    .original-text{
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      margin-right: 10px;
      .el-icon{
        font-size: var(--global-font-size);
      }
    }
    ::v-deep(.el-dropdown .el-dropdown-link) {
      font-size: calc(var(--global-font-size) * 0.75);
      color: #737373!important;
    }
  }
}
.translate-status {
  display: flex;
  align-items: center;
  .translate-status-icon {
    // 模拟loading
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid #2a2a2a;
    border-top: 2px solid transparent;
    animation: loading 1s linear infinite;
  }
  @keyframes loading {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
