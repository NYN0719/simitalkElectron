<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
const voiceObj = computed(() => {
  return ref(chatStore.voiceObj).value;
});
const voiceUrl = ref('')
const voiceaudio = ref(null);
watch(voiceObj,(newValue, oldValue)=>{
  if(newValue.isPlay){
    // 添加 file:// 协议前缀
    voiceUrl.value = `file://${newValue.localUrl}`
    // 确保URL设置后再播放
    nextTick(() => {
      playAudio()
    })
  }else{
    pauseAudio()
  }
})

//播放音频
const playAudio = () => {
  try {
    if (!voiceaudio.value) {
      console.error('Audio element not found')
      return
    }
    voiceaudio.value.play().catch(error => {
      console.error('Error playing audio:', error)
    })
  } catch (error) {
    console.error('Error in playAudio:', error)
  }
}
//停止播放
const pauseAudio = () => {
  try {
    if (!voiceaudio.value) {
      console.error('Audio element not found')
      return
    }
    voiceaudio.value.pause()
  } catch (error) {
    console.error('Error in pauseAudio:', error)
  }
}
</script>
<template>
  <div class="voice">
    <audio ref="voiceaudio" :src="voiceUrl" preload="auto"></audio>
  </div>
</template>
<style scoped>
  .voice{
    display: none;
  }
</style>