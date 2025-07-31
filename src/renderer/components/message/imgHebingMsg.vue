<template>
  <div
    class="ImgMsg"
    @click="handleClick"
  >
    <img
      :src="imgSrc"
      class="content-img"
    >
  </div>
</template>

<script setup>
import { ref, computed,onMounted,onBeforeUnmount } from "vue";
import { PREVIEW_SOURCE } from "@/constants/index";
import defaultAvatar from "@/assets/images/mrPoto.png";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const props = defineProps({
  msg: {
    type: Object,
  },
});
const imgSrc = computed(() => {
  return props.msg.localUrl ? `file://${props.msg.localUrl}` : defaultAvatar;
});
const handleClick = () => {
  if(props.msg.localUrl){
    window.electron.ipcRenderer.send('open-media-preview', {
      clientMsgID: props.msg.originClientMsgID,//合并转发消息的原始消息id
      url: props.msg.localUrl,
      type: 'image',
      source: PREVIEW_SOURCE.HEBING_MSG,
      nowSession: JSON.parse(JSON.stringify(nowSession.value))
    });
  } 
}
</script>
<style scoped lang="less">
.ImgMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: var(--global-font-size);
  color: #333;
  line-height: 1.5;
  word-break: break-all;
   .content-img {
    max-width: 250px;
    max-height: 300px;
    width: auto;
    height: auto;
    cursor: pointer;
    object-fit: contain;
    border-radius: 4px;
  }
}
</style>
