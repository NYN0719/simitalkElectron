<template>
  <div class="group-settings">
    <div class="container">
      <p class="title">{{ getI18nPath('introduction') }}</p>
      <p class="title">{{ getI18nPath('tips') }}</p>
    </div>
    <div class="user-container">
      <div class="add-user-container" @click="addUser">
        <el-icon style="font-size: 20px;margin-right: 15px">
          <CirclePlusFilled />
        </el-icon>
        <span>{{ getI18nPath('addUser') }}</span>
      </div>
      <div class="user-list" v-custom-scroll>
        <RecycleScroller class="scroller" :items="duptyGroupList" :item-size="120" key-field="userId" :buffer="200"
          :prerender="10" v-slot="{ item }">
          <div class="user-item" :key="item.userId">
            <div class="user-info">
              <CommonAvatarImage class="user-avatar" :url="item.userHeadUrl" :name="`user-${item.userId}`" />
              <span class="user-name">{{ item.markName || item.userMarkName || item.userNick }}</span>
              <span class="remove-btn" @click="handleRemoveUser(item)">{{ getI18nPath('remove') }}</span>
            </div>
            <div class="remove-user-msg">
              <span>{{ getI18nPath('removeUserMsg') }}</span>
              <el-switch v-model="item.revokePermissions" :active-value="1" :inactive-value="0"
                @change="handleRemoveUserMsgChange(item)" />
            </div>
          </div>
        </RecycleScroller>
      </div>
    </div>
    <GroupUserManageDialog :list="leftUserList" @refresh="refreshList" :duptyGroupList="duptyGroupList" :groupId="groupId" v-model:visible="visible" />
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { onMounted, ref } from "vue";
const { ipcRenderer } = window.electron;
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import GroupUserManageDialog from './components/GroupUserManageDialog.vue'
import CommonAvatarImage from "@/components/commonAvatarImage.vue"
import { useAsyncData } from "@/api";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { getUserInfo } from "@/store";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { ElMessageBox } from "element-plus";

const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});
const groupUserList = ref([])
const duptyGroupList = ref([])
const leftUserList = ref([])
const getDuptyGroupList = async (list) => {
  const res = await ipcRenderer.invoke("getGroupAllUsersByGroupId", props.groupId);
  res.forEach(item => {
    item.revokePermissions = item.revokePermissions || 0
  })
  groupUserList.value = res
  duptyGroupList.value = res.filter(e => e.isDeputyGroupMaster)
  leftUserList.value = res.filter(e =>!e.isGroupMaster)

}
const refreshList = async (list) => {
  console.log(list)
  await getDuptyGroupList()
  sendSocket(list, 1)
}
const sendSocket = async (data, type) => {
  const userInfo = await getUserInfo();
  let userNicks = data.map(e => e.userNick)
  let managerUserID = data.map(e => e.userId)
  sendMessage({
    "objectType": 1,
    "chartType": 1,
    "messageType": 50,
    "groupId": props.groupId,
    "sendUserId": userInfo.id,
    "messageBody": {
      "clientMessageId": messageIdGenerator(),
      "messageId": messageIdGenerator(),
      "groupMasterMessage": {
        "managerUserID": managerUserID,
        "userNicks": userNicks,
        "type": type
      }
    },
    "msgTime": Date.now()
  })
}

const visible = ref(false)
const addUser = () => {
  visible.value = true
}
const handleRemoveUserMsgChange = async (item) => {

  await useAsyncData('updateGroupRevokePermissions', {
    groupId: item.groupId,
    userId: item.userId,
    open: !!item.revokePermissions,
  })
  await syncReplaceGroupUsers(props.groupId)
  getDuptyGroupList()
}
const handleRemoveUser = async (item) => {
  await ElMessageBox.confirm( getI18nPath('confirmRemove'), {
    type: 'warning',
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  })
  const userInfo = await getUserInfo();
  await useAsyncData('delGroupDeputyMaster', {
    groupId: props.groupId,
    userId: userInfo.id,
    deputyUserList: [item.userId]
  })
  await syncReplaceGroupUsers(props.groupId)
  getDuptyGroupList()
  sendSocket([item], 0)
}
onMounted(() => {
  getDuptyGroupList()
})
</script>

<style scoped lang="less">
.group-settings {
  min-height: 400px;
  font-size: 14px;
  overflow: hidden;
  .container {
    padding: 5px 20px;
  }

  .title {
    font-size: 14px;
    margin-bottom: 15px;
    line-height: 20px;
  }

  .user-container {
    display: flex;
    flex-direction: column;
    margin: 0 20px;
    background: #F7F7F7;
    min-height: 200px;
    border-radius: 10px;
    border: 1px solid #C8C8C8;
    padding: 15px 0;

    .add-user-container {
      height: 50px;
      display: flex;
      align-items: center;
      padding: 0 15px;
      border-radius: 10px;
      background: #fff;
      border: 1px solid #C8C8C8;
      cursor: pointer;
      margin: 0 15px;
    }

    .user-list {
      margin-top: 30px;
      height: calc(100vh - 300px);
      overflow-y: auto;
      padding: 0 15px;
      .user-item {
        display: flex;
        flex-direction: column;
        border-radius: 10px;
        background: #fff;
        padding: 15px;
        border: 1px solid #C8C8C8;
        margin-bottom: 10px;

        .user-info {
          flex: 1;
          display: flex;
          align-items: center;

          .user-name {
            margin-left: 10px;
            flex: 1;
            word-break: break-word;
          }

          .remove-btn {
            color: #FF4D4F;
            cursor: pointer;
            flex-shrink: 0;
          }

          .user-avatar {
            width: 40px;
            height: 40px;
            border-radius: 10px;
          }
        }

        .remove-user-msg {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 5px;
        }
      }
    }
  }
}
</style>