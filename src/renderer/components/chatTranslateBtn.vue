<template>
  <div class="chat-translate-btn" @click="handleTranslate">
    {{ getI18nPath("translate") }}
  </div>
</template>
<script setup>
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
import useTranslate from "@/hook/useTranslate";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const chatStore = useChatStore();
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
});

const handleTranslate = async () => {
  const { translate } = useTranslate();
  translate({
    messageId: props.chatItem.clientMsgID,
    nowSession: chatStore.nowSession,
    chatItem: props.chatItem,
  });
};
</script>
<style lang="less" scoped>
.chat-translate-btn {
  display: inline-flex;
  align-items: center;
  color: #3e3e3e;
  border-radius: 7px;
  text-align: center;
  cursor: pointer;
  font-size: calc(var(--global-font-size) * 0.8125);
  .icon-translate {
    display: inline-block;
    width: 16px;
    height: 16px;
    margin-right: 4px;
  }
  font-size: calc(var(--global-font-size) * 0.8125);
  background-color: #E5E5E5;
  padding: 7px 15px;
}
</style>
