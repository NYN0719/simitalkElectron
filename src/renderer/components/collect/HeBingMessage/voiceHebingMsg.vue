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
  </div>
  <div class="voice">
    <audio ref="voiceAudio" :src="voiceUrl" preload="auto"></audio>
  </div>
</template>
<script setup>
import { ref, watch } from "vue";
const { ipcRenderer } = window.electron;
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
  console.log("voiceIsPlay", voiceIsPlay.value);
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
watch(
  () => props.msg.localUrl,
  (newVal) => {
    console.log("newVal", props.msg);
    if (newVal) {
      voiceUrl.value = `file://${newVal}`;
    } else if(props.msg.Voice){
      // 下载文件
      console.log("下载文件", props.msg);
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
  },
  {
    immediate: true,
  }
);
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
}
.voice {
  display: none;
}
</style>
