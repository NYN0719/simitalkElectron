<template>
  <div class="image-video-item" @click="handleClick">
    <div class="item-preview">
      <div v-if="isHasAndExistVideoImage" class="video-img-box">
        <img :src="displayVideoImageUrl" class="video-img" alt="" />
        <div v-if="isHasAndExistLocalFile" class="playClass-container">
            <div class="playClass"></div>
        </div>
        <div v-else class="upload-video-placeholder">
          <img
           v-if="!msg.downloadStatus||msg.downloadStatus == DOWNLOAD_STATUS.SILENCE" class="download-icon"
            src="@/assets/images/play.png"
            alt=""
          />
          <div v-if="msg.downloadStatus == DOWNLOAD_STATUS.PENDING||
            msg.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING||
            msg.downloadStatus == DOWNLOAD_STATUS.PAUSED" 
           class="progress-box">
           <img
              class="download"
              src="@/assets/images/play.png"
              alt=""
              v-if="msg.downloadStatus == DOWNLOAD_STATUS.PAUSED"
            />
              <img
              class="pause"
              src="@/assets/images/pause.png"
              alt=""
              v-else
            />
            <el-progress type="circle" :percentage="msg.progress" :show-text="false" :stroke-width="3" :width="40" class="progress" />
          </div>
        </div>
      </div>
      <div v-else class="preview-placeholder">
        <el-icon size="32">
          <VideoCamera color="#000"/>
        </el-icon>
        <img
         v-if="msg.videoImageDownloadStatus == DOWNLOAD_STATUS.SILENCE" class="download-icon"
          src="@/assets/images/play.png"
          alt=""
        />
        <div v-if="!msg.videoImageDownloadStatus||msg.videoImageDownloadStatus == DOWNLOAD_STATUS.PENDING||
        msg.videoImageDownloadStatus == DOWNLOAD_STATUS.DOWNLOADING"
         class="img-progress-box"
        >
          <el-progress type="circle" :percentage="msg.progress" :show-text="false" :stroke-width="3" :width="50" class="progress" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, watch, ref } from 'vue'
import { encodeFileUrl } from "@/common/utils";
import { DOWNLOAD_STATUS } from "../MessageTypes/index"
const { ipcRenderer } = window.electron;
const props = defineProps({
  msg: {
    type: Object,
    required: true
  },
  collectId:{
    type: [String,Number],
    required: true
  },
  canPreview:{
    type:Boolean,
    default:true
  }
})

