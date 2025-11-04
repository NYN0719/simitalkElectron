<template>
  <el-dialog
    v-model="visible"
    width="800px"
    :show-header="false"
    :show-close="false"
    :before-close="handleClose"
    class="friend-select-dialog"
  >
    <div class="dialog-content friend-select-dialog-content">
      

      <!-- 左右两列布局 -->
      <div class="two-column-layout">
        
        <!-- 左侧：所有好友列表 -->
        <div class="left-column">
            <!-- 搜索框 -->
      <div class="search-section">
        <el-input
          v-model="searchKeyword"
          :placeholder="getI18nPath('searchUserIdPlaceholder')"
          clearable
          class="search-input"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
          <!-- <div class="column-header">
            <span class="column-title">{{ getI18nPath('allContacts') }}</span>
            <span class="friend-count">({{ filteredAvailableFriends.length }})</span>
          </div> -->
          <div class="friends-list">
            <div class="list-container">
              <!-- 联系人分组显示 -->
              <div v-for="group in filteredGroupedFriends" :key="group.friendNickLetter" class="friend-group">
                <!-- <div class="group-header">{{ group.friendNickLetter }}</div> -->
                <div class="group-content">
                  <div
                    v-for="friend in group.data"
                    :key="friend.userId"
                    class="friend-item"
                    :class="{ selected: isSelected(friend.userId) }"
                    @click="addFriend(friend)"
                  >
                    <div class="check-icon">
                      <el-checkbox class="checkbox" :model-value="isSelected(friend.userId)" />
                    </div>
                    <div class="friend-avatar">
                      <CommonAvatarImage
                        class="header"
                        style="border-radius: 12px; width: 36px; height: 36px"
                        fit="cover"
                        :url="friend.userHeadUrl"
                        :name="`user-${friend.userId}`"
                      />
                    </div>
                    <div class="friend-info">
                      <authBadge 
                        :nickname="friend.userNick"
                        :user-id="friend.userId"
                        type="user"
                        :border-radius="20"
                        custom-padding="4px 8px"
                        :search-keyword="searchKeyword"
                        :icon-size="16"
                      />
                    </div>
                    <!-- <div class="friend-action">
                      <el-button 
                        v-if="!isSelected(friend.userId)"
                        type="primary" 
                        size="small" 
                        plain
                        @click.stop="addFriend(friend)"
                      >
                        {{ getI18nPath('add') }}
                      </el-button>
                      <span v-else class="added-text">{{ getI18nPath('added') }}</span>
                    </div> -->
                  </div>
                </div>
              </div>

              <!-- 无搜索结果 -->
              <div v-if="filteredGroupedFriends.length === 0" class="no-results">
                <div class="no-results-text">{{ getI18nPath('noMatchingContacts') }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：已选择好友列表 -->
        <div class="right-column">
          <div class="column-header">
            <span class="column-title">{{ getI18nPath('selectedContacts') }}</span>
            <span class="friend-count">({{ selectedFriends.length }})</span>
            <el-button 
              v-if="selectedFriends.length > 0"
              type="text" 
              size="small"
              @click="clearSelection"
              class="clear-btn"
            >
              {{ getI18nPath('clearAll') }}
            </el-button>
          </div>
          <div class="selected-friends-list">
            <div class="selected-list-container">
              <div v-if="selectedFriends.length === 0" class="empty-selected">
                <div class="empty-text">{{ getI18nPath('noSelectedContacts') }}</div>
              </div>
              <div
                v-for="friend in selectedFriends"
                :key="friend.id"
                class="selected-friend-item"
              >
                <div class="friend-avatar">
                  <CommonAvatarImage
                    class="header"
                    style="border-radius: 12px; width: 36px; height: 36px"
                    fit="cover"
                    :url="friend.userHeadUrl"
                    :name="`user-${friend.userId}`"
                  />
                </div>
                <div class="friend-info">
                  <authBadge 
                    :nickname="friend.userNick"
                    :user-id="friend.userId"
                    type="user"
                    :border-radius="20"
                    custom-padding="4px 8px"
                    :search-keyword="searchKeyword"
                    :icon-size="16"
                  />
                </div>
                <div class="friend-action">
                  <el-icon @click="removeFriend(friend)"><CircleClose /></el-icon>
                  <!-- <el-button 
                    type="danger" 
                    size="small" 
                    plain
                    @click="removeFriend(friend)"
                  >
                    {{ getI18nPath('remove') }}
                  </el-button> -->
                </div>
              </div>
            </div>
          </div>

          <div class="dialog-footer">
            <el-button @click="handleClose">{{ getI18nPath('cancel') }}</el-button>
            <el-button 
              type="primary" 
              @click="handleConfirm"
              :disabled="selectedFriends.length === 0"
            >
              {{ getI18nPath('complete') }}({{ selectedFriends.length }})
            </el-button>
          </div>
        </div>
      </div>
    </div>

  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import CommonAvatarImage from './commonAvatarImage.vue'
import { Search } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import authBadge from './authBadge.vue';

const { getI18nPath } = useI18nPath(__I18N_PATH__)

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  friends: {
    type: Array,
    default: () => []
  },
  excludeIds: {
    type: Array,
    default: () => []
  },
  onlyActivedFriend: {
    type: Boolean,
    default: false
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm'])

// 响应式数据
const visible = ref(true)
const searchKeyword = ref('')
const selectedFriends = ref([])
const groupedFriends = ref([]);

onMounted(() => {
  getAllFriendList();
})

// 监听modelValue变化
watch(() => props.modelValue, (newVal) => {
  visible.value = newVal
  if (newVal) {
    // 弹窗打开时重置状态
    searchKeyword.value = ''
    selectedFriends.value = []
  }
})

const getAllFriendList = async () => {
  const userInfo = await getUserInfo();
  const data = await useAsyncData("userFiendList", {
    userId: userInfo.id
  });
  
  if(props.onlyActivedFriend){
    groupedFriends.value = data?.content?.data.map(group=>{
      group.data = group.data.filter(friend=> !!!friend.notActive)
      return group;
    })
  }else{
    groupedFriends.value = data?.content?.data || [];
  }
}

// 过滤可选择的好友（排除已在标签中的好友）
const availableFriends = computed(() => {
  return groupedFriends.value.reduce((acc, group) => {
    return acc.concat(group.data)
  }, [])
})

// 根据搜索关键词过滤好友列表
const filteredGroupedFriends = computed(() => {
  if (!searchKeyword.value.trim()) {
    return groupedFriends.value.filter(group => group.data.length > 0)
  }
  
  const keyword = searchKeyword.value.toLowerCase().trim()
  
  return groupedFriends.value.map(group => {
    const filteredData = group.data.filter(friend => {
      const markName = (friend.markName || '').toLowerCase()
      const userNick = (friend.userNick || '').toLowerCase()
      const userName = (friend.userName || '').toLowerCase()
      
      return markName.includes(keyword) || 
             userNick.includes(keyword) || 
             userName.includes(keyword)
    })
    
    return {
      ...group,
      data: filteredData
    }
  }).filter(group => group.data.length > 0)
})

// 过滤后的可用好友列表
const filteredAvailableFriends = computed(() => {
  return filteredGroupedFriends.value.reduce((acc, group) => {
    return acc.concat(group.data)
  }, [])
})


// 检查好友是否被选中
const isSelected = (friendId) => {
  return selectedFriends.value.some(friend => friend.userId === friendId)
}

// 添加好友到选择列表
const addFriend = (friend) => {
  if (!isSelected(friend.userId)) {
    selectedFriends.value.push(friend)
  }
}

// 从选择列表中移除好友
const removeFriend = (friend) => {
  const index = selectedFriends.value.findIndex(f => f.userId === friend.userId)
  if (index > -1) {
    selectedFriends.value.splice(index, 1)
  }
}

// 切换好友选择状态（保留兼容性）
const toggleFriend = (friend) => {
  const index = selectedFriends.value.findIndex(f => f.userId === friend.userId)
  if (index > -1) {
    selectedFriends.value.splice(index, 1)
  } else {
    selectedFriends.value.push(friend)
  }
}

// 清空选择
const clearSelection = () => {
  selectedFriends.value = []
}

// 关闭弹窗
const handleClose = () => {
  visible.value = false
  emit('cancel', false)
}

// 确认选择
const handleConfirm = () => {
  emit('confirm', selectedFriends.value)
  visible.value = false
}
</script>

<style lang="less">
.friend-select-dialog{
  padding: 0;

  .el-dialog__header{
    display: none;
  }

  .el-input__wrapper{
    background: #eaeaea!important;
  }

}
</style>

<style scoped lang="less">
.friend-select-dialog {
  
  :deep(.el-dialog) {
    border-radius: 8px;
    padding: 0;
  }
  
  :deep(.el-dialog__header) {
    padding: 20px 20px 0;
    border-bottom: 1px solid #f0f0f0;
    display: none;
    
    .el-dialog__title {
      font-size: 16px;
      font-weight: 600;
      color: #333;
    }
  }
  
  :deep(.el-dialog__body) {
    padding: 0;
    max-height: 80vh;
    overflow: hidden;
  }
  
  :deep(.el-dialog__footer) {
    padding: 15px 20px 20px;
    border-top: 1px solid #f0f0f0;
  }
}

.checkbox {
  :deep(.el-checkbox__inner) {
    width: 20px;
    height: 20px;
    border-radius: 20px !important;
    // 取消原本动画
    transition: all 0s !important;
    border: 1px solid #b0b0b0;
    &::after {
      // 取消原本动画
      transition: all 0s !important;
    }
  }
  :deep(.el-checkbox__input.is-indeterminate .el-checkbox__inner:before) {
    top: 8px !important;
  }
}

.dialog-content {
  display: flex;
  flex-direction: column;
  height: 400px;
  border-radius: 12px;
  overflow: hidden;
}

.search-section {
  padding: 15px 20px;
  
  .search-input {
    width: 100%;
    background: #eaeaea;
  }
}

// 左右两列布局
.two-column-layout {
  display: flex;
  flex: 1;
  height: calc(100% - 70px); // 减去搜索框高度
  overflow: hidden;
}

.left-column,
.right-column {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.left-column {
  flex: 1;
  border-right: 1px solid #f0f0f0;
  background: #f7f7f7;
}

.right-column {
    flex: 1;
  background-color: #fafafa;
}

.column-header {
  padding: 15px 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: #fff;
  
  .column-title {
    font-size: 14px;
    font-weight: 600;
    color: #333;
  }
  
  .friend-count {
    font-size: 12px;
    color: #666;
  }
  
  .clear-btn {
    margin-left: auto;
    font-size: 12px;
    color: #409eff;
    padding-right: 0;
    
    &:hover {
      color: #66b1ff;
    }
  }
}

.friends-list {
  flex: 1;
  overflow: hidden;
  padding-bottom: 20px;
  
  .list-container {
    height: 100%;
    overflow-y: auto;
    padding: 0 20px;
  }
  
}

.selected-friends-list {
  flex: 1;
  overflow: hidden;
  background: #fff;
  
  .selected-list-container {
    height: 100%;
    overflow-y: auto;
    padding: 0 10px;
  }
  :deep{
    .el-icon{cursor: pointer;}
  }
}

.friend-group {
  margin-bottom: 0px;
  
  .group-header {
    padding: 10px 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: #666;
  }
}

.friend-item {
  display: flex;
  align-items: center;
  padding: 10px;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  
  // &:hover {
  //   background-color: #f2f2f2;
  // }
  
  &.selected {
    background-color: transparent!important;
  }
  
  .friend-avatar {
    margin-right: 12px;
    flex-shrink: 0;
  }

  .check-icon {
    margin-right: 12px;
    flex-shrink: 0;
  }
  
  .friend-info {
    flex: 1;
    min-width: 0;
    
    .friend-name {
      font-size: 14px;
      color: #333;
      font-weight: 500;
      margin-bottom: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .friend-id {
      font-size: 12px;
      color: #999;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  
  .friend-action {
    margin-left: 12px;
    flex-shrink: 0;
    
    .added-text {
      font-size: 12px;
      color: #67c23a;
      font-weight: 500;
    }
  }
}

.selected-friend-item {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 6px;
  transition: all 0.2s;
  
  &:hover {
    background-color: #f0f0f0;
  }
  
  .friend-avatar {
    margin-right: 12px;
    flex-shrink: 0;
  }
  
  .friend-info {
    flex: 1;
    min-width: 0;
    
    .friend-name {
      font-size: 14px;
      color: #333;
      font-weight: 500;
      margin-bottom: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .friend-id {
      font-size: 12px;
      color: #999;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  
  .friend-action {
    margin-left: 12px;
    flex-shrink: 0;
  }
}

.empty-selected {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  
  .empty-text {
    color: #999;
    font-size: 14px;
  }
}

.no-results {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  
  .no-results-text {
    color: #999;
    font-size: 14px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 20px 20px 0;
  background: #FFF;
  
  .el-button {
    min-width: 80px;
  }
}

// 滚动条样式
.list-container::-webkit-scrollbar,
.selected-list-container::-webkit-scrollbar {
  width: 6px;
}

.list-container::-webkit-scrollbar-track,
.selected-list-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.list-container::-webkit-scrollbar-thumb,
.selected-list-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
  
  &:hover {
    background: #a8a8a8;
  }
}
</style>
