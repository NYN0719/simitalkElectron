<template>
  <div>
    <!-- 语音通话/视频通话消息 -->
    <div :class="`${chatItem.msgBelong === 0 ? 'self' : ''} content-call`" @click="startVoiceCall">
      <img class="icon" src="../../assets/images/svg/call.svg" alt=""  /> {{ getRenderText(chatItem.msgContent) }}
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";

const { getI18nPath } = useI18nPath(__I18N_PATH__);

const chatStore = useChatStore();
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
});

function startVoiceCall(){
  window.electron.ipcRenderer.send('voice-call-start', { thirdID: chatStore.nowSession.thirdID  });
}

function getRenderText(data){
  if(!data) return "";
  let obj = {};
  try{
    obj = JSON.parse(data);
  }catch(e){
    console.error('Error parsing JSON:', e);
  }
  return getI18nPath(`voiceStatus${obj.callState}`, {
    time: formatTime(obj.callTime)
  });
}

function formatTime(time) {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
</script>

<style scoped lang="less">
.content-call {
  font-size: var(--global-font-size);
  
  line-height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;

  .icon{
    width: 20px;height: 20px;margin-right: 4px;
  }
  
  &.self{
    color: #FFF;

    .icon{
    filter: invert(1) grayscale(1) brightness(2);
    -webkit-filter: invert(1) grayscale(1) brightness(2);
  }
  }

  
}
</style> 