const displayVideoImageUrl = computed(() => {
  return encodeFileUrl(props.msg.videoImageLocalUrl)
})
const handleClick = async () => {
  if(!props.canPreview){
    return
  }
  if(!isHasAndExistVideoImage.value){
    downloadVideoImage()
  }else{
    await checkLocalFileExist()
    if(!isHasAndExistLocalFile.value){
      downloadVideo()
    }else{
      window.electron.ipcRenderer.send("open-media-preview", {
        module: 'collect',
        source:'hebingMsg',
        url: props.msg.localUrl,
        type: "video",
        collectId: props.collectId,
        id: props.msg._id
      });
    }
  }
}
const downloadVideoImage = ()=>{
  if(props.msg.videoImageDownloadStatus != DOWNLOAD_STATUS.SILENCE
    ){
      return
    }
    const videoImageUrl = props.msg.videoImageUrl||props.msg.videoImage||''
    if(!videoImageUrl){
      return
    }
    let fileName = videoImageUrl.split('/').pop()??Date.now()+'_videoImage.png'
    ipcRenderer.send('startDownloadCollect',{
      type:'hebing',
      hebingId:props.msg._id,
      collectId:props.collectId,
      fileUrl:videoImageUrl,
      fileName:fileName,
      updateStatusDbKey:'videoImageDownloadStatus',
      updateUrlDbKey:'videoImageLocalUrl'
    })
}
const downloadVideo = ()=>{
  if(props.msg.downloadStatus == DOWNLOAD_STATUS.PENDING||
      props.msg.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING
    ){
      ipcRenderer.send('pauseDownloadCollect',{
        type:'hebing',
        hebingId:props.msg._id,
        collectId:props.collectId,
        updateStatusDbKey:'downloadStatus',
      })
      return
    }
    // const videoUrl = props.msg.fileName? props.msg.fileName: props.msg.video 
    let videoUrl = props.msg.video??props.msg.fileUrl
    if(!videoUrl.includes('http')||!videoUrl){
      videoUrl = props.msg.fileName
    }  
    let fileName = props.msg.fileName?props.msg.fileName:videoUrl.split('/').pop()
    ipcRenderer.send('startDownloadCollect',{
      type:'hebing',
      hebingId:props.msg._id,
      collectId:props.collectId,
      fileUrl:videoUrl,
      fileName:fileName,
      updateStatusDbKey:'downloadStatus',
      updateUrlDbKey:'localUrl'
    })
}
watch(()=>props.msg.downloadStatus,(val)=>{
  if(val == DOWNLOAD_STATUS.SILENCE||val == DOWNLOAD_STATUS.COMPLETED){
    checkLocalFileExist()
  }
})
watch(()=>props.msg?.videoImageDownloadStatus,(val)=>{
  if(val == DOWNLOAD_STATUS.SILENCE||val == DOWNLOAD_STATUS.COMPLETED){
    checkVideoImageExist()
  }
})
const isHasAndExistVideoImage = ref(true)
const checkVideoImageExist = async () => {
  if (props.msg.videoImageLocalUrl) {
    const result = await window.api.checkFileExists(props.msg.videoImageLocalUrl);
    isHasAndExistVideoImage.value = result.exists
  }else{
    isHasAndExistVideoImage.value = false
  }
}
const isHasAndExistLocalFile = ref(true)
const checkLocalFileExist = async () => {
  if (props.msg.localUrl) {
    const result = await window.api.checkFileExists(props.msg.localUrl);
    isHasAndExistLocalFile.value = result.exists
  }else{
    isHasAndExistLocalFile.value = false
  }
  if(!isHasAndExistLocalFile.value){
    props.msg.downloadStatus = DOWNLOAD_STATUS.SILENCE;
  }
}
onMounted(async () => {
  await checkVideoImageExist()
  checkLocalFileExist()
  if(!isHasAndExistVideoImage.value){
    downloadVideoImage()
  }
})

</script>

<style lang="less" scoped>
.image-video-item {
  display: flex;
  flex-direction: column;
  position: relative;
  cursor: pointer;
  .item-preview {
    width: 100px;
    height: 100px;
    border-radius: 2px;
    overflow: hidden;
    margin-bottom: 12px;
    position: relative;
    background-color: #f5f5f5;
    .video-img-box{
      width: 100%;
      height: 100%;
      position: relative;
      .upload-video-placeholder{
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: rgba(0, 0, 0, 0.2);
        z-index: 9;
        .download-icon{
          position: absolute;
          width: 20px;
          height: 20px;
          padding: 8px;
          border-radius: 50%;
          background-color: rgba(0, 0, 0, 0.4);
          border: 2px solid #fff;
        }
      }
      .playClass-container {
        cursor: pointer;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 1px solid #fff;
        background: rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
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
    }
    .video-img {
      width: 100px;
      height: 100px;
      object-fit: cover;
    }
    
    .preview-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba(0, 0, 0, 0.2);
      z-index: 9;
      position: relative;
      .download-icon{
        position: absolute;
        width: 20px;
        height: 20px;
        padding: 14px;
        border-radius: 50%;
        background-color: rgba(0, 0, 0, 0.4);
        border: 2px solid #fff;
      }
      .img-progress-box{
        position: absolute;
      }
    }
    
    .progress-box{
      position: relative;
      .progress {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
      .pause {
        width: 18px;
        height: 18px;
      }
      .download{
        border: 0;
        width: 18px;
        height: 18px;
      }
    }
  }
}
</style>