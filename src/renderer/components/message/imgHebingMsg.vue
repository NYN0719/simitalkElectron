<template>
  <div
    class="ImgMsg"
    @click="handleClick"
  >
    <el-image
      style="
        max-width: 250px;
        max-height: 300px;
        width: auto;
        height: auto;
        cursor: pointer;
      "
      :src="imgSrc"
      class="content-img"
      fit="cover"
      :lazy="true"
      :hide-on-click-modal="true"
    >
      <template #error>
        <div class="error-icon">
          <el-icon style="color: #000"><Loading /></el-icon>
        </div>
      </template>
    </el-image>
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
   img {
    max-width: 250px;
    max-height: 300px;
    width: auto;
    height: auto;
    cursor: pointer;
    object-fit: cover;
    border-radius: 4px;
  }
 :deep(.content-img) {
    .el-image__inner{
      border-radius: 5px;
    }
  }
}
</style>
