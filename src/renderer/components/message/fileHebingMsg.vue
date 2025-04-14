<template>
  <div class="fileMsg"  @click="handlDownloadFile">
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
        :src="`../../assets/images/filetype/filetype_${isValidFileType}.png`"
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
                src="../../assets/images/upload.png"
                v-if="
                  (msg.msgContentJson?.fileState == 0 && percentage == 0) ||
                  (msg.msgContentJson?.fileState == 2 && !isDownloading)
                "
                alt=""
                style="width: 15px; height: 15px; transform: rotate(180deg)"
                @click.stop="startOrContinueDownFile(msg)"
              />
              <img
                src="../../assets/images/pause.png"
                v-if="
                  msg.msgContentJson?.fileState == 0 && percentage > 0 && isDownloading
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
import { ref, computed } from "vue";
import { formatString } from "@/common/utils";
import { ElMessage } from "element-plus";
const { ipcRenderer } = window.electron;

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
const isValidFileType = computed(() => {
  const type = Number(props.msg.msgContentJson.type);
  return type >= 0 && type <= 6 ? type : 5;
});
const isDownloading = ref(false)
const handlDownloadFile = async () => {
  if(props.msg.msgContentJson.fileState == 1){
  const data = await window.api.checkFileExists(
      props.msg.msgContentJson.localUrl || props.msg.msgContentJson.fileURL
    );
    if (data.exists) {
      ipcRenderer.send(
        "open-file",
        props.msg.msgContentJson.localUrl || props.msg.msgContentJson.fileURL
      );
    } else {
      ElMessage({
        type: "error",
        message: "文件不存在,请重新下载",
      });
      props.msg.msgContentJson.fileState = 0;
      props.msg.msgContentJson.isUpload = false;
      props.msg.msgContentJson.percentage = 0;
    }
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
  isDownloading.value = true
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
  isDownloading.value = false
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
  .fileMsg_left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: 15px;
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
