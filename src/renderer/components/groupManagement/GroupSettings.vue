<template>
  <div class="group-settings">
    <div class="container">
      <p class="title">{{ getI18nPath('introduction') }}</p>
      <p class="title">{{ getI18nPath('tips') }}</p>
    </div>
    <div class="user-container">
     <div class="add-user-container" @click="addUser">
        <el-icon style="font-size: 20px;margin-right: 15px"><CirclePlusFilled /></el-icon>   
        <span>{{ getI18nPath('addUser') }}</span>
     </div>
    </div>
    <GroupUserManageDialog :userList="groupUserList" :visible.sync="visible" />
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { onMounted,ref } from "vue";
const { ipcRenderer } = window.electron;
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import GroupUserManageDialog from './components/GroupUserManageDialog.vue'
// 接收父组件传递的群组ID
const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});
const groupUserList = ref([])
const duptyGroupList = ref([])
const getDuptyGroupList = async () => {
  const res = await ipcRenderer.invoke("getGroupAllUsersByGroupId", props.groupId);
  groupUserList.value = res
  duptyGroupList.value = res.filter(e=>e.isDeputyGroupMaster)
  console.log(res)
}

const visible = ref(false)
const addUser = () => {
  visible.value = true
}
onMounted(() => {
  getDuptyGroupList()
})
</script>

<style scoped lang="less">
.group-settings {
  min-height: 400px;
  .container {
    padding: 20px;
  } 
  .title {
    font-size: 16px;
    margin-bottom: 15px;
    line-height: 20px;
  }
  .user-container {
    display: flex;
    margin: 0 20px;
    background: #F7F7F7;
    min-height: 200px;
    border-radius: 10px;
    border: 1px solid #C8C8C8;
    padding: 15px;
    .add-user-container {
      width: 100%;
      height: 50px;
      display: flex;
      align-items: center;
      padding: 0 15px;
      border-radius: 10px;
      background: #fff;
      border: 1px solid #C8C8C8;
      font-size: 16px;
      cursor: pointer;
    }
  }
}
</style>