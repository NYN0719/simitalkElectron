<template>
  <div class="CloudStorage-container">
    <CloudStorage v-if="groupId" :key="groupId" :space-type="4" :group-id="groupId" :group-name="groupName"></CloudStorage>
   </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import CloudStorage from '@/components/cloudStorage/index.vue'
const { ipcRenderer } = window.electron;

const route = useRoute()

// 从 URL 参数获取群组ID
const groupId = ref('')
const groupName = ref('')
const initGroupId = (query) => {
    groupId.value = query.groupId || ''
    groupName.value = query.groupName || ''
}
// 从路由参数获取数据
onMounted(() => {
   initGroupId(route.query)
   ipcRenderer.on('update-window-url', (_, query) => {
      const queryObj = Object.fromEntries(new URLSearchParams(query))
      initGroupId(queryObj)
  })
});
</script>
<style scoped lang="less">
.CloudStorage-container {
  height: 100vh;
  width: 100vw;
}
</style>