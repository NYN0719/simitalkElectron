<template>
  <div class="mute-management">
    <el-input class="search-input" clearable v-model="searchText" @input="debounceSearch"
      :placeholder="getI18nPath('search')" :prefix-icon="Search" />
    <div class="user-container" v-custom-scroll  v-loading="loading" element-loading-background="rgba(255, 255, 255, 0.3)">
      <div>
        <div v-for="item in groupsMembers" :key="item.name" class="user-item">
          <div class="title-box">
            {{ item.name }}
            <el-link underline="never" @click="muteAllChange(item, hasMuteUser(item.list))" v-if="item.tag !== 'master'">
              {{ hasMuteUser(item.list) ? getI18nPath('cancelMuteAll') : getI18nPath('muteAll') }}
            </el-link>
          </div>
          <ul class="user-list" :style="{ height: item.list.length * 70 + 'px', maxHeight: '350px' }">
            <RecycleScroller class="scroller" :items="item.list" :item-size="70" key-field="userId" :buffer="200"
              :prerender="10" v-slot="{ item: user,index }">
              <li :key="user.userId" class="user-list-item" :style="{borderBottom: index === item.list.length - 1 ? 'none' : '1px solid #c8c8c8'}">
                <CommonAvatarImage class="user-avatar" :url="user.userHeadUrl" :name="`user-${user.userId}`" />
                <authBadge 
                  class="user-name"
                  :nickname="user.markName || user.userMarkName || user.userNick"
                  :user-id="user.userId"
                  type="user"
                />
                <div class="spacer"></div>
                <el-switch v-if="item.tag !== 'master'" v-model="user.userWordsState" :active-value="1"
                  :inactive-value="0" @change="handleMuteChange(user)" :before-change="() => beforeChange(user)" />
              </li>
            </RecycleScroller>
          </ul>
        </div>
      </div>
      <el-empty style="margin-top: 50px" :description="getI18nPath('noData')" v-if="groupsMembers.length === 0" />
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { onMounted, ref, computed } from 'vue'
import { Search } from '@element-plus/icons-vue'
import CommonAvatarImage from "@/components/commonAvatarImage.vue"
import authBadge from "@/components/authBadge.vue"
import { useAsyncData } from "@/api";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { debounce } from "@/common/utils";
import { RecycleScroller } from "vue-virtual-scroller";
import { ElMessageBox } from "element-plus";
import { insertChatSync } from "@/common/utils/ipcRender/ipcRenderChat";
import { MESSAGE_TYPE } from "@/constants";
const { ipcRenderer } = window.electron;
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const searchText = ref('');
const props = defineProps({
  groupId: {
    type: String,
    required: true
  },
  isGroupMaster: {
    type: Boolean,
    default: false
  },
  isDeputyGroupMaster: {
    type: Boolean,
    default: false
  }
});

