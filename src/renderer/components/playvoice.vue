<script setup>
import { ref,computed,watch } from 'vue'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
const voiceObj = computed(() => {
  return ref(chatStore.voiceObj).value;
});
const voiceUrl = ref('')
const voiceaudio = ref(null);
watch(voiceObj,(newValue, oldValue)=>{
  if(newValue.isPlay){
    voiceUrl.value = newValue.voiceUrl
    setTimeout(()=>{
      playAudio()
    },100)
  }else{
    pauseAudio()
  }
})

//播放音频
const playAudio = () => {
  voiceaudio.value?.play();
}
//停止播放
const pauseAudio = () => {
  voiceaudio.value.pause();
}
//重置
</script>
<template>
  <div class="voice">
    <audio :src="voiceUrl" ref="voiceaudio"></audio>
  </div>
</template>
<style scoped>
  .voice{
    display: none;
  }
</style>