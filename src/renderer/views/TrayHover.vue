<template>
  <div class="container" id="container">
    <ul class="sessionList">
      <li v-for="item in sessionList" :key="item.thirdType+'_'+item.thirdID" @click="selectSession(item)">
        <el-badge :value="item.unreadNum > 99 ? '99+' : item.unreadNum">
          <CommonAvatarImage 
            :url="item.sessionPic" 
            :name="getAvatarName(item)" 
          />
        </el-badge>
        
        <div class="sessionName">
          {{ item.sessionName }}
        </div>
      </li>
    </ul>
    <div class="buttons">
      <div type="primary" @click="ignore">{{getI18nPath('ignore')}}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useChatStore } from '@/store/pinia'
import CommonAvatarImage from '@/components/commonAvatarImage.vue'
import { nextTick } from 'process';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const { ipcRenderer } = window.electron

const sessionList = ref([]);

onMounted(() => {
  ipcRenderer.on('tray-hover-window-session-list', (event, data) => {
    sessionList.value = data
    nextTick(() => {
      const height = document.getElementById("container").clientHeight
      ipcRenderer.send('tray-hover-window-session-list-ready', height)
    })
  })

  document.addEventListener('mouseenter', () => {
    ipcRenderer.send('tray-hover-window-mouseenter')
  })

  document.addEventListener('mouseleave', () => {
    ipcRenderer.send('tray-hover-window-mouseleave')
  })
})

function ignore(){
  ipcRenderer.send('tray-hover-window-ignore')
}


function selectSession(item){
  ipcRenderer.send('tray-hover-window-select-session', {})
  if(sessionList.value.length === 1){
    ipcRenderer.send('stop-tray-flash');
  }
  ipcRenderer.send("notifyMainWindow",{
    method: "changeNowSession",
    focus: true,
    data: {
        thirdID: item.thirdID,
        chartType: item.thirdType,
        sessionPic: item.sessionPic,
        sessionName: item.sessionName,
    }
  })
}

function getAvatarName(item){
  if(item.thirdType==1){
    return `group-${item.thirdID}`
  }else{
    return `user-${item.thirdID}`
  }
}
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px;
}

.container{
  padding-top: 10px;
}
.sessionList{
  max-height: 230px; overflow-y: auto; margin-right: 5px;;
  li{
    display: flex; padding: 10px 15px; align-items: center; gap: 10px; cursor: pointer;
    img{width: 36px; height: 36px; border-radius: 12px;}
  }
  .sessionName{overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
}
.buttons{
  text-align: right; padding: 15px 15px 20px; border-top: 1px solid #e0e0e0; color: #5B6B92;
  div{
    cursor: pointer;
  }
}
</style>
