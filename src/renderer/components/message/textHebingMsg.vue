<template>
  <div class="textMsg">
    <div>
      <!-- 替换为带有超链接检测的格式化文本 -->
      <pre v-html="formattedText" style="white-space: pre-wrap;"></pre>
    </div>
    <div v-if="parseQuoteData && parseQuoteData.revoked" class="qutoData">
      {{ formatQuoteText }}：{{ getI18nPath('disappearMsg') }}
    </div>
    <template v-else>
    <!-- 引用的文本 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 0"
      class="qutoData"
    >
      {{ formatQuoteText }}：{{ parseQuoteData.text }}
    </div>
    <!-- 引用的名片 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 6"
      class="cardMsg"
    >
      <div>
        {{ formatQuoteText }}：{{ parseQuoteData?.BusinessCard?.userNick }}
      </div>
      <img :src="parseQuoteData?.BusinessCard?.userHeadUrl || parseQuoteData?.user.avatar" alt="" />
    </div>
    <!-- 引用的视频 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 13"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('audio') }}
    </div>
    <!-- 引用的图片 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 1"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('image') }}
    </div>
    <!-- 引用的图片 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 5"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('file') }}
    </div>
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 131"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('voiceCall') }}
    </div>
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 69"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('article') }}
    </div>
    <!-- 引用内部的引用 -->
    <div
      v-if="parseQuoteData && quoteData?.messageType == 25"
      class="qutoData qutaVieo"
    >
      <div>{{ quoteData.user.userNick }}:</div>
      <div>{{ quoteData.text }}</div>
    </div>
    <div
      v-if="parseQuoteData && quoteData?.messageType == 2"
      class="qutoData qutaVieo"
    >
      <div>{{ quoteData.user.userNick }}:</div>
      <div>{{ quoteData.VoiceTime }}{{ getI18nPath('voice') }}</div>
    </div>
    <!-- 引用外部分享链接 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 70"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      {{ getI18nPath('outLink') }}
    </div>
    </template>

  </div>
</template>
<script setup>
import { computed, nextTick,onMounted } from "vue";
import { ElMessage } from "element-plus";
import DOMPurify from 'dompurify';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  msg: {
    type: Object,
  },
});
const quoteData = computed(() => {
  if (!props.msg || !props.msg.quoteData) {
    return null;
  }
  try {
    return JSON.parse(props.msg.quoteData);
  } catch (error) {
    console.error("解析引用消息数据失败:", error);
    return null;
  }
});
// 添加超链接检测的计算属性
const formattedText = computed(() => {
  if (!props.msg || !props.msg.text) {
    return '';
  }

  // 链接正则表达式，匹配http/https开头的链接
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF]+)*)?/g;

  // 替换文本中的链接为可点击的HTML
  const formattedText = props.msg.text.replace(urlRegex, (url) => {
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

// 添加打开链接的方法
const openLink = (url) => {
  // 防止事件冒泡
  event.stopPropagation();

  // 验证URL
  try {
    new URL(url);
    // 使用electron的shell模块打开链接
    window.electron.ipcRenderer.send("open-external-link", url);
  } catch (e) {
    console.error("无效的URL:", url);
    ElMessage.error(getI18nPath('invalidLink'));
  }
};

// 在组件挂载后添加事件监听器
onMounted(() => {
  // 添加事件委托，监听所有链接点击
  document.addEventListener('click', (event) => {
    if (event.target.classList.contains('message-link')) {
      const url = event.target.getAttribute('data-url');
      if (url) {
        openLink(url);
      }
    }
  });
});

const parseQuoteData = computed(() => {
  try {
    if (props.msg.quoteData) {
      return JSON.parse(props.msg.quoteData);
    }
    return null;
  } catch (error) {
    console.error("解析引用消息数据失败:", error);
    return null;
  }
});

// 引用的名字提取
const formatQuoteText = computed(() => {
  if (!parseQuoteData.value) return "";
  const userName =
    parseQuoteData.value.user.userNick || ''
  return userName;
});
</script>
<style scoped lang="less">
.textMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: var(--global-font-size);
  color: #333;
  line-height: 1.5;
  word-break: break-all;
  user-select: text; // 允许文本选择
  cursor: text; // 显示文本选择光标
}

/* 添加链接样式 */
:deep(.message-link) {
  color: #3D8AF5;
  text-decoration: underline;
  cursor: pointer;
}

.qutoData {
  position: relative;
  margin-top: 8px;
  padding-left: 8px;
  color: #999;
  font-size: calc(var(--global-font-size) * 0.8125);
  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    width: 2px;
    height: 100%;
    background-color: #ccc;
  }
}
.cardMsg {
  display: flex;
  position: relative;
  img {
    width: 20px;
    height: 20px;
    margin-left: 5px;
  }
  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    width: 2px;
    height: 100%;
    background-color: #ccc;
  }
  div {
    margin-left: 10px;
  }
}
.qutaVieo {
  display: flex;
}
</style>
