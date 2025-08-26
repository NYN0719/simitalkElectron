<template>
  <div class="fileMsg"  @click="handleFileClick">
    <!-- {{ msg }} -->
    <!-- 暂不支持的消息类型 -->
    <div class="fileMsg_left">
      <div class="fileMsg_left_top">
        {{ formatString(msg.msgContentJson.fileName, 20) }}
      </div>
      <div class="fileMsg_left_bot">
        {{ msg.msgContentJson.fileSize }}
      </div>
    </div>
    <div class="fileMsg_right">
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
  </div>
</template>

<script setup>
import { computed } from "vue";
import { formatString } from "@/common/utils";
import { ElMessage } from "element-plus";
const { ipcRenderer } = window.electron;

// Add dynamic imports for file type images
const fileTypeImages = {
  0: new URL('../../assets/images/filetype/filetype_0.png', import.meta.url).href,
  1: new URL('../../assets/images/filetype/filetype_1.png', import.meta.url).href,
  2: new URL('../../assets/images/filetype/filetype_2.png', import.meta.url).href,
  3: new URL('../../assets/images/filetype/filetype_3.png', import.meta.url).href,
  4: new URL('../../assets/images/filetype/filetype_4.png', import.meta.url).href,
  5: new URL('../../assets/images/filetype/filetype_5.png', import.meta.url).href,
  6: new URL('../../assets/images/filetype/filetype_6.png', import.meta.url).href,
};

// Default file type image for fallback
const defaultFileTypeImage = new URL('../../assets/images/filetype/filetype_5.png', import.meta.url).href;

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
const colors = [
  { color: "#f56c6c", percentage: 25 },
  { color: "#f56c6c", percentage: 50 },
  { color: "#f56c6c", percentage: 75 },
  { color: "#f56c6c", percentage: 100 },
];
const getFileTypeImage = computed(() => {
  const type = Number(props.msg.msgContentJson.fileType);
  return fileTypeImages[type] || defaultFileTypeImage;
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
.fileMsg {
  margin: 10px 0;
  display: flex;
  max-width: 200px;
  justify-content: space-between;
  background: #fff;
  padding: 12px;
  border-radius: 10px;
  cursor: pointer;
  .fileMsg_left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: calc(var(--global-font-size) * 0.9375);
    color: #b2b2b2;
    .fileMsg_left_top {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: break-spaces;
    }
  }
  .fileMsg_right {
    width: 35px;
    height: 46px;
    background: #fff;
    flex-wrap: 1;
    position: relative;
    cursor: pointer;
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
