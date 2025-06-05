<template>
  <!-- 合并转发视频消息 -->
  <div
    class="videoMsg"
    @click="handlDownloadFile(chatItemData)"
    :class="{ videoItemHasImg: videoCoverImage && videoImageExists }"
    :style="{
      width: videoItemWidth + 'px',
      height: videoItemHeight + 'px',
      maxWidth: maxW + 'px',
      maxHeight: maxH + 'px',
    }"
  >
    <img
      :src="`file://${msg.videoImageLocalUrl}`"
      ref="imgRef"
      alt=""
      class="videoMsgImg videoCoverImage"
      @load="onImgLoad"
    />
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
              msg.msgContentJson.fileState == 2
            "
            alt=""
            class="uploadIcon"
            style="width: 15px; height: 15px"
            @click.stop="startOrContinueDownFile(msg)"
          />
          <img
            src="../../assets/images/pause.png"
            v-if="msg.msgContentJson.fileState == 0 && percentage > 0"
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
import { ElMessage } from "element-plus";
import { useChatStore } from "@/store/pinia";
import { ref, onMounted, computed } from "vue";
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
const chatStore = useChatStore();
const handlDownloadFile = async (chatItem) => {
  chatStore.chatPrviewObj = {};
  if (props.msg.msgContentJson.fileState == 1) {
    if (props.msg.messageType === 13) {
      // 检查视频文件是否存在
      const data = await window.api.checkFileExists(
        props.msg.msgContentJson.localUrl
      );
      if (!data.exists) {
        ElMessage({
          type: "error",
          message: "视频文件不存在,请重新下载",
        });
        // 重置视频状态
        props.msg.msgContentJson.fileState = 0;
        props.msg.msgContentJson.isUpload = false;
        props.msg.msgContentJson.percentage = 0;

        return;
      } else {
        const obj = {
          clientMsgID: props.msg._id,
          msgType: 13,
          localUrl: props.msg.msgContentJson.localUrl,
        };
        chatStore.setPrivewChat(obj);
      }
    }
  }
};
// 消息同步开始下载
const startOrContinueDownFile = (item) => {
  const cloneData = JSON.parse(JSON.stringify(item));
  console.log("cloneData", cloneData);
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
    ? `file://${props.msg.videoImageLocalUrl}`
    : props.msg.videoImageUrl;
});
const videoImageExists = ref(false);
onMounted(async () => {
  const videoImageLocalUrl = props.msg.videoImageLocalUrl;
  try {
    const result = await window.api.checkFileExists(videoImageLocalUrl);
    videoImageExists.value = result.exists;
  } catch (error) {
    console.error("检查文件是否存在时出错:", error);
    videoImageExists.value = false;
  }
});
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
  .videoCoverImage {
    width: 100%;
    height: 100%;
    object-fit: contain; // 保证图片完整显示
    display: block;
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
.videoMsgImg {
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
  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(calc(-50% - 10px), -50%);
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 1px solid #fff;
    background: transparent;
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
</style>
