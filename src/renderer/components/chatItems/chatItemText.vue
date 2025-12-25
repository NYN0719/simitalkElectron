<template>
  <div v-if="chatItem.msgContent">
    <!-- 文字消息 -->
    <div class="content-text my-text" v-if="chatItem.msgBelong === 0">
      <pre v-html="formattedMessage"></pre>
    </div>
    <div
      class="content-text"
      v-if="chatItem.msgBelong === 1"
      :data-msg-id="chatItem.clientMsgID"
      ref="messageContent"
    >
      <pre v-html="truncatedMessage"></pre>
      <span
        class="more"
        @click="multiSelect ? null : showMore()"
        v-if="chatItem.msgContent.length > 300 && !hasUrls"
        >{{ moreText }}</span
      >
    </div>
  </div>
</template>

<script setup>
import { nextTick, computed, ref } from "vue";
import DOMPurify from 'dompurify';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
});
const foldedLength = ref(28);

// 检查消息是否包含URL链接
const hasUrls = computed(() => {
  if (!props.chatItem.msgContent) return false;
  const urlRegex = /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF@]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF@]+)*)?/g;
  return urlRegex.test(props.chatItem.msgContent);
});

const formattedMessage = computed(() => {
  if (props.chatItem.msgType !== 0 || !props.chatItem.msgContent) {
    return props.chatItem.msgContent;
  }

  // 链接正则表达式，匹配http/https开头的链接
  // 链接正则表达式，排除后续 @mention 的内容
  const urlRegex =
    /(ftps?|https?:\/\/)([-\w]+(?:\.\w[-\w]*)+)(:\d+)?(\/[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF@]*(?:[.!,?]+[^.!,?"<>\[\]{}\x00-\x1F\s\x7F-\xFF@]+)*)?/g;

  // 替换文本中的链接为可点击的HTML
  const formattedText = props.chatItem.msgContent.replace(urlRegex, (url) => {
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
  return DOMPurify.sanitize(formattedText.replace(/<(?!\/?a(\s|>))/gi, "&lt;"),{
    ALLOWED_TAGS: ['a'], // 空数组表示不允许任何标签
    KEEP_CONTENT: true, // 保留标签内的文本内容
  });
});
const truncatedMessage = computed(() => {
  if (!props.chatItem.msgContent || props.chatItem.msgContent.length <= 300) {
    return formattedMessage.value;
  }

  // 如果已展开，返回完整内容
  if (foldedLength.value >= props.chatItem.msgContent.length) {
    return formattedMessage.value;
  }

  // 如果包含URL链接，直接返回完整内容，不进行截断
  if (hasUrls.value) {
    return formattedMessage.value;
  }

  // 创建临时DOM元素解析HTML
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = formattedMessage.value;

  // 获取纯文本内容
  const textContent = tempDiv.textContent || tempDiv.innerText;

  // 如果纯文本内容小于等于截断长度，直接返回原始HTML
  if (textContent.length <= foldedLength.value) {
    return formattedMessage.value;
  }

  // 智能截断HTML内容（按 Unicode code point 截断，避免截断 emoji 等多字节字符）
  let result = "";
  let currentLength = 0;
  let insideTag = false;
  let currentTag = "";

  for (let i = 0; i < formattedMessage.value.length;) {
    const char = formattedMessage.value[i];

    // 标签内按原始字符串处理
    if (char === "<") {
      insideTag = true;
      currentTag += char;
      i++;
      continue;
    }

    if (char === ">" && insideTag) {
      insideTag = false;
      currentTag += char;
      result += currentTag;
      currentTag = "";
      i++;
      continue;
    }

    if (insideTag) {
      currentTag += char;
      i++;
      continue;
    }

    // 标签外按 code point 截断，避免把 emoji 截断成半个字符
    const codePoint = formattedMessage.value.codePointAt(i);
    const charStr = String.fromCodePoint(codePoint);

    result += charStr;
    currentLength++;

    // 根据 code point 长度前进索引（emoji 等可能占 2 个 UTF-16 单元）
    i += charStr.length;

    if (currentLength >= foldedLength.value) {
      break;
    }
  }

  // 确保所有打开的标签都被关闭
  const openTags = [];
  const regex = /<(\w+)[^>]*>/g;
  const closingRegex = /<\/(\w+)>/g;

  let match;
  while ((match = regex.exec(result)) !== null) {
    openTags.push(match[1]);
  }

  while ((match = closingRegex.exec(result)) !== null) {
    const index = openTags.lastIndexOf(match[1]);
    if (index !== -1) {
      openTags.splice(index, 1);
    }
  }

  // 添加缺失的关闭标签
  for (let i = openTags.length - 1; i >= 0; i--) {
    result += `</${openTags[i]}>`;
  }

  // 使用DOMPurify消毒截断后的HTML内容
  return DOMPurify.sanitize(result);
});

const moreText = ref(getI18nPath('more'));

// 修改showMore函数
const showMore = async () => {
  if (moreText.value === getI18nPath('more') || moreText.value === getI18nPath('many')) {
    moreText.value = getI18nPath('close');
    // 使用完整消息内容
    foldedLength.value = props.chatItem.msgContent.length;

    await nextTick();
    // 添加延时，等待DOM更新后再滚动
    // 获取当前消息元素
    const messageElement = document.querySelector(
      `[data-msg-id="${props.chatItem.clientMsgID}"]`
    );
    console.log(messageElement);
    if (messageElement) {
      // 滚动到元素位置，保持在可视区域内
      setTimeout(() => {
        messageElement.scrollIntoView({ behavior: "smooth", block: "start" });  
      }, 0);
      
    }
    
  } else {
    moreText.value = getI18nPath('more');
    // 恢复截断长度
    foldedLength.value = 28;
    nextTick(() => {
      // 获取当前消息元素
      const messageElement = document.querySelector(
        `[data-msg-id="${props.chatItem.clientMsgID}"]`
      );
      if (messageElement) {
        // 滚动到元素位置，保持在可视区域内
        setTimeout(() => {
          messageElement.scrollIntoView({ behavior: "smooth", block: "center" });  
        }, 0);
        
      }
    });
  }
};
</script>
<style scoped lang="less">
pre {
  white-space: pre-wrap;
  overflow-wrap: break-word; /* 允许长单词换行 */
}
.content-text {
  width: 100%;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #1a1a1a;
  font-size: var(--global-font-size);
  line-height:  calc(var(--global-font-size) * 1.5);
  user-select: text;

  .more {
    color: #3d8af5;
    cursor: pointer;
  }
}
.my-text {
  color: #fff !important;

  :deep(.message-link) {
    color: #fff !important;
  }
}
</style>
