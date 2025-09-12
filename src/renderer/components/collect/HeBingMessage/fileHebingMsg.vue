<template>
  <div class="file-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ msgData.fileName }}</div>
      <p class="file-size">{{ msgData.fileSize }}</p>
    </div>
    
    <div class="item-right">
      <div class="item-icon">
        <img v-if="fileTypeIcon" :src="fileTypeIcon" alt="" />
        <div class="download-icon-box" v-if="!isHasAndExistLocalFile">
          <img
          class="download"
          src="@/assets/images/upload.png"
          alt=""
          v-if="!msg.downloadStatus||msg.downloadStatus == DOWNLOAD_STATUS.SILENCE"
        />
        
        <div v-if="msg.downloadStatus == DOWNLOAD_STATUS.PENDING||
        msg.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING||msg.downloadStatus == DOWNLOAD_STATUS.PAUSED"
        class="progress-box"
        >
        <img
          class="download"
          src="@/assets/images/upload.png"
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
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, watch, ref } from 'vue'
import { encodeFileUrl } from "@/common/utils";
import { DOWNLOAD_STATUS } from "../MessageTypes/index"
const { ipcRenderer } = window.electron;
const defaultImage = new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href
const fileTypeImages = {
  'docx,doc': new URL("@/assets/images/filetype/filetype_2.png", import.meta.url).href,
  'xlsx,xls': new URL("@/assets/images/filetype/filetype_3.png", import.meta.url).href,
  'pdf': new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
  'zip,7z': new URL("@/assets/images/filetype/filetype_6.png", import.meta.url).href,
};

// 添加文件类型图标计算属性
const fileTypeIcon = computed(() => {
  let result = defaultImage
  try {
    const fileURL = msgData.value.fileURL?msgData.value.fileURL:msgData.value.uri
    const fileSuffix = fileURL.split('.').pop().toLowerCase();
    Object.keys(fileTypeImages).forEach((key) => {
      const suffixes = key.split(',');
      if (suffixes.includes(fileSuffix)) {
        result = fileTypeImages[key];
      }
    });
    return result
  } catch (error) {
    return result
  }
})
const props = defineProps({
  msg: {
    type: Object,
    required: true
  },
  collectId:{
    type: [String,Number],
    required: true
  }
})
const msgData = computed(() => {
  return Object.assign(props.msg, {...props.msg?.File})
})
const emit = defineEmits(['click', 'update-time'])

const isHasAndExistLocalFile = ref(true)
const handleClick = async() => {
  if(!isHasAndExistLocalFile.value){
    if(props.msg.downloadStatus == DOWNLOAD_STATUS.PENDING||
      props.msg.downloadStatus == DOWNLOAD_STATUS.DOWNLOADING
    ){
      ipcRenderer.send('pauseDownloadCollect',{
        type:'hebing',
        hebingId:props.msg._id,
        collectId:props.collectId,
        updateStatusDbKey:'downloadStatus'
      })
      return
    }
    const fileUrl = msgData.value.fileURL?msgData.value.fileURL:msgData.value.uri
    let fileName = msgData.value?msgData.value.fileName:fileUrl.split('/').pop()
    ipcRenderer.send('startDownloadCollect',{
      type:'hebing',
      hebingId:props.msg._id,
      collectId:props.collectId,
      fileUrl:fileUrl,
      fileName:fileName,
      updateUrlDbKey:'localUrl',
      updateStatusDbKey:'downloadStatus'
    })
  }else{
    emit('click', props.msg)
    // 调用更新最新时间的接口
    emit('update-time', props.msg.id)
    const result = await window.electron.ipcRenderer.invoke('open-file', encodeFileUrl(props.msg.localUrl));
    if (result.success) {
      console.log("文件打开成功");
    } else {
      throw new Error(result.error);
    }
  }
}
const checkLocalFileExist = async () => {
  if (props.msg.localUrl) {
    const result = await window.api.checkFileExists(props.msg.localUrl);
    isHasAndExistLocalFile.value = result.exists
  }else{
    isHasAndExistLocalFile.value = false
  }
}
watch(()=>props.msg.downloadStatus,(val)=>{
  if(val == DOWNLOAD_STATUS.COMPLETED){
    checkLocalFileExist()
  }
})
onMounted(() => {
  checkLocalFileExist()
})


</script>

<style lang="less" scoped>
.file-item {
  display: flex;
  position: relative;
  width: 260px;
  background: #fff;
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    display: flex;
    align-items: flex-start;
    flex-direction: column;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */
    
    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      line-height: 20px;
      margin-bottom: 8px;
      width: 100%;
    }
    .file-size {
      font-size: 14px;
      color: #999999;
    }
     
    .item-preview {
      width: 100px;
      .file-url {
        font-size: 13px;
        color: #666666;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: block;
        line-height: 1.3;
      }
    }
  }
  
  .item-right {
    margin-left: auto;
    padding-bottom: 20px;
    .item-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      position: relative;
      img{
        width: 50px;
      }
      .download-icon-box {
        position: absolute;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.2);
        border-radius: 8px;
        padding: 5px;
        z-index: 9;
        display: flex;
        align-items: center;
        justify-content: center;
      
        .download {
          width: 15px;
          height: 15px;
          transform: rotate(180deg);
          padding: 6px;
          border-radius: 50%;
          background-color: rgba(0, 0, 0, 0.4);
          border: 2px solid #fff;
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
            width: 15px;
            height: 15px;
          }
          .download{
            border: 0;
          }
        }
      }
    }
  }
}
</style>