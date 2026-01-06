<template>
  <div>
    <!-- 语音消息 如裹clientMsgID后拼接_forword为转发的语音消息 消息体展示语音二字 否则正常展示-->
    <div
      class="content-voice"
      v-if="!chatItem.clientMsgID.includes('forword')"
      :style="{ width: `${(chatItem.voiceTime / 45) * 100 + 40}px` }"
      @click="handleVoiceClick"
    >
      <p class="voice-time">{{ `${chatItem.voiceTime + "″"}` }}</p>
      <img
        class="icon-voice"
        :class="{ 'rotate-180': chatItem.msgBelong === 0 }"
        src="@/assets/images/icon_voice.png"
        alt=""
        v-if="!voiceIsPlay"
      />
      <img
        class="icon-voice"
        :class="{ 'rotate-180': chatItem.msgBelong === 0 }"
        src="@/assets/images/icon_voice01.gif"
        alt=""
        v-else
      />
    </div>
    <div
      class="voice-time"
      v-else
    >
      {{ getI18nPath('voice') }}
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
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

const handleVoiceClick = () => {
  if (props.multiSelect) {
    return null;
  }
  return playvoice();
};

const voiceIsPlay = ref(false);
const chatStore = useChatStore();

const playvoice = () => {
  chatStore.setVoiceClientMsgID(props.chatItem.clientMsgID);
  if (voiceIsPlay.value) {
    const voiceObj = {
      isPlay: false,
      voiceUrl: "",
      voiceTime: 0,
      localUrl: "",
    };
    chatStore.setVoiceObj(voiceObj);
    voiceIsPlay.value = false;
  } else {
    const voiceObj = {
      isPlay: true,
      voiceUrl: props.chatItem.voiceURL,
      voiceTime: props.chatItem.voiceTime,
      localUrl: props.chatItem.localUrl,
    };
    chatStore.setVoiceObj(voiceObj);
    voiceIsPlay.value = true;
    setTimeout(
      () => {
        voiceIsPlay.value = false;
      },
      Number(props.chatItem.voiceTime) * 1000
    );
  }
};
</script>

<style scoped lang="less">
.content-voice {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  cursor: pointer;
  cursor: pointer;
  .icon-voice {
    width: 16px;
    height: 16px;
  }
  .rotate-180 {
    transform: rotate(180deg);
  }

  .voice-time {
    font-size: var(--global-font-size);
    line-height: 20px;
    margin-left: 5px;
    cursor: pointer;
    
  }
}
.voice-time {
  font-size: var(--global-font-size);
  line-height: 20px;
  cursor: pointer;
  user-select: text;
}
</style> 