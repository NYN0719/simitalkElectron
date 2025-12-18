<template>
  <div>
    <!-- 语音通话/视频通话消息 -->
    <div :class="`${chatItem.msgBelong === 0 ? 'self' : ''} content-call`" @click="startVoiceCall">
      <img :class="{'reject': getRejectStatus(),icon:true}" src="../../assets/images/svg/call.png" alt=""  /> {{ getRenderText(chatItem.msgContent) }}
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useOnline } from "@/store/store";
import { createMessage } from "@/common/plugins/globalMessage";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;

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
  // 多选状态下不允许回拨
  if (props.multiSelect) {
    return;
  }
  if(!online.value){
    return createMessage(getI18nPath("noNetwork"));
  }
  window.electron.ipcRenderer.send('voice-call-start', { thirdID: chatStore.nowSession.thirdID  });
}

function getRejectStatus(){
  const chatItem = props.chatItem;
  let obj = {};
  try{
    obj = JSON.parse(chatItem.msgContent);
  }catch(e){
    console.error('Error parsing JSON:', e);
    return false;
  }
  
  return [3,4,5,6,10,11].includes(obj.callState);
}

function getRenderText(data){
  if(!data) return "";
  const chatItem = props.chatItem;
  let obj = {};
  try{
    obj = JSON.parse(data);
  }catch(e){
    console.error('Error parsing JSON:', e);
  }
  let msg = "";
  switch(obj.callState){
    case 3:
    case 6:
      msg = getI18nPath(`voiceStatus${obj.callState}`);
      if(chatItem.msgBelong == 0){
        return getI18nPath(`other`)+msg;
      }
      return msg;
    case 5:
      msg = getI18nPath(`voiceStatus${obj.callState}`);
      if(chatItem.msgBelong == 1){
        return getI18nPath(`other`)+msg;
      }
      return msg;
    case 7:
        msg = getI18nPath(`voiceStatus${obj.callState}`,{time: formatTime(obj.callTime)});
        return msg;
    default:
      return getI18nPath(`voiceStatus${obj.callState}`, {
        time: formatTime(obj.callTime)
      });      
  }
}

function formatTime(time) {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = time % 60;
    
    if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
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
    &.reject{transform: rotate(133deg);}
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