<template>
  <div
    class="ImgMsg"
    @click="handleClick"
  >
    <img
      v-if="isHasLocalUrl"
      :src="imgSrc"
      class="content-img"
      @error="handleImageError"
    >
    <div v-else class="no-local-url" @click="downloadImgAgain">
      <!-- <el-icon v-if="downLoading" class="loading-spin"><Loading /></el-icon> -->
      <img src="@/assets/images/emptyImg.png" alt="" v-if="downLoading">
      <el-icon v-else-if="downloadStatus == 0" ><Refresh /></el-icon>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { PREVIEW_SOURCE } from "@/constants/index";
import { useChatStore } from "@/store/pinia";

const chatStore = useChatStore();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const props = defineProps({
  msg: {
    type: Object,
  },
  chatItemData: {
    type: Object, // 合并转发消息的整个消息体
  },
});
const imgSrc = computed(() => {
  return props.msg.localUrl ? `file://${props.msg.localUrl}` : 'null';
});
const downloadStatus = ref(1)
const isHasLocalUrl = ref(true)
const handleImageError = async (params) => {
  if (props.msg.localUrl) {
    try {
      const result = await window.api.checkFileExists(props.msg.localUrl);
      if (!result.exists) {
        isHasLocalUrl.value = false
        downloadStatus.value = 0
      }
    } catch (error) {
      console.error("检查文件是否存在时出错:", error);
    }
  }else{
    isHasLocalUrl.value = false
    downloadStatus.value = 0
  }
};
const handleClick = () => {
  if(props.msg.localUrl&&isHasLocalUrl.value){
    window.electron.ipcRenderer.send('open-media-preview', {
      clientMsgID: props.msg.originClientMsgID,//合并转发消息的原始消息id
      id: props.msg._id,
      url: props.msg.localUrl,
      type: 'image',
      source: PREVIEW_SOURCE.HEBING_MSG,
      nowSession: JSON.parse(JSON.stringify(nowSession.value))
    });
  } 
}
const downLoading = ref(false)
const downloadImgAgain = async() => {
  downLoading.value = true
  try {
    const { forwardMsgList } = await window.api.downloadForwardImage({msgItem:{
        clientMsgID:props.chatItemData.clientMsgID,
        msgContent:props.chatItemData.msgContent,
        thirdID:props.chatItemData.sessionID
      },imgData:{
        clientMsgID:props.msg._id,
        picSuffix:props.msg.picSuffix,
        thumbURL:props.msg.fileReduceUrl||props.msg.image
      }
    })
    if(forwardMsgList&&forwardMsgList.length){
      forwardMsgList.forEach(item=>{
        if(item._id===props.msg._id){
          props.msg.localUrl = item.localUrl
          isHasLocalUrl.value = true
        }
      })
    }
    downLoading.value = false
  } catch (error) {
    console.log('转发图片下载失败',error)
  }finally{
    downLoading.value = false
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
  display: flex;
  align-items: center;
   .content-img {
    max-width: 250px;
    max-height: 300px;
    width: auto;
    height: auto;
    cursor: pointer;
    object-fit: contain;
    border-radius: 4px;
  }
  .no-local-url{
    display: flex;
    align-items: center;
    justify-content: center;
    width: 200px;
    height: 200px;
    background: #ccc;
    cursor: pointer;
  }
  .loading-spin {
    display: inline-block;
    animation: loading-rotate 1s linear infinite;
  }
  @keyframes loading-rotate {
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