const masterMembers = ref({
  tag: 'master',
  name: getI18nPath('master'),
  list: []
});
const deputyMembers = ref({
  tag: 'deputyMaster',
  name: getI18nPath('deputyMaster'),
  list: []
});
const normalMembers = ref({
  tag: 'normal',
  name: getI18nPath('member'),
  list: []
});
const groupsMembers = ref([]);
const allMembers = ref([]);
const loading = ref(false);
const originMuteUserIds = ref([])
const originGroupUsers = ref([])
const getAllUserList = async () => {
  loading.value = true;
  groupsMembers.value = [];
  masterMembers.value.list = [];
  deputyMembers.value.list = [];
  normalMembers.value.list = [];
  const res = await ipcRenderer.invoke("getGroupAllUsersByGroupId", props.groupId);
  let muteUserIds = []
  res.forEach(item => {
    item.userWordsState = item.userWordsState || 0
    if (item.isGroupMaster) {
      masterMembers.value.list.push(item);
    } else if (item.isDeputyGroupMaster) {
      deputyMembers.value.list.push(item);
    } else {
      normalMembers.value.list.push(item);
    }
    if (item.userWordsState === 1) {
      muteUserIds.push(item.userId)
    }
  })
  if (props.isGroupMaster) {
    groupsMembers.value = [masterMembers.value, deputyMembers.value, normalMembers.value];
  } else {
    groupsMembers.value = [normalMembers.value];
  }
  loading.value = false;
  allMembers.value = JSON.parse(JSON.stringify(groupsMembers.value));
  originGroupUsers.value = res
  originMuteUserIds.value = muteUserIds
  filterNoData()
}
const hasMuteUser = (list) => {
  let isHasMuteUser = false;
  list.forEach(item => {
    if (item.userWordsState === 1) {
      isHasMuteUser = true;
    }
  })
  return isHasMuteUser;
}
const beforeChange = (newVal, oldVal) => {
  const isMute = newVal.userWordsState === 1;
  return ElMessageBox.confirm(isMute ? getI18nPath('isConfirmCancelMute') : getI18nPath('isConfirmMute'), {
    type: 'warning',
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(() => {
    return true;
  }).catch(() => {
    return false;
  });
}
const handleMuteChange = async (user) => {
  let userIdList = JSON.parse(JSON.stringify(originMuteUserIds.value));
  let isMute = user.userWordsState === 1;
  if (isMute) {
    userIdList.push(user.userId)
  } else {
    userIdList = userIdList.filter(item => item !== user.userId)
  }
  await useAsyncData('updateUserWordsState', {
    groupId: props.groupId,
    userIdList: userIdList?.length > 0 ? userIdList : ''
  })
  insertMsg(userIdList, isMute)
  refreshAllMembersData(user)
  await syncReplaceGroupUsers(props.groupId);
  originMuteUserIds.value = userIdList
}
const muteAllChange = async (item, isMute) => {
  const { list, tag } = item;
  const userIds = list.map(item => item.userId);
  let userIdList = []
  if (!isMute) {
    userIdList = [...new Set([...originMuteUserIds.value, ...userIds])];
  } else {
    userIdList = originMuteUserIds.value.filter(item => !userIds.includes(item));
  }
  ElMessageBox.confirm(isMute ? getI18nPath('isConfirmCancelMute') : getI18nPath('isConfirmMute'), {
    type: 'warning',
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
  }).then(async () => {
    await useAsyncData('updateUserWordsState', {
      groupId: props.groupId,
      userIdList: userIdList.length > 0 ? userIdList : ''
    })
    await syncReplaceGroupUsers(props.groupId);
    let groupsMembersUids = []
    groupsMembers.value.forEach(item => {
      if (item.tag === tag) {
        groupsMembersUids = item.list.map(item => item.userId)
        item.list.forEach(user => {
          user.userWordsState = isMute ? 0 : 1;
        })
      }
    })
    allMembers.value.forEach(item => {
      if (item.tag === tag) {
        item.list.forEach(user => {
          if (groupsMembersUids.includes(user.userId)) {
            user.userWordsState = isMute ? 0 : 1;
          }
        })
      }
    })
    await insertMsg(userIdList, !isMute)
    originMuteUserIds.value = userIdList
  })
}
const handleSearch = () => {
  if (searchText.value) {
    loading.value = true;
    const searchTextLower = searchText.value.toLowerCase();
    groupsMembers.value = allMembers.value.map(item => {
      return {
        ...item,
        list: item.list.filter(user => {
          const userMarkName = (user.userMarkName || '').toLowerCase();
          const userNick = (user.userNick || '').toLowerCase();
          const markName = (user.markName || '').toLowerCase();
          const userName = (user.userName || '').toLowerCase();
          return userMarkName.includes(searchTextLower) ||
            userNick.includes(searchTextLower) ||
            markName.includes(searchTextLower) ||
            userName.includes(searchTextLower);
        })
      }
    })
    filterNoData()
    loading.value = false;
  } else {
    getAllUserList();
  }
}
const debounceSearch = debounce(handleSearch, 100);

const filterNoData = () => {
  groupsMembers.value = groupsMembers.value.filter(item => item.list.length > 0);
}
const insertMsg = async (userIdList, isMute) => {
  const allOriginMuteUserIds = originMuteUserIds.value
  let status = 0
  let changeUsers = []

  if (isMute) {
    status = 1
    const addUsers = userIdList.filter(e => !allOriginMuteUserIds.includes(e))
    // console.log('originGroupUsers', originGroupUsers.value)
    changeUsers = originGroupUsers.value.filter(e => addUsers.includes(e.userId))
  } else {
    status = -1
    const removeUsers = allOriginMuteUserIds.filter(e => !userIdList.includes(e))
    changeUsers = originGroupUsers.value.filter(e => removeUsers.includes(e.userId))
  }
  // status = -1 取消禁言 1 禁言
  await insertChatSync({
    messageType: MESSAGE_TYPE.USERMUTE,
    sessionID: props.groupId,
    msgContent: JSON.stringify({
      status: status,
      changeUsers: changeUsers
    })
  })
}
const refreshAllMembersData = (data) => {
  if (!searchText.value) {
    allMembers.value = JSON.parse(JSON.stringify(groupsMembers.value));
  } else {
    allMembers.value.forEach(item => {
      item.list.forEach(user => {
        if (user.userId === data.userId) {
          user.userWordsState = data.userWordsState
        }
      })
    })
  }
}
onMounted(() => {
  getAllUserList();
})
</script>

<style scoped lang="less">
.mute-management {
  min-height: 400px;
  padding: 20px 5px;
  font-size: 14px;
  .search-input {
    margin-bottom: 20px;
    height: 50px;
    padding: 0 15px;
    :deep(.el-input__wrapper) {
      border-radius: 10px;
      .el-input__icon {
        font-size: 18px;
      }
    }
  }

  .user-container {
    height: calc(100vh - 180px);
    overflow-y: auto;
    padding: 0 15px;
    .user-item {
      .title-box {
        font-size: calc(var(--global-font-size) * 0.875);
        line-height: 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
      }

      .user-list {
        background: #F7F7F7;
        border-radius: 10px;
        border: 1px solid #C8C8C8;
        padding: 0 15px;
        .user-list-item {
          padding: 15px 0;
          border-bottom: 1px solid #e1e1e1;
          display: flex;
          align-items: center;

          .user-avatar {
            width: 40px;
            height: 40px;
            border-radius: 10px;
          }

          .user-name {
            line-height: 20px;
            margin-left: 10px;
            word-break: break-word;
            
            // authBadge 组件样式
            :deep(.auth-container) {
              display: inline-flex !important;
              width: auto !important;
              margin-left: 0 !important;
              max-width: calc(100% - 120px);
              
              .nickname {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
              }
            }
          }

          .spacer {
            flex: 1;
          }
        }

        .user-list-item:last-child {
          border-bottom: none;
        }
      }
    }
  }

  .scroller {
    height: 100%;

    // 优化虚拟滚动的性能
    :deep(.vue-recycle-scroller__item-wrapper) {
      overflow: visible;
    }

    :deep(.vue-recycle-scroller__item-view) {
      overflow: visible;
    }
  }
}
</style>