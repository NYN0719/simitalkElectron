<template>
  <el-dialog
    v-model="visible"
    :title="getI18nPath('authorizeTitle')"
    width="640px"
    class="authorize-dialog"
    @close="handleClose"
  >
    <div class="authorize-content">
      <!-- 文件信息 -->
      <div class="file-info">
        <img :src="fileIcon" alt="folder" class="file-icon">
        <span class="file-name">{{ fileItem?.name }}</span>
      </div>

      <!-- 有效期选择 -->
      <div class="valid-period">
        <span class="period-label">{{ getI18nPath('validPeriod') }}</span>
        <el-radio-group v-model="validPeriod" class="period-options">
          <el-radio label="3">{{ getI18nPath('days3') }}</el-radio>
          <el-radio label="5">{{ getI18nPath('days5') }}</el-radio>
          <el-radio label="permanent">{{ getI18nPath('permanent') }}</el-radio>
        </el-radio-group>
      </div>

      <!-- 联系人选择区域 -->
      <div class="contact-section">
        <!-- 左侧：联系人列表 -->
        <div class="contact-list-wrapper">
          <!-- 标签切换 -->
          <el-tabs v-model="activeTab" class="contact-tabs">
            <el-tab-pane :label="getI18nPath('privateChat')" name="private">
              <!-- 搜索框 -->
              <div class="search-box">
                <el-input
                  v-model="searchKeyword"
                  :placeholder="getI18nPath('searchContact')"
                  prefix-icon="Search"
                  clearable
                />
              </div>
              
              <!-- 联系人列表 -->
              <div class="contact-list" v-loading="loading">
                <div
                  v-for="contact in filteredPrivateContacts"
                  :key="contact.id"
                  class="contact-item"
                  @click="toggleContact(contact)"
                >
                  <el-checkbox :model-value="selectedIds.has(contact.id)" />
                  <CommonAvatarImage
                    class="contact-avatar"
                    :url="contact.avatar"
                    :name="`user-${contact.id}`"
                  />
                  <span class="contact-name">{{ contact.name }}</span>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane :label="getI18nPath('groupChat')" name="group">
              <!-- 搜索框 -->
              <div class="search-box">
                <el-input
                  v-model="searchKeyword"
                  :placeholder="getI18nPath('searchContact')"
                  prefix-icon="Search"
                  clearable
                />
              </div>
              
              <!-- 群组列表 -->
              <div class="contact-list" v-loading="loading">
                <div
                  v-for="group in filteredGroups"
                  :key="group.id"
                  class="contact-item"
                  @click="toggleContact(group)"
                >
                  <el-checkbox :model-value="selectedIds.has(group.id)" />
                  <CommonAvatarImage
                    class="contact-avatar"
                    :url="group.avatar"
                    :name="`group-${group.id}`"
                  />
                  <span class="contact-name">{{ group.name }}</span>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 右侧：已选择列表 -->
        <div class="selected-list-wrapper">
          <div class="selected-header">
            {{ getI18nPath('selected') }}({{ selectedContacts.length }})
          </div>
          <div class="selected-list">
            <div
              v-for="contact in selectedContacts"
              :key="contact.id"
              class="selected-item"
            >
              <CommonAvatarImage
                class="selected-avatar"
                :url="contact.avatar"
                :name="contact.type === 'private' ? `user-${contact.id}` : `group-${contact.id}`"
              />
              <span class="selected-name">{{ contact.name }}</span>
              <el-icon class="remove-icon" @click="removeContact(contact.id)">
                <CircleClose />
              </el-icon>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="handleClose">{{ getI18nPath('cancel') }}</el-button>
      <el-button type="primary" @click="handleConfirm">{{ getI18nPath('confirm') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { CircleClose } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import folderIcon from '@/assets/images/cloudStorage/folder.png'
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import { getFileTypeImagesByUrl } from '@/common/utils/file'
import { createMessage } from '@/common/plugins/globalMessage'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  fileItem: {
    type: Object,
    default: null
  }
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm'])

// 响应式数据
const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const validPeriod = ref('3')
const activeTab = ref('private')
const searchKeyword = ref('')
const selectedIds = ref(new Set())
const loading = ref(false)

// 动态文件图标
const fileIcon = computed(() => {
  // nodeType === 1 表示文件，否则是文件夹
  if (props.fileItem?.nodeType === 1) {
    // 文件：根据文件 URL 或名称获取对应的文件类型图标
    return getFileTypeImagesByUrl(props.fileItem.fileUrl || props.fileItem.name)
  } else {
    // 文件夹：统一返回 folder 图标
    return folderIcon
  }
})

// 好友和群组列表
const friendList = ref([])
const groupList = ref([])

// 获取好友和群组列表
const initContactList = async () => {
  try {
    loading.value = true
    const friendListObj = await window.api.getFriendListOriginal() || []
    const groupListObj = await window.api.getGroupListOriginal() || []
    
    // 处理好友数据
    friendList.value = friendListObj.reduce((acc, item) => {
      if (item.data && Array.isArray(item.data)) {
        const friends = item.data.map(friend => ({
          id: friend.userId,
          name: friend.markName || friend.userNick,
          avatar: friend.userHeadUrl,
          type: 'private'
        }))
        return [...acc, ...friends]
      }
      return acc
    }, [])
    
    // 处理群组数据，过滤被禁言的群
    groupList.value = groupListObj.reduce((acc, item) => {
      if (item.data && Array.isArray(item.data)) {
        const groups = item.data
          .filter(group => group.userWordsState !== 1)
          .map(group => ({
            id: group.id,
            name: group.groupName,
            avatar: group.groupHeadUrl,
            type: 'group'
          }))
        return [...acc, ...groups]
      }
      return acc
    }, [])
  } catch (error) {
    console.error('获取联系人列表失败:', error)
    createMessage('获取联系人列表失败')
  } finally {
    loading.value = false
  }
}

// 计算属性：过滤后的私聊联系人
const filteredPrivateContacts = computed(() => {
  if (!searchKeyword.value) return friendList.value
  const keyword = searchKeyword.value.toLowerCase()
  return friendList.value.filter(c => c.name.toLowerCase().includes(keyword))
})

// 计算属性：过滤后的群组
const filteredGroups = computed(() => {
  if (!searchKeyword.value) return groupList.value
  const keyword = searchKeyword.value.toLowerCase()
  return groupList.value.filter(g => g.name.toLowerCase().includes(keyword))
})

// 计算属性：已选择的联系人
const selectedContacts = computed(() => {
  const allContacts = [...friendList.value, ...groupList.value]
  return allContacts.filter(c => selectedIds.value.has(c.id))
})

// 切换联系人选中状态
const toggleContact = (contact) => {
  if (selectedIds.value.has(contact.id)) {
    selectedIds.value.delete(contact.id)
  } else {
    selectedIds.value.add(contact.id)
  }
  // 触发响应式更新
  selectedIds.value = new Set(selectedIds.value)
}

// 移除联系人
const removeContact = (id) => {
  selectedIds.value.delete(id)
  selectedIds.value = new Set(selectedIds.value)
}

// 关闭对话框
const handleClose = () => {
  visible.value = false
  // 重置数据
  validPeriod.value = '3'
  activeTab.value = 'private'
  searchKeyword.value = ''
  selectedIds.value = new Set()
}

// 确认授权
const handleConfirm = async () => {
  if (selectedContacts.value.length === 0) {
    createMessage(getI18nPath('pleaseSelectContact'))
    return
  }

  try {
    loading.value = true
    
    // 分离用户和群组
    const userIdList = selectedContacts.value
      .filter(c => c.type === 'private')
      .map(c => c.id)
    const groupIdList = selectedContacts.value
      .filter(c => c.type === 'group')
      .map(c => c.id)
    
    // 转换有效期为小时数
    let authTimeHour = null
    if (validPeriod.value === '3') {
      authTimeHour = 72 // 3天
    } else if (validPeriod.value === '5') {
      authTimeHour = 120 // 5天
    } else if (validPeriod.value === 'permanent') {
      authTimeHour = null // 永久
    }
    
    const params = {
      id: props.fileItem?.id
    }
    
    // 只添加非空数组
    if (userIdList.length > 0) {
      params.userIdList = userIdList
    }
    if (groupIdList.length > 0) {
      params.groupIdList = groupIdList
    }
    if (authTimeHour !== null) {
      params.authTimeHour = authTimeHour
    }
    
    const { useAsyncData } = await import('@/api')
    const result = await useAsyncData('shareFile', params)
    
    if (result && result.resultCode === '200') {
      createMessage(getI18nPath('authorizeSuccess'))
      emit('confirm', {
        fileId: props.fileItem?.id,
        fileName: props.fileItem?.name,
        validPeriod: validPeriod.value,
        contacts: selectedContacts.value
      })
      handleClose()
    } else {
      createMessage(result?.resultDesc || getI18nPath('authorizeFailed'))
    }
  } catch (error) {
    console.error('授权失败:', error)
    createMessage(getI18nPath('authorizeFailed'))
  } finally {
    loading.value = false
  }
}

// 监听对话框打开，初始化数据
watch(() => props.modelValue, (val) => {
  if (val && friendList.value.length === 0) {
    initContactList()
  }
})

// 组件挂载时初始化
onMounted(() => {
  if (props.modelValue) {
    initContactList()
  }
})
</script>

<style lang="less" scoped>
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.authorize-dialog {
  :deep(.el-dialog__body) {
    padding: 20px 30px;
  }
}

.authorize-content {
  display: flex;
  flex-direction: column;
  gap: 20px;

  .file-info {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 0;

    .file-icon {
      width: 48px;
      height: 48px;
      object-fit: contain;
    }

    .file-name {
      font-size: 18px;
      font-weight: 600;
      color: #333;
      max-width: 80%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .valid-period {
    display: flex;
    align-items: center;
    gap: 20px;

    .period-label {
      font-size: 14px;
      color: #333;
      flex-shrink: 0;
    }

    .period-options {
      display: flex;
      gap: 20px;
    }
  }

  .contact-section {
    display: flex;
    gap: 16px;
    height: 320px;
    max-height: 320px;

    .contact-list-wrapper {
      flex: 1;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;

      .contact-tabs {
        height: 100%;

        :deep(.el-tabs__header) {
          margin: 0;
          padding: 0 16px;
          background-color: #f5f5f5;
        }

        :deep(.el-tabs__content) {
          padding: 0;
          height: calc(100% - 40px);
        }

        :deep(.el-tab-pane) {
          height: 100%;
          display: flex;
          flex-direction: column;
        }
      }

      .search-box {
        padding: 12px 16px;
        border-bottom: 1px solid #e0e0e0;
      }

      .contact-list {
        flex: 1;
        overflow-y: auto;
        padding: 8px;

        .contact-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;

          &:hover {
            background-color: #f5f5f5;
          }

          // 圆形复选框样式
         :deep(.el-checkbox__inner) {
            width: 18px !important;
            height: 18px !important;
            border-radius: 50% !important; /* 设置为圆形 */
            border: 1px solid #b0b0b0;
            }
         

          .contact-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
            
            :deep(img) {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
          }

          .contact-name {
            font-size: 14px;
            color: #333;
          }
        }
      }
    }

    .selected-list-wrapper {
      width: 240px;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      flex-direction: column;

      .selected-header {
        padding: 12px 16px;
        background-color: #f5f5f5;
        font-size: 14px;
        color: #333;
        font-weight: 500;
        border-bottom: 1px solid #e0e0e0;
      }

      .selected-list {
        flex: 1;
        overflow-y: auto;
        padding: 8px;

        .selected-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px;
          border-radius: 6px;
          margin-bottom: 4px;
          background-color: #f5f5f5;

          .selected-avatar {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
            
            :deep(img) {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
          }

          .selected-name {
            flex: 1;
            font-size: 13px;
            color: #333;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .remove-icon {
            font-size: 18px;
            color: #999;
            cursor: pointer;
            flex-shrink: 0;

            &:hover {
              color: #ff4d4f;
            }
          }
        }
      }
    }
  }
}

</style>
