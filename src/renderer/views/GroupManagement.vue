<template>
  <div class="group-management">
    <div class="top-bar">
    </div>
    <div class="tabs-container">
      <div class="tab-sidebar">
        <!-- <h2 class="title">{{ getI18nPath('title') }}</h2> -->
        <div 
          v-for="tab in tabs" 
          :key="tab.name" 
          :class="['tab-item', { 'active': activeTab === tab.name }]"
          @click="activeTab = tab.name"
        >
         <el-icon style="font-size: 20px;margin:0 5px"><component :is="tab.icon" ></component></el-icon> 
         {{ getI18nPath(tab.name) }}
        </div>
      </div>
      <div class="tab-content">
        <component 
          :is="activeComponent" 
          :groupId="groupId" 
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
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const route = useRoute();

// 响应式数据
const activeTab = ref('invite');
const groupId = ref('');
const groupName = ref('');
// 群主
const isGroupMaster = ref(false);
// 副管理员
const isDeputyGroupMaster = ref(false);
// 标签页配置
const tabs = computed(() => {
  const baseTabs = [
    { name: 'inviteConfirmation', icon: 'User', component: InviteConfirmation },
    { name: 'groupSettings', icon: 'Setting', component: GroupSettings },
    { name: 'muteManagement', icon: 'MuteNotification', component: MuteManagement },
  ];
  if (isGroupMaster.value || isDeputyGroupMaster.value) {
    baseTabs.push({ name: 'disbandGroup', icon: 'CircleClose', component: DisbandGroup });
  }
  return baseTabs;
});

// 计算当前激活的组件
const activeComponent = computed(() => {
  const tab = tabs.value.find(t => t.name === activeTab.value);
  return tab ? tab.component : null;
});

// 从路由参数获取数据
onMounted(() => {
  groupId.value = route.query.groupId || '';
  groupName.value = route.query.groupName || '';
  isGroupMaster.value = route.query.isGroupMaster === 'true';
  isDeputyGroupMaster.value = route.query.isDeputyGroupMaster === 'true';
  // 如果不是群主，默认显示第一个标签页
  if (!isGroupMaster.value) {
    activeTab.value = 'invite';
  }
});
</script>

<style scoped lang="less">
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
  width: 200px;
  background-color: #fff;
  border-right: 1px solid #e6e6e6;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 10px;
}

.tab-item {
  height: 40px;
  line-height: 40px;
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
  overflow-y: auto;
  height: 100%;
  padding: 20px;
  background: #EDEDED;
}

.tab-panel {
  height: 100%;
  box-sizing: border-box;
}
</style>