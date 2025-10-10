<template>
  <div class="image-video-item" @click="handleClick">
    <div class="item-preview">
      <img v-if="isHasAndExistLocalFile" :src="displayUrl" alt="" />
      <div v-else class="preview-placeholder">
        <el-icon size="32">
          <Picture color="#000"/>
        </el-icon>
        <img
         v-if="!item.downloadStatus||item.downloadStatus == DOWNLOAD_STATUS.SILENCE" class="download-icon"
          src="@/assets/images/upload.png"
          alt=""
        />
       <div v-if="item.downloadStatus == DOWNLOAD_STATUS.PENDING||
        item.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING">
          <el-progress type="circle" :percentage="item.progress" :show-text="false" :stroke-width="4" :width="50" class="progress" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed, watch } from 'vue'
import { encodeFileUrl } from "@/common/utils";
import { DOWNLOAD_STATUS } from "./index"
const { ipcRenderer } = window.electron;

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['click', 'update-time'])

const displayUrl = computed(() => {
  return encodeFileUrl(props.item.localUrl)
})
const isHasAndExistLocalFile = ref(true)
const checkLocalFileExist = async () => {
  if (props.item.localUrl) {
    const result = await window.api.checkFileExists(props.item.localUrl);
    if (result.exists) {
      isHasAndExistLocalFile.value = true
    }else{
      props.item.downloadStatus = DOWNLOAD_STATUS.SILENCE
      isHasAndExistLocalFile.value = false
    }
  }else{
    props.item.downloadStatus = DOWNLOAD_STATUS.SILENCE
    isHasAndExistLocalFile.value = false
    startDownFile()
  }
}

const handleClick = () => {
  if(!isHasAndExistLocalFile.value){
    if(props.item.downloadStatus != DOWNLOAD_STATUS.SILENCE
    ){
      return
    }
    startDownFile()
  }else{
    emit('click', props.item)
    // 调用更新最新时间的接口
    emit('update-time', props.item.id)
      // 使用新窗口预览视频
    window.electron.ipcRenderer.send("open-media-preview", {
      module: 'collect',
      url: props.item.localUrl,
      type: "image",
      collectId: props.item.id,
      id: props.item.id
    });
  }
}

const startDownFile = async()=>{
  let fileName = props.item.fileName?props.item.fileName:props.item.oriFileUrl.split('/').pop()
    ipcRenderer.send('startDownloadCollect',{
      collectId:props.item.id,
      fileUrl:props.item.oriFileUrl,
      fileName:fileName,
      updateUrlDbKey:'localUrl',
      updateStatusDbKey:'downloadStatus'
    })
}
watch(()=>props.item.downloadStatus,(val)=>{
  if(val == DOWNLOAD_STATUS.COMPLETED){
    checkLocalFileExist()
  }
})
onMounted(() => {
  checkLocalFileExist()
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
    overflow: hidden;
    margin-bottom: 12px;
    position: relative;
    border-radius: 2px;
    background-color: #f5f5f5;
    img {
      width: 100%;
      height: 100%;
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
   
      .progress {
        color: #999999;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 20px;
      }
      .download-icon{
        position: absolute;
        width: 20px;
        height: 20px;
        transform: rotate(180deg);
        padding: 10px;
        border-radius: 50%;
        background-color: rgba(0, 0, 0, 0.4);
        border: 2px solid #fff;
      }
    }
  }
}
</style>