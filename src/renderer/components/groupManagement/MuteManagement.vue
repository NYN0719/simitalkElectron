<template>
  <div class="mute-management">
    <el-input class="search-input" 
      clearable
      v-model="searchText" @input="debounceSearch" :placeholder="getI18nPath('search')"
      :prefix-icon="Search" />
    <div class="user-container" v-loading="loading"
     element-loading-background="rgba(255, 255, 255, 0.3)"
    >
      <div v-for="item in groupsMembers" :key="item.name" class="user-item">
        <div class="title-box">
          {{ item.name }}
          <el-link underline="never" @click="muteAllChange(item, hasMuteUser(item.list))" v-if="item.tag !== 'master'">
            {{ hasMuteUser(item.list) ? getI18nPath('cancelMuteAll') : getI18nPath('muteAll') }}
          </el-link>
        </div>
        <ul class="user-list" :style="{ height: item.list.length * 70 + 'px', maxHeight: '350px' }">
          <RecycleScroller class="scroller" :items="item.list" :item-size="70" key-field="userId" :buffer="200"
            :prerender="10" v-slot="{ item: user }">
            <li :key="user.userId" class="user-list-item">
              <CommonAvatarImage class="user-avatar" :url="user.userHeadUrl" :name="`user-${user.userId}`" />
              <span class="user-name">{{ user.markName || user.userMarkName || user.userNick }}</span>
              <el-switch v-if="item.tag !== 'master'" v-model="user.userWordsState" :active-value="1"
                :inactive-value="0" @change="handleMuteChange(user)" />
            </li>
          </RecycleScroller>
        </ul>
      </div>
      <el-empty
        style="margin-top: 50px"
        :description="getI18nPath('noData')"
        v-if="groupsMembers.length === 0"
      />
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { onMounted, ref, computed } from 'vue'
import { Search } from '@element-plus/icons-vue'
import CommonAvatarImage from "@/components/commonAvatarImage.vue"
import { useAsyncData } from "@/api";
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { debounce } from "@/common/utils";
import { RecycleScroller } from "vue-virtual-scroller";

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
const allMuteUserIds = computed(() => {
  return groupsMembers.value.flatMap(item => item.list.filter(user => user.userWordsState === 1).map(user => user.userId));
})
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
const AllMembers = ref([]);
const loading = ref(false);
const getAllUserList = async () => {
  loading.value = true;
  groupsMembers.value = [];
  masterMembers.value.list = [];
  deputyMembers.value.list = [];
  normalMembers.value.list = [];
  const res = await ipcRenderer.invoke("getGroupAllUsersByGroupId", props.groupId);
  res.forEach(item => {
    item.userWordsState = item.userWordsState || 0
    if (item.isGroupMaster) {
      masterMembers.value.list.push(item);
    } else if (item.isDeputyGroupMaster) {
      deputyMembers.value.list.push(item);
    } else {
      normalMembers.value.list.push(item);
    }
  })
  if (props.isGroupMaster) {
    groupsMembers.value = [masterMembers.value, deputyMembers.value, normalMembers.value];
  } else {
    groupsMembers.value = [normalMembers.value];
  }
  loading.value = false;
  AllMembers.value = JSON.parse(JSON.stringify(groupsMembers.value));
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
const handleMuteChange = async () => {
  const userIdList = allMuteUserIds.value;
  await useAsyncData('updateUserWordsState', {
    groupId: props.groupId,
    userIdList: userIdList?.length > 0 ? userIdList : ''
  })
  await syncReplaceGroupUsers(props.groupId);
}
const muteAllChange = async (item, isMute) => {
  const { list, tag } = item;
  const userIds= list.map(item => item.userId);
  console.log('isMute', isMute)
  let userIdList = []
  if(!isMute) {
    userIdList = [...new Set([...allMuteUserIds.value, ...userIds])];
  } else {
    userIdList = allMuteUserIds.value.filter(item => !userIds.includes(item));
  }
  console.log('userIdList', userIdList)
  await useAsyncData('updateUserWordsState', {
    groupId: props.groupId,
    userIdList: userIdList.length > 0 ? userIdList : ''
  })
  await syncReplaceGroupUsers(props.groupId);
  groupsMembers.value.forEach(item => {
    if (item.tag === tag) {
      item.list.forEach(user => {
        user.userWordsState = isMute ? 0 : 1;
      })
    }
  })
}
const handleSearch = () => {
  if (searchText.value) {
    loading.value = true;
    const searchTextLower = searchText.value.toLowerCase();
    groupsMembers.value = AllMembers.value.map(item => {
      return {
        ...item,
        list: item.list.filter(user => {
          const userName = (user.userName || '').toLowerCase();
          const userMarkName = (user.userMarkName || '').toLowerCase();
          const userNick = (user.userNick || '').toLowerCase();
          return userName.includes(searchTextLower) || 
          userMarkName.includes(searchTextLower) ||
           userNick.includes(searchTextLower);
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
onMounted(() => {
  getAllUserList();
})
</script>

<style scoped lang="less">
.mute-management {
  min-height: 400px;
  padding: 20px;

  .search-input {
    margin-bottom: 20px;
    height: 50px;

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

    .user-item {
      .title-box {
        font-size: calc(var(--global-font-size));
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
            font-size: 16px;
            line-height: 20px;
            margin-left: 10px;
            flex: 1;
            word-break: break-word;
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