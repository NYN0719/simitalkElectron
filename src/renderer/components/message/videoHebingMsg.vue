<template>
  <!-- 合并转发视频消息 -->
  <div class="textMsg" @click="handlDownloadFile(chatItemData)">
    <img  :src="`file://${msg.videoImageLocalUrl}`" alt="" class="textMsgImg" />
    <div class="playClass" v-if="msg.msgContentJson.fileState == 1"></div>
    <el-progress
      type="circle"
      :width="33"
      :stroke-width="4"
      :percentage="msg.msgContentJson.percentage"
      class="videoProGress"
      v-else
    >
      <template #default="{ percentage }">
        <div class="icon-container">
          <img
            src="../../assets/images/upload.png"
            v-if="
              (msg.msgContentJson.fileState == 0 && percentage == 0) ||
              (msg.msgContentJson.fileState == 2 && !isDownloading)
            "
            alt=""
            class="uploadIcon"
            style="width: 15px; height: 15px"
             @click.stop="startOrContinueDownFile(msg)"
          />
          <img
            src="../../assets/images/pause.png"
            v-if="msg.msgContentJson.fileState == 0 && percentage > 0 && isDownloading"
            alt=""
            style="width: 15px; height: 15px"
             @click.stop="pauseFileSync(msg)"
          />
         
        </div>
      </template>
    </el-progress>
  </div>
</template>
<script setup>
import { ref } from "vue";
import { Loading } from '@element-plus/icons-vue';
import { ElMessage } from "element-plus";
import { useChatStore } from "@/store/pinia";

const props = defineProps({
  msg: {
    type: Object,// 合并转发里的单条视频消息体
  },
  chatItemData: {
    type: Object,// 合并转发消息的整个消息体
  },
  nowSession:{
    type: Object
  }
});
const chatStore = useChatStore();
const isDownloading = ref(false)
const handlDownloadFile = async (chatItem) => {
  console.log('chatItem',chatItem)
  console.log('props.msg',props.msg)
  chatStore.chatPrviewObj = {};
  if (props.msg.messageType === 13) {
    // 检查视频文件是否存在
    const data = await window.api.checkFileExists(props.msg.msgContentJson.localUrl);
    if (!data.exists) {
      ElMessage({
        type: "error",
        message: "视频文件不存在,请重新下载",
      });
      // 重置视频状态
      props.msg.msgContentJson.fileState = 0;
      props.msg.msgContentJson.isUpload = false;
      props.msg.msgContentJson.percentage = 0;
      // const msgContentObj = JSON.parse(chatItem.msgContent);
      // msgContentObj.fileState = 0;
      // msgContentObj.isUpload = false;
      // msgContentObj.percentage = 0;
      // updateFileToChatOrGroup({
      //   thirdID: nowSession.value.thirdID,
      //   thirdType: nowSession.value.thirdType,
      //   clientMsgID: chatItem.clientMsgID,
      //   msgContent: JSON.stringify(msgContentObj),
      // });
      return;
    } else{
      const obj = {
        clientMsgID: props.msg._id,
        msgType: 13,
        localUrl: props.msg.msgContentJson.localUrl,
      };
      chatStore.setPrivewChat(obj);
    }
  }
}; 
// 消息同步开始下载
const startOrContinueDownFile = (item) => {
  const cloneData = JSON.parse(JSON.stringify(item))
  console.log('cloneData',cloneData)
  const downloadParams = {
    clientMsgID:item._id,// 将转发内部的单条消息id 设为消息id
    ...cloneData,
    fileUrl: cloneData.msgContentJson.fileURL,
    fileName: cloneData.videoName,
    msgType: cloneData.messageType,
    ...props.nowSession
  }
  if (item.msgContentJson.fileState == 0) {
    window.api.startDownFile(downloadParams);
  }else{
    window.api.continueDownFile(downloadParams);
  }
  isDownloading.value = true
};
// 消息同步暂停
const pauseFileSync = (item) => {
  const cloneData = JSON.parse(JSON.stringify({...item}))
  const downloadParams = {
    clientMsgID:item._id,// 将转发内部的单条消息id 设为消息id
    ...cloneData,
    fileUrl: cloneData.msgContentJson.fileURL,
    fileName: cloneData.videoName,
    msgType: cloneData.messageType,
    ...props.nowSession
  }
  window.api.pauseDownFile(downloadParams);
  isDownloading.value = false
};
</script>
<style scoped lang="less">
.textMsg {
  position: relative;
  margin-top: 10px;
  width: 110px;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}

.textMsgImg {
  width: 110px;
  max-height: 180px;
  height: auto;
  display: block;
  margin-bottom: 10px;
}

.playClass {
  width: 0;
  height: 0;
  border-top: 10px solid transparent;
  border-bottom: 10px solid transparent;
  border-left: 15px solid white;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
  z-index: 2;
}
.uploadIcon {
  transform: rotate(180deg);
  cursor: pointer;
}
.videoProGress {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
}

video {
  width: 110px;
  position: relative;
  max-height: 180px;
}
.icon-container {
  width: 65%;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
