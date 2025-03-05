<template>
  <div class="textMsg">
    <!-- <video :src="msg.video"></video> -->
    <img :src="`file://${msg.videoImageLocalUrl}`" alt="" class="textMsgImg" />
    <div class="playClass" v-if="msg.fileState == 1"></div>
    <el-progress
      type="circle"
      :width="33"
      :stroke-width="4"
      :percentage="msg.percentage"
      class="videoProGress"
      v-else
    >
      <template #default="{ percentage }">
        <div class="icon-container">
          <img
            src="../../assets/images/upload.png"
            v-if="
              (msg.fileState == 0 && percentage == 0) ||
              (msg.fileState == 2 && !fileLoading)
            "
            alt=""
            class="uploadIcon"
            style="width: 15px; height: 15px"
            @click="continueFile(msg,percentage)"
          />
          <img
            src="../../assets/images/pause.png"
            v-if="msg.fileState == 0 && percentage > 0 && !fileLoading"
            alt=""
            style="width: 15px; height: 15px"
            @click="pauseFile(msg,percentage)"
          />
          <el-icon v-if="fileLoading && percentage > 0" style="margin-left: -13px;" size="20" color="#fff"
            ><Loading
          /></el-icon>
        </div>
      </template>
    </el-progress>
  </div>
</template>
<script setup>
import { ref, computed } from "vue";
import useNowSession from "@/hook/useNowSeesion";
const { nowSession } = useNowSession();
const props = defineProps({
  msg: {
    type: Object,// 单条消息体
  },
  chatItemData: {
    type: Object,// 整个消息体
  },
});
const fileLoading = ref(false);
const continueFile = async (msg, num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  
  // Create a clean object with only the properties we need
  // let obj = props.msg;

  const data = {
    clientMsgID: msg._id,
    thirdID: nowSession.value.thirdID,
    thirdType: nowSession.value.thirdType,
    video: msg.video,
    videoName: msg.videoName,
    fileSuffix:msg.fileSuffix,
    fileState:msg.fileState,
    fileSize:msg.fileSize,
    videoImageUrl: msg.videoImageUrl,
    videoImageLocalUrl:msg.videoImageLocalUrl,
    percentage: num,
    fileUrl: msg.video,
    msgType: msg.messageType,
    msgState: msg.msgState,
    senderID:msg.user._id,
    fileName: `${msg.videoName}.${msg.fileSuffix}`,
    msgContent:JSON.stringify({
      fileURL:msg.video,
      videoImageUrl:msg.videoImageUrl,
      fileName: msg.videoName,
      fileSize:msg.fileSize,
      fileState:msg.fileState,
      fileSuffix:msg.fileSuffix,
      fileType:5,
      percentage:num,
    })
  }
  if (num == 0) {
    window.api.startDownFile(data);
  } else {
    window.api.continueDownFile(data);
  }
  
  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};

const pauseFile = () => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  
  // Create a clean object with only the properties we need
  const data = {
    clientMsgID: props.chatItemData.clientMsgID || props.msg._id,
    thirdID: nowSession.value.thirdID,
    thirdType: nowSession.value.thirdType,
    video: props.msg.video,
    videoName: props.msg.videoName,
    fileSuffix: props.msg.fileSuffix,
    fileName: `${props.msg.videoName}.${props.msg.fileSuffix}`,
    fileUrl: props.msg.video
  }
  
  window.api.pauseDownFile(data);
  
  setTimeout(() => {
    fileLoading.value = false;
  }, 1000);
};
console.log(props.msg, "videoMsg");
</script>
<style scoped lang="less">
.textMsg {
  position: relative;
  display: inline-block;
  margin-top: 10px;
  width: 110px;
  height: 180px;
  background: #dbdbdb;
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
