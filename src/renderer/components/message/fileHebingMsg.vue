<template>
  <div class="content-file"  @click="handleFileClick">
    <div class="img-filetype">
      <img
        :src="getFileTypeImage"
        alt=""
      />

      <div
        class="percentage-box"
        v-if="
          Number(msg.msgContentJson?.fileState) === 0 || Number(msg.msgContentJson?.fileState) === 2
        "
      >
    
        <el-progress
          type="circle"
          :width="33"
          :stroke-width="4"
          :percentage="msg?.msgContentJson.percentage"
          :color="colors"
          v-if="msg.msgContentJson?.fileState !== 1"
        >
          <template #default="{ percentage }">
            <div class="icon-container">
              <img
                :src="uploadIcon"
                v-if="
                  (msg.msgContentJson?.fileState == 0 && percentage == 0) ||
                  (msg.msgContentJson?.fileState == 2)
                "
                alt=""
                style="width: 15px; height: 15px; transform: rotate(180deg)"
                @click.stop="startOrContinueDownFile(msg)"
              />
              <img
                :src="pauseIcon"
                v-if="
                  msg.msgContentJson?.fileState == 0 && percentage > 0 
                "
                alt=""
                style="width: 15px; height: 15px"
                @click.stop="pauseFileSync(msg)"
              />
             
            </div>
          </template>
        </el-progress>
      </div>
    </div>
    <div class="content-file-info">
      <p class="filename" v-if="msg.msgContentJson?.fileName">
        {{ formatString(msg.msgContentJson.fileName, 20) }}
      </p>
      <p class="filename" v-else-if="msg.File?.fileName">
        {{ formatString(msg.File.fileName, 20) }}
      </p>
      <p class="filename" v-else>
        未知文件
      </p>
      
      <p class="filesize" v-if="getFileSize > 0">
        {{ formatBytes(getFileSize) }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { formatString ,formatBytes} from "@/common/utils";
import { ElMessage } from "element-plus";
const { ipcRenderer } = window.electron;
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";

// Import other static images
const uploadIcon = new URL('../../assets/images/upload.png', import.meta.url).href;
const pauseIcon = new URL('../../assets/images/pause.png', import.meta.url).href;

const props = defineProps({
  msg: {
    type: Object,
  },
  nowSession:{
    type: Object
  }
});

// 解析文件大小（支持字符串格式如 "678.46 KB"）
const parseFileSize = (fileSize) => {
  if (typeof fileSize === 'number') return fileSize;
  
  if (typeof fileSize === 'string') {
    // 如果是字符串（如 "678.46 KB"），需要解析回字节数
    const match = fileSize.match(/([\d.]+)\s*(KB|MB|GB|B)?/i);
    if (match) {
      const value = parseFloat(match[1]);
      const unit = (match[2] || 'B').toUpperCase();
      
      // 转换回字节
      switch (unit) {
        case 'GB':
          return value * 1024 * 1024 * 1024;
        case 'MB':
          return value * 1024 * 1024;
        case 'KB':
          return value * 1024;
        default:
          return value;
      }
    }
  }
  
  return 0;
};

// 获取文件大小（解析后的数字）
const getFileSize = computed(() => {
  const size = props.msg.msgContentJson?.fileSize || props.msg.File?.fileSize;
  return parseFileSize(size);
});

const colors = [
  { color: "#f56c6c", percentage: 25 },
  { color: "#f56c6c", percentage: 50 },
  { color: "#f56c6c", percentage: 75 },
  { color: "#f56c6c", percentage: 100 },
];
const getFileTypeImage = computed(() => {
  const fileURL = props.msg.fileURL || props.msg.File?.uri || props.msg.msgContentJson?.fileURL;
  const fileType = props.msg.msgContentJson?.fileType || props.msg.File?.type;
  return getFileTypeImagesByUrlOrType(fileURL, fileType);
});
const handleFileClick = async () => {
  const percentage = props.msg.msgContentJson.percentage??0
  if(props.msg.msgContentJson.fileState == 1){
  const data = await window.api.checkFileExists(
      props.msg.msgContentJson.localUrl 
    );
    if (data.exists) {
      try {
        const result = await ipcRenderer.invoke('open-file', props.msg.msgContentJson.localUrl);
        if (!result.success) {
          ElMessage({
            type: "error",
            message: `打开文件失败: ${result.error}`,
          });
        }
      } catch (error) {
        ElMessage({
          type: "error",
          message: `打开文件失败: ${error.message}`,
        });
      }
    } else {
      ElMessage({
        type: "error",
        message: "文件不存在,请重新下载",
      });
      props.msg.msgContentJson.fileState = 0;
      props.msg.msgContentJson.isUpload = false;
      props.msg.msgContentJson.percentage = 0;
    }
  }else if(Number(props.msg.msgContentJson.fileState) === 0 && percentage == 0 || Number(props.msg.msgContentJson.fileState) === 2){
    startOrContinueDownFile(props.msg)
  } else if (Number(props.msg.msgContentJson.fileState) === 0 && Number(percentage) > 0) {
    pauseFileSync(props.msg)
  }
}

// 消息同步开始下载
const startOrContinueDownFile = (item) => {
  const cloneData = JSON.parse(JSON.stringify(item))
  const { File } = cloneData
  const downloadParams = {
    clientMsgID:item._id,// 将转发内部的单条消息id 设为消息id
    ...cloneData,
    ...File,
    fileUrl: File.uri,
    msgType: cloneData.messageType,
    ...props.nowSession
  }
  if (item.msgContentJson.fileState == 0) {
    window.api.startDownFile(downloadParams);
  }else{
    window.api.continueDownFile(downloadParams);
  }
};
// 消息同步暂停
const pauseFileSync = (item) => {
  const cloneData = JSON.parse(JSON.stringify({...item}))
  const { File } = cloneData
  const downloadParams = {
    clientMsgID:item._id,// 将转发内部的单条消息id 设为消息id
    ...cloneData,
    ...File,
    fileUrl: File.uri,
    msgType: cloneData.messageType,
    ...props.nowSession
  }
  window.api.pauseDownFile(downloadParams);
};

</script>

<style scoped lang="less">
.content-file {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  justify-content: space-between;
  z-index: 1;
  max-width: 220px;
  min-width: 200px;
  padding: 12px;
  box-sizing: border-box;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  margin: 10px 0;
  cursor: pointer;

  .content-file-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    margin-right: 20px;
    
    .filename {
      font-size: calc(var(--global-font-size) * 0.9375);
      color: #191919;
      line-height: 20px;
      margin-bottom: 10px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: break-spaces;
    }

    .filesize {
      font-size: var(--global-font-size);
      color: #b2b2b2;
    }
  }

  .img-filetype {
    width: 35px;
    height: 46px;
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
    
    img {
      width: 100%;
      height: 100%;
    }
    
    .percentage-box {
      width: 100%;
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      background-color: rgba(0, 0, 0, 0.3);
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1;
      .icon-container {
        width: 65%;
        display: flex;
        justify-content: center;
      }
    }
  }
}
</style>
