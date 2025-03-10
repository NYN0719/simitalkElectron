<template>
  <div class="textMsg">
    <div>
      {{ msg.text }}
    </div>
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
        {{ formatQuoteText }}：{{ parseQuoteData.BusinessCard.userNick }}
      </div>
      <img :src="parseQuoteData.BusinessCard.userHeadUrl" alt="" />
    </div>
    <!-- 引用的视频 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 13"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      [视频]
    </div>
    <!-- 引用的图片 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 1"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      [图片]
    </div>
    <!-- 引用的图片 -->
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 5"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      [文件]
    </div>
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 131"
      class="qutoData qutaVieo"
    >
      <div>{{ formatQuoteText }}:</div>
      [语音通话]
    </div>
    <div
      v-if="parseQuoteData && parseQuoteData.messageType == 69"
      class="qutoData qutaVieo"
    >
      <!-- <div>{{ formatQuoteText }}:</div> -->
      [暂不支持的消息类型]
    </div>
  </div>
</template>
<script setup>
import { computed } from "vue";
const props = defineProps({
  msg: {
    type: Object,
  },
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
    parseQuoteData.value.user.name || parseQuoteData.value.user.userNick;
  return userName;
});
</script>
<style scoped lang="less">
.textMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  word-break: break-all;
  user-select: text; // 允许文本选择
  cursor: text; // 显示文本选择光标
}
.qutoData {
  position: relative;
  margin-top: 8px;
  padding-left: 8px;
  color: #999;
  font-size: 13px;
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
