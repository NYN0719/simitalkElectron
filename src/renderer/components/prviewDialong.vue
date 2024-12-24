<template>
  <div>
    <el-dialog
      v-model="chatPrviewObj.clientMsgID"
      destroy-on-close
      center
      @close="cancle"
      class="custom-dialog"
    >
      <div v-if="chatPrviewObj.msgType == 1" class="prviewImg">
        <el-image
          :src="`file://${chatPrviewObj.localUrl}`"
          :lazy="true"
          :hide-on-click-modal="true"
          class="prviewImg-Img"
          :style="{
            width: chatPrviewObj.thumbWidth>720? chatPrviewObj.thumbWidth - 400 + 'px' :'100%',
            transform: chatPrviewObj.thumbWidth > 1000 ? 'scale(1.3)' : 'scale(1)'
          }"
        >
        </el-image>
      </div>
      <div v-if="chatPrviewObj.msgType == 13" class="prviewVideo">
        <video
          :src="`file://${chatPrviewObj.localUrl}`"
          autoplay
          controls
          style="width: 500px; height: 600px"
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
  height: 600px;
  max-height: 800px;
  
}
.custom-dialog {
  display: flex;
  align-items: center;
  justify-content: center;
}
.prviewVideo {
  width: 500px;
  height: 600px;
  display: flex;
  align-items: center;
  justify-content: center;
}
:deep(.el-dialog__body) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: auto !important;
}
</style>
