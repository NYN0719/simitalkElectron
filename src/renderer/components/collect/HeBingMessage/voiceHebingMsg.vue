<template>
  <div
    class="voiceMsg"
    :style="{ width: `${(msg.VoiceTime / 45) * 100 + 40}px` }"
    @click="handleVoiceClick"
  >
    <img
      src="@/assets/images/icon_voice.png"
      alt=""
      class="icon-voice"
      v-if="!voiceIsPlay"
    />
    <img
      src="@/assets/images/icon_voice01.gif"
      alt=""
      class="icon-voice"
      v-else
    />
    {{ msg.VoiceTime }}″
    <div v-if="!isHasAndExistLocalFile" class="mask-download" @click="downloadVoice">
      <img
        class="download"
        src="@/assets/images/upload.png"
        alt=""
        v-if="!msg.downloadStatus||msg.downloadStatus == DOWNLOAD_STATUS.SILENCE"
      />
      <img
        class="pause"
        src="@/assets/images/pause.png"
        alt=""
        v-else
      />
    </div>
  </div>
  <div class="voice">
    <audio ref="voiceAudio" :src="voiceUrl" preload="auto"></audio>
  </div>
</template>
<script setup>
import { ref, watch, onMounted } from "vue";
const { ipcRenderer } = window.electron;
import { DOWNLOAD_STATUS } from "../MessageTypes/index"
const props = defineProps({
  msg: {
    type: Object,
  },
  collectId: {
    type: [String, Number],
    required: true,
  },
});
const voiceAudio = ref(null);
const voiceUrl = ref("");
const voiceIsPlay = ref(false);
const handleVoiceClick = () => {
  if(!isHasAndExistLocalFile.value){
    return
  }
  if (!voiceIsPlay.value) {
    playVoice();
    setTimeout(() => {
      voiceIsPlay.value = false;
      },Number(props.msg.VoiceTime) * 1000);
  } else {
    pauseVoice();
  }
};
const playVoice = () => {
  voiceUrl.value = `file://${props.msg.localUrl}`;
  voiceAudio.value.play();
  voiceIsPlay.value = true;
};
const pauseVoice = () => {
  voiceAudio.value.pause();
  voiceIsPlay.value = false;
};
const isHasAndExistLocalFile = ref(true)
const checkLocalFileExist = async () => {
  if (props.msg.localUrl) {
    const result = await window.api.checkFileExists(props.msg.localUrl);
    isHasAndExistLocalFile.value = result.exists
  }else{
    isHasAndExistLocalFile.value = false
  }
}
watch(
  () => props.msg.localUrl,
  (newVal) => {
    if (newVal) {
      checkLocalFileExist()
      voiceUrl.value = `file://${newVal}`;
    } else if(props.msg.Voice){
      downloadVoice()
    }
  },
);
const downloadVoice = () => {
  // 下载文件
  const fileName = props.msg._id + "." + props.msg.Voice.split(".").pop();
      ipcRenderer.send("startDownloadCollect", {
        type: "hebing",
        hebingId: props.msg._id,
        collectId: props.collectId,
        fileUrl: props.msg.Voice,
        fileName: fileName,
        updateUrlDbKey: "localUrl",
        updateStatusDbKey: "downloadStatus",
      });
}
onMounted(() => {
  checkLocalFileExist()
})

</script>
<style scoped lang="less">
.voiceMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: var(--global-font-size);
  color: #333;
  line-height: 1.5;
  word-break: break-all;
  background: #fff;
  border-radius: 8px;
  max-width: 50%;
  min-width: 100px;
  padding: 10px;
  display: flex;
  align-items: center;
  .icon-voice {
    width: 20px;
    height: 20px;
    margin-right: 10px;
  }
  position: relative;
}
.voice {
  display: none;
}
.mask-download {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  color: #fff;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  :deep(.el-icon) {
    font-size: 20px;
  }
  .download {
    width: 20px;
    height: 20px;
    transform: rotate(180deg);
    padding: 6px;
    border-radius: 50%;
    background-color: rgba(0, 0, 0, 0.4);
    border: 2px solid #fff;
    margin-right: 6px;
  }
  .pause {
    width: 20px;
    height: 20px;
    margin-right: 6px;
    padding: 6px;
    border-radius: 50%;
    background-color: rgba(0, 0, 0, 0.4);
    border: 2px solid #fff;
  }
}
</style>
