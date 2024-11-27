<!--
 * @Author: your name
 * @Date: 2024-11-25 17:34:08
 * @LastEditTime: 2024-11-26 17:21:51
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/warnComponent.vue
-->
<template>
  <div @click="reStart">
    <img src="@/assets/warn.jpg" alt="" />
  </div>
</template>
<script setup>
import {
  viewDataMergeNowSession,
  dBDataToViewData,
} from "@/common/utils/index";
import { useChatStore } from "@/store/pinia";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
const props = defineProps(["chatItem"]);
const chatStore = useChatStore();
const reStart = () => {
  const nowSession = chatStore.nowSession;
  //普通消息文字消息
  if (props.chatItem.msgType === 0) {
    const viewData = dBDataToViewData(props.chatItem);
    const data = viewDataMergeNowSession(viewData, nowSession);
    sendMessage(data);
  } else if (props.chatItem.msgType === 1) {
    console.log("props.chatItem.msgType ", props.chatItem);
  }

  //文件消息,
  //图片消息
  //引用消息
  //window.location.reload();
};
</script>
<style lang="less" scoped>
img {
  width: 20px;
  margin-right: 10px;
  cursor: pointer;
}
</style>
