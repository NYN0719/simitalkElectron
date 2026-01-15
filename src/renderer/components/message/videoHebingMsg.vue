<template>
  <!-- 合并转发视频消息 -->
  <div
    class="videoMsg"
    @click="handleVideoClick"
    :class="{
      videoItemHasImg: videoCoverImage && videoImageExists,
    }"
    :style="{
      width: videoItemWidth + 'px',
      height: videoItemHeight + 'px',
      maxWidth: maxW + 'px',
      maxHeight: maxH + 'px',
    }"
  >
   
  <template v-if="videoCoverImage&&videoImageExists">
    <img
        :src="videoCoverImage"
        ref="imgRef"
        alt=""
        class="videoCoverImage"
        @load="onImgLoad"
        @error="handleImageError"
      />
      <div class="playClass-container" v-if="msg.msgContentJson.fileState == 1">
        <div class="playClass"></div>
      </div>
      <el-progress
        type="circle"
        :width="33"
        :stroke-width="4"
        :percentage="msg.msgContentJson.percentage"
        class="videoProGress"
        :color="colors"
        v-else
      >
        <template #default="{ percentage }">
          <div class="icon-container">
            <img
              src="../../assets/images/upload.png"
              v-if="
                (msg.msgContentJson.fileState == 0 && percentage == 0) ||
                msg.msgContentJson.fileState == 2
              "
              alt=""
              class="uploadIcon"
              style="width: 15px; height: 15px"
            />
            <img
              src="../../assets/images/pause.png"
              v-if="msg.msgContentJson.fileState == 0 && percentage > 0"
              alt=""
              style="width: 15px; height: 15px"
            />
          </div>
        </template>
      </el-progress>
    </template>
    <template v-else>
      <div class="no-local-url" @click="downloadImgAgain"  >
       <div class="container">
        <!-- <el-icon v-if="downLoading" class="loading-spin"><Loading /></el-icon> -->
         <img src="@/assets/images/emptyVideo.png" alt="" v-if="downLoading" />
        <el-icon v-else  class="refresh-icon"><Refresh /></el-icon>
       </div>
      </div>
    </template>
  </div>
</template>
<script setup>
import { ElMessage } from "element-plus";
import { useChatStore } from "@/store/pinia";
import { ref, onMounted, computed, watch } from "vue";
import { PROGRESS_COLORS,PREVIEW_SOURCE } from "@/constants";
import useI18nPath from "@/hook/useI18n";
import { encodeFileUrl } from "@/common/utils";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  msg: {
    type: Object, // 合并转发里的单条视频消息体
  },
  chatItemData: {
    type: Object, // 合并转发消息的整个消息体
  },
  nowSession: {
    type: Object,
  },
});
const colors = ref(PROGRESS_COLORS);
const chatStore = useChatStore();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const handleVideoClick = async () => {
  if(!videoImageExists.value){
    return
  }
  chatStore.chatPrviewObj = {};
  if (props.msg.msgContentJson.fileState == 1) {
      // 检查视频文件是否存在
      const data = await window.api.checkFileExists(
        props.msg.msgContentJson.localUrl
      );
      if (!data.exists) {
        ElMessage({
          type: "error",
          message: getI18nPath('noVideoTips'),
        });
        // 重置视频状态
        props.msg.msgContentJson.fileState = 0;
        props.msg.msgContentJson.isUpload = false;
        props.msg.msgContentJson.percentage = 0;

        return;
      } else {
        window.electron.ipcRenderer.send('open-media-preview', {
          clientMsgID: props.msg.originClientMsgID,//合并转发消息的原始消息id
          id:props.msg._id,
          url: props.msg.msgContentJson.localUrl,
          type: 'video',
          source: PREVIEW_SOURCE.HEBING_MSG,
          nowSession: JSON.parse(JSON.stringify(nowSession.value))
        });
      }
  } else if (
    (props.msg.msgContentJson.fileState == 0 &&
      props.msg.msgContentJson.percentage == 0) ||
    props.msg.msgContentJson.fileState == 2
  ) {
    startOrContinueDownFile(props.msg);
  } else if (
    props.msg.msgContentJson.fileState == 0 &&
    props.msg.msgContentJson.percentage > 0
  ) {
    pauseFileSync(props.msg);
  }
};

// 消息同步开始下载
const startOrContinueDownFile = (item) => {
  const cloneData = JSON.parse(JSON.stringify(item));
  const downloadParams = {
    clientMsgID: item._id, // 将转发内部的单条消息id 设为消息id
    ...cloneData,
    fileUrl: cloneData.msgContentJson.fileURL,
    fileName: cloneData.videoName,
    msgType: cloneData.messageType,
    ...props.nowSession,
  };
  if (item.msgContentJson.fileState == 0) {
    window.api.startDownFile(downloadParams);
  } else {
    window.api.continueDownFile(downloadParams);
  }
};
// 消息同步暂停
const pauseFileSync = (item) => {
  const cloneData = JSON.parse(JSON.stringify({ ...item }));
  const downloadParams = {
    clientMsgID: item._id, // 将转发内部的单条消息id 设为消息id
    ...cloneData,
    fileUrl: cloneData.msgContentJson.fileURL,
    fileName: cloneData.videoName,
    msgType: cloneData.messageType,
    ...props.nowSession,
  };
  window.api.pauseDownFile(downloadParams);
};

