<script setup>
import { computed, ref } from 'vue'
import { Search, ArrowDown } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({
  members: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['search', 'filter', 'action'])

const searchKeyword = ref('')
const selectedFilter = ref('all')

const filterOptions = [
  { label: '全部成员', value: 'all' },
  { label: '拉黑', value: 'blacklist' },
  { label: '大V', value: 'vip' },
  { label: '管理员', value: 'admin' }
]

const actionOptions = [
  { label: '拉黑', value: 'blacklist' },
  { label: '删除', value: 'delete' },
  { label: '设置大V', value: 'setVip' },
  { label: '升级为管理员', value: 'upgradeAdmin' }
]

const currentFilterLabel = computed(() => {
  const option = filterOptions.find(opt => opt.value === selectedFilter.value)
  return option ? option.label : '全部成员'
})

const handleSearch = () => {
  emit('search', searchKeyword.value)
}

const handleFilterChange = (value) => {
  selectedFilter.value = value
  emit('filter', value)
}

const handleAction = (action, member) => {
  emit('action', { action, member })
  
  switch (action) {
    case 'blacklist':
      ElMessageBox.confirm('确定要将该成员拉黑吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        ElMessage.success('已拉黑')
      }).catch(() => {})
      break
    case 'delete':
      ElMessageBox.confirm('确定要删除该成员吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        ElMessage.success('已删除')
      }).catch(() => {})
      break
    case 'setVip':
      ElMessage.success('已设置为大V')
      break
    case 'upgradeAdmin':
      ElMessage.success('已升级为管理员')
      break
  }
}

const getRoleLabel = (role) => {
  const roleMap = {
    admin: '管理员',
    vip: '大V',
    member: '成员',
    blacklist: '拉黑'
  }
  return roleMap[role] || '成员'
}
</script>

<template>
  <div class="member-list">
    <div class="member-list__header">
      <h2 class="member-list__title">全部成员</h2>
    </div>
    
    <div class="member-list__toolbar">
      <div class="toolbar__left">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索名称、ID"
          clearable
          class="search-input"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
      
      <div class="toolbar__right">
        <el-dropdown @command="handleFilterChange">
          <span class="filter-dropdown">
            {{ currentFilterLabel }}
            <el-icon class="filter-icon"><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="option in filterOptions"
                :key="option.value"
                :command="option.value"
                :class="{ 'is-active': selectedFilter === option.value }"
              >
                {{ option.label }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div class="member-list__table">
      <el-table :data="members" style="width: 100%">
        <el-table-column label="头像" width="80" align="center">
          <template #default="{ row }">
            <div class="avatar-cell">
              <el-avatar
                v-if="row.avatar"
                :src="row.avatar"
                :size="40"
              />
              <el-avatar v-else :size="40" :style="{ backgroundColor: '#f0f2f7' }">
                <span class="avatar-placeholder">{{ row.name?.charAt(0) || 'U' }}</span>
              </el-avatar>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="昵称" prop="name" min-width="120" />
        
        <el-table-column label="ID" prop="id" min-width="150">
          <template #default="{ row }">
            <span class="member-id">{{ row.id }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="角色" width="100" align="center">
          <template #default="{ row }">
            <span class="role-badge" :class="`role-badge--${row.role}`">
              {{ getRoleLabel(row.role) }}
            </span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-dropdown @command="(cmd) => handleAction(cmd, row)">
              <span class="action-dropdown">
                管理
                <el-icon class="action-icon"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="action in actionOptions"
                    :key="action.value"
                    :command="action.value"
                  >
                    {{ action.label }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.member-list {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.member-list__header {
  margin-bottom: 24px;
}

.member-list__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.member-list__toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.toolbar__left {
  flex: 1;
  min-width: 200px;
}

.search-input {
  max-width: 400px;
}

.toolbar__right {
  flex-shrink: 0;
}

.filter-dropdown {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  border: 1px solid #e1e4ef;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  font-size: 14px;
  color: #1b1d29;
  transition: all 0.2s;
}

.filter-dropdown:hover {
  border-color: #409eff;
  color: #409eff;
}

.filter-icon {
  font-size: 12px;
  transition: transform 0.2s;
}

.member-list__table {
  margin-top: 16px;
}

.avatar-cell {
  display: flex;
  justify-content: center;
  align-items: center;
}

.avatar-placeholder {
  font-size: 14px;
  color: #8a8fa3;
  font-weight: 500;
}

.member-id {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  color: #5a5e7a;
}

.role-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.role-badge--admin {
  background: #e7f5e7;
  color: #52c41a;
}

.role-badge--vip {
  background: #fff7e6;
  color: #faad14;
}

.role-badge--member {
  background: #f0f2f7;
  color: #8a8fa3;
}

.role-badge--blacklist {
  background: #fff1f0;
  color: #ff4d4f;
}

.action-dropdown {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 14px;
  color: #409eff;
  transition: color 0.2s;
}

.action-dropdown:hover {
  color: #66b1ff;
}

.action-icon {
  font-size: 12px;
}

:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.el-table th) {
  background: #f7f8fa;
  color: #1b1d29;
  font-weight: 500;
  border-bottom: 1px solid #e1e4ef;
}

:deep(.el-table td) {
  border-bottom: 1px solid #f0f2f7;
}

:deep(.el-table tr:hover > td) {
  background: #f7f8fa;
}

:deep(.el-dropdown-menu__item.is-active) {
  background: #ecf5ff;
  color: #409eff;
}
</style>

