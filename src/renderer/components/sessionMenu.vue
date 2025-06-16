<template>
    <ul :style="ulStyle" class="sessionMenu">
        <li @click="changeTopUp">{{contextItem.isTop===1?getI18nPath('cancelPinChat'):getI18nPath('pinChat')}}</li> 
        <li @click="changeDisturb">{{contextItem.disturbSetting===1?getI18nPath('cancelMsgRemind'):getI18nPath('msgRemind')}}</li>
    </ul>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue';
import {updateSessionStatus} from '@/api/session';
const { ipcRenderer } = window.electron;
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  contextItem: Object,
  contextPosition:{x:Number,y:Number}
});

const emit = defineEmits(['hide']);

function changeTopUp(){
  ipcRenderer.send('changeSessionStatus',{...props.contextItem},{isTop:props.contextItem.isTop===1?0:1})
  updateSessionStatus({...props.contextItem},{isTop:props.contextItem.isTop===1?0:1})
  emit('hide');
}

function changeDisturb(){
  ipcRenderer.send('changeSessionStatus',{...props.contextItem},{disturbSetting:props.contextItem.disturbSetting===1?0:1})
  updateSessionStatus({...props.contextItem},{disturbSetting:props.contextItem.disturbSetting===1?0:1})
  emit('hide');
}

const ulStyle = computed(() => ({
  top: `${props.contextPosition.y}px`,
  left: `${props.contextPosition.x}px`
}));

function handleClickOutside(event) {
  const menu = document.querySelector('.sessionMenu');
  if (menu && !menu.contains(event.target)) {
    emit('hide');
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

</script>

<style scoped lang="less">
.sessionMenu{
    background: #e5e5e5; width: 150px; padding: 5px; border-radius: 5px; line-height: 25px; position: fixed; top: 0; left: 0; z-index: 1000; box-shadow:  2px 0 2px #ccc;
    li:hover{background: #5f98f6; color: #fff;}
}
</style>