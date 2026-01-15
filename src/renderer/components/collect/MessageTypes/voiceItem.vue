<template>
  <CollectCard @click="handleClick" :item="item">
    <div class="content-voice">
      <p class="voice-time">{{ `${voiceData.VoiceTime + "″"}` }}</p>
      <img src="@/assets/images/collect/audio.png" alt="" class="icon-voice" />
    </div>
  </CollectCard>
</template>

<script setup>
import { ref, computed, inject } from "vue";
import CollectCard from "../collectCard.vue";
const { ipcRenderer } = window.electron;
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const multiSelectShow = inject("multiSelectShow", ref(false));

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const handleClick = () => {
 // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};

const openCollectItem = () => {
   // 打开新的聊天预览窗口
  ipcRenderer.send("open-chat-preview-window", {
    chatId: props.item.id,
    title: getI18nPath('textTitle') 
  });
};

const voiceData = computed(() => {
  return JSON.parse(props.item.chatContent)?.[0] || {};
});
defineExpose({
  openCollectItem,
});
</script>

<style scoped lang="less">
.content-voice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;

  .voice-time {
    font-size: var(--global-font-size);
    line-height: 20px;
    margin-left: 5px;
  }
  .icon-voice {
    background: #ededed;
    padding: 16px;
    width: 30px;
    border-radius: 6px;
  }
}
</style>