const imgRef = ref(null);
const maxW = 250; // 最大宽度
const maxH = 250; // 最大高度
const videoItemWidth = ref(maxW);
const videoItemHeight = ref(maxH);

function onImgLoad() {
  const img = imgRef.value;
  if (img && img.naturalWidth && img.naturalHeight) {
    const ratio = img.naturalWidth / img.naturalHeight;
    let width = maxH * ratio;
    let height = maxH;
    if (width > maxW) {
      width = maxW;
      height = maxW / ratio;
    }
    videoItemWidth.value = width;
    videoItemHeight.value = height;
  }
}

const videoCoverImage = computed(() => {
  return props.msg.videoImageLocalUrl
    ? encodeFileUrl(props.msg.videoImageLocalUrl)
    : '';
});
const videoImageExists = ref(false);
const isVideoDownload = ref(false);

const downLoading = ref(false)
const downloadImgAgain = async() => {
  downLoading.value = true
  try {
    // https://objectstorage.ap-tokyo-1.oraclecloud.com/n/idpdeuxb29fz/b/im-test-private/o/im-files/2025-08-13/td7pr-1755070467393-mrousavy-8747607222106949096.mp4_thumbnail.jpg
    const picSuffix = props.msg.videoImage ? props.msg.videoImage.split('.').pop() : 'jpg'
    const {forwardMsgList}  = await window.api.downloadForwardImage({msgItem:{
        clientMsgID:props.chatItemData.clientMsgID,
        msgContent:props.chatItemData.msgContent,
        thirdID:props.chatItemData.sessionID
      },imgData:{
        clientMsgID:props.msg._id,
        picSuffix:picSuffix,
        thumbURL:props.msg.videoImage
      } 
    })
    if(forwardMsgList&&forwardMsgList.length){
      forwardMsgList.forEach(item=>{
        if(item._id===props.msg._id){
          props.msg.videoImageLocalUrl = item.videoImageLocalUrl
          props.msg.msgContentJson.percentage = 0
          props.msg.msgContentJson.fileState = 0
          videoImageExists.value = true
        }
      })
    } 
  } catch (error) {
    console.log('转发视频封面下载失败',error)
  }finally{
    downLoading.value = false
  }
  
}
const handleImageError = () => {
  videoImageExists.value = false
}
onMounted(async () => {
  const videoImageLocalUrl = props.msg.videoImageLocalUrl;
  try {
    const result = await window.api.checkFileExists(videoImageLocalUrl);
    videoImageExists.value = result.exists;
    if (props.msg.msgContentJson.localUrl) {
      const videoResult = await window.api.checkFileExists(
        props.msg.msgContentJson.localUrl
      );
      isVideoDownload.value = videoResult.exists;
    }
  } catch (error) {
    console.error("检查文件是否存在时出错:", error);
    videoImageExists.value = false;
  }
});

watch(
  () => props.msg.msgContentJson.localUrl,
  async (newVal) => {
    if (newVal) {
      const videoResult = await window.api.checkFileExists(newVal);
      isVideoDownload.value = videoResult.exists;
    }
  }
);
</script>
<style scoped lang="less">
.videoMsg {
  position: relative;
  margin-top: 10px;
  min-width: 110px;
  min-height: 60px;
  max-width: 220px; // 你想要的最大宽度
  position: relative;
  height: auto;
  max-height: 220px;
  margin-bottom: 10px;
  border-radius: 5px;
  overflow: hidden;
  cursor: pointer;
  .videoCoverImage {
    width: 100%;
    height: 100%;
    object-fit: contain; // 保证图片完整显示
    display: block;
    margin-bottom: 10px;
  }
}
.videoItemHasImg {
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 26px;
    pointer-events: none;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0));
    z-index: 2;
  }
}


.playClass-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid #fff;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  .playClass {
    width: 0;
    height: 0;
    border-top: 8px solid transparent; /* 上边框透明 */
    border-bottom: 8px solid transparent; /* 下边框透明 */
    border-left: 12px solid white; /* 左边框为白色，形成三角形 */
    cursor: pointer;
    transform: translate(1px);
  }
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
.no-local-url{
  z-index: 2;
  height: 100%;
  width: 100%;
  position: relative;
  cursor: pointer;
  background: #ccc;
  .container{
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100%;
    width: 100%;
  }
  .loading-spin{
    font-size: 20px;
    animation: loading-rotate 1s linear infinite;
    margin: 0 auto;
  }
  @keyframes loading-rotate {
    100% {
      transform: rotate(360deg);
    }
  }
  .refresh-icon{
    font-size: 18px;
  }
}
</style>
