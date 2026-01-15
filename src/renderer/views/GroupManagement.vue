<template>
  <div class="group-management">
    <div class="top-bar">
    </div>
    <div class="tabs-container">
      <div class="tab-sidebar">
        <div 
          v-for="tab in tabs" 
          :key="tab.name" 
          :class="['tab-item', { 'active': activeTab === tab.name }]"
          @click="activeTab = tab.name"
        >
         <img v-if="tab.img" :src="tab.img" alt="" style="width: 28px;height: 28px;margin:0 2px 0 1px;">
         <el-icon v-else style="font-size: 20px;margin:0 5px"><component :is="tab.icon" ></component></el-icon> 
         {{ getI18nPath(tab.name) }}
        </div>
      </div>
      <div class="tab-content">
        <component 
          :is="activeComponent" 
          :groupId="groupId" 
          :isGroupMaster="isGroupMaster"
          :isDeputyGroupMaster="isDeputyGroupMaster"
          :key="activeTab"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import InviteConfirmation from '@/components/groupManagement/InviteConfirmation.vue';
import GroupSettings from '@/components/groupManagement/GroupSettings.vue';
import MuteManagement from '@/components/groupManagement/MuteManagement.vue';
import DisbandGroup from '@/components/groupManagement/DisbandGroup.vue';
import TransferOwnership from '@/components/groupManagement/TransferOwnership.vue';
import useI18nPath from "@/hook/useI18n";
const { ipcRenderer } = window.electron;
import mute from '@/assets/mute.png'
import account from '@/assets/account.png'
import switchIcon from '@/assets/zr.png'
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const route = useRoute();

// 响应式数据
const activeTab = ref('inviteConfirmation');
const groupId = ref('');
const groupName = ref('');
// 群主
const isGroupMaster = ref(false);
// 副管理员
const isDeputyGroupMaster = ref(false);
// 标签页配置
const tabs = computed(() => {
  let baseTabs = [
    { name: 'inviteConfirmation', img: account, component: InviteConfirmation },
    { name: 'muteManagement', img: mute, component: MuteManagement },
  ];
  if (isGroupMaster.value) {
    baseTabs = [
    { name: 'inviteConfirmation', img: account, component: InviteConfirmation },
    { name: 'groupSettings', icon: 'Setting', component: GroupSettings },
    { name: 'muteManagement', img: mute, component: MuteManagement },
    { name: 'transferOwnership', img: switchIcon, component: TransferOwnership },
    { name: 'disbandGroup', icon: 'CircleClose', component: DisbandGroup }
  ];
  }
  return baseTabs;
});

// 计算当前激活的组件
const activeComponent = computed(() => {
  const tab = tabs.value.find(t => t.name === activeTab.value);
  return tab ? tab.component : null;
});

const initManagement = (query) => {
  groupId.value = query.groupId || '';
  groupName.value = query.groupName || '';
  isGroupMaster.value = query.isGroupMaster === 'true';
  isDeputyGroupMaster.value = query.isDeputyGroupMaster === 'true';
  activeTab.value = 'inviteConfirmation';
}

// 从路由参数获取数据
onMounted(() => {
   initManagement(route.query)
   ipcRenderer.on('update-window-url', (_, query) => {
      const queryObj = Object.fromEntries(new URLSearchParams(query))
      initManagement(queryObj)
  })
});
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}  
.group-management {
  padding: 0;
  height: 100vh;
  background-color: #f5f5f5;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  .top-bar {
    height: 30px;
    -webkit-app-region: drag;
  }
}

.tabs-container {
  display: flex;
  width: 100%;
  flex: 1;
  overflow: hidden;
}

.tab-sidebar {
  background-color: #fff;
  border-right: 1px solid #c8c8c8;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 10px;
  width: 240px;
}

.tab-item {
  height: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: wrap;
  // line-height: 40px;
  text-align: left;
  cursor: pointer;
  position: relative;
  margin: 2px 0;
  border-radius: 6px;
  padding: 6px 2px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  -webkit-app-region: no-drag;
  font-size: 14px;
  &.active {
    background-color: #e9e9e9;
    font-weight: 500;
  }

  &:hover:not(.active) {
    background-color: #F7F7F7;
  }
}

.tab-content {
  flex: 1;
  box-sizing: border-box;
  height: 100%;
  padding: 20px;
  background: #EDEDED;
}

.tab-panel {
  height: 100%;
  box-sizing: border-box;
}
</style>