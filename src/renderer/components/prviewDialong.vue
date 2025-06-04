<template>
  <div>
    <el-dialog
      :model-value="isShow"
      destroy-on-close
      center
      @close="cancle"
      class="custom-dialog"
      style="border-radius: 10px; width: 800px"
    >
      <div v-if="chatPrviewObj.msgType == 1" class="prviewImg">
        <el-image
          :src="`file://${chatPrviewObj.localUrl}`"
          :lazy="true"
          :hide-on-click-modal="true"
          class="prviewImg-Img"
        >
        </el-image>
      </div>
      <div
        v-if="chatPrviewObj.msgType == 13 && chatPrviewObj.localUrl"
        class="prviewVideo"
      >
        <video
          :src="`file://${chatPrviewObj.localUrl}`"
          autoplay
          controls
          style="width: 100%; height: 100%"
        ></video>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
const chatPrviewObj = computed(() => {
  return ref(chatStore.chatPrviewObj).value;
});
const isShow = computed(() => {
  return chatPrviewObj.value.clientMsgID != undefined;
});
const cancle = () => {
  chatStore.chatPrviewObj = {};
};
</script>
<style scoped lang="less">
.content-img {
  width: 100%;
}
.prviewImg {
  // width: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  // transform: scale(1.3)
}
.prviewImg-Img {
  width: 100%;
  // max-height: 600px;
}
.custom-dialog {
  display: flex;
  width: 800px;
  align-items: center;
  justify-content: center;
}
.prviewVideo {
  width: 500px;
  height: 600px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  video {
    video {
      transform: rotate(0deg) !important;
      -webkit-transform: rotate(0deg) !important;
      object-fit: contain;
      transform-origin: center center;
    }
  }
}
:deep(.el-dialog__body) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: auto !important;
}
</style>
