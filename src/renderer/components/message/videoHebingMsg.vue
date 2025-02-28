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
            @click="continueFile(percentage)"
          />
          <img
            src="../../assets/images/pause.png"
            v-if="msg.fileState == 0 && percentage > 0 && !fileLoading"
            alt=""
            style="width: 15px; height: 15px"
            @click="pauseFile"
          />
          <el-icon v-if="fileLoading && percentage > 0" size="20"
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
    type: Object,
  },
});

const fileLoading = ref(false);
const continueFile = async (num) => {
  if (fileLoading.value) return;
  fileLoading.value = true;
  const data = {
    fileUrl:props.msg.video,
    clientMsgID:props.msg._id,
    fileName: `${props.msg.fileName}.${props.msg.fileSuffix}`,
    percentage: props.msg.percentage,
    messageType:13,
    msgContent:JSON.stringify({
      fileURL:props.msg.video,
      fileName: props.msg.fileName,
      fileSuffix: props.msg.fileSuffix,
      fileType: 5,
      fileState:props.msg.fileState,
      videoImageUrl:props.msg.video,
      percentage:0,
      localUrl:'',
      videoImageLocalUrl:props.msg.videoImageLocalUrl,
    }),
    fileSuffix:props.msg.fileSuffix,
    fileSize:props.msg.fileSize,
    fileState:props.msg.fileState,
    thirdID:nowSession.value.thirdID,
    thirdType:nowSession.value.thirdType,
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
  window.api.pauseDownFile({
    ...props.msg,
    ...nowSession.value,
    clientMsgID: props.msg._id,  // 添加 clientMsgID
    fileName: `${props.msg.fileName}.${props.msg.fileSuffix}`,
    fileUrl: props.msg.video,
  });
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
