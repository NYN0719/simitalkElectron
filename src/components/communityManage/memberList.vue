<script setup>
import { computed, onMounted, ref, watch, onUnmounted } from 'vue'
import { Search, ArrowDown } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAsyncData } from '@/api'
const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})

const searchKeyword = ref('')
const selectedFilter = ref('all')

const allMembers = ref([])
const currentPage = ref(1)
const pageSize = ref(10)

const pageSizeOptions = [10, 20, 30, 50]

const filterOptions = [
  { label: '全部成员/拉黑/大V/管理员', value: 'all' },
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

const filteredMembers = computed(() => {
  let result = allMembers.value

  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(
      (member) =>
        member.name.toLowerCase().includes(keyword) ||
        member.id.toLowerCase().includes(keyword)
    )
  }

  if (selectedFilter.value !== 'all') {
    result = result.filter((member) => member.role === selectedFilter.value)
  }

  return result
})

const paginatedMembers = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredMembers.value.slice(start, start + pageSize.value)
})

const handleFilterChange = (value) => {
  selectedFilter.value = value
}

const handleAction = (action, member) => {
  switch (action) {
    case 'blacklist':
      ElMessageBox.confirm('确定要将该成员拉黑吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          ElMessage.success('已拉黑')
        })
        .catch(() => {})
      break
    case 'delete':
      ElMessageBox.confirm('确定要删除该成员吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          ElMessage.success('已删除')
        })
        .catch(() => {})
      break
    case 'setVip':
      ElMessage.success('已设置为大V')
      break
    case 'upgradeAdmin':
      ElMessage.success('已升级为管理员')
      break
  }
}

const getRoleLabel = (row) => {
  const { isDeputyMaster } = row
  const roleMap = {
    admin: '管理员',
    vip: '大V',
    member: '成员',
    blacklist: '拉黑'
  }
  return isDeputyMaster ? '管理员' : '成员'
}

const handlePageChange = (page) => {
  currentPage.value = page
  getMemberList()
}

const handlePageSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  getMemberList()
}

watch([searchKeyword, selectedFilter], () => {
  currentPage.value = 1
})
const getMemberList = async () => {
  if(!props.communityId){
    return;
  }
  const params = {
    id: props.communityId,
    pageNum: currentPage.value,
    pageSize: pageSize.value,
  };
  const { data } = await useAsyncData('getCommunityUserList', params);
  if(data.resultCode === '200' && data.content?.data?.list){
    allMembers.value = data.content?.data?.list;
  }
}
const handlTableHight = () => {
  tableHight.value = window.innerHeight - 250 + 'px'
} 
const tableHight = ref('300px')
onMounted(() => {
  getMemberList();
  handlTableHight()
  window.addEventListener('resize', handlTableHight)
})
onUnmounted(() => {
  window.removeEventListener('resize', handlTableHight)
})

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
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
      
      <div class="toolbar__right">
        <el-select
          v-model="selectedFilter"
          @change="handleFilterChange"
          placeholder="请选择"
          class="filter-select"
        >
          <el-option
            v-for="option in filterOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>
    </div>

    <div class="member-list__table">
      <el-table :data="paginatedMembers" style="width: 100%" :height="tableHight">
        <el-table-column label="头像" width="80" align="center">
          <template #default="{ row }">
            <div class="avatar-cell">
              <el-avatar
                v-if="row.userHeadUrl"
                :src="row.userHeadUrl"
                :size="40"
              />
              <el-avatar v-else :size="40" :style="{ backgroundColor: '#f0f2f7' }">
                <span class="avatar-placeholder">{{ row.name?.charAt(0) || 'U' }}</span>
              </el-avatar>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="昵称" prop="friendMarkName" min-width="120" />
        
        <el-table-column label="ID" prop="id" min-width="150">
          <template #default="{ row }">
            <span class="member-id">{{ row.userId }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="角色" width="100" align="center">
          <template #default="{ row }">
            <span class="role-badge" :class="`role-badge--${row.role}`">
              {{ getRoleLabel(row) }}
            </span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
              <el-dropdown @command="(cmd) => handleAction(cmd, row)" >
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
      <div class="member-list__pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="pageSizeOptions"
          :total="filteredMembers.length"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="handlePageChange"
          @size-change="handlePageSizeChange"
        />
      </div>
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

.filter-select {
  width: 200px;
}

.member-list__table {
  margin-top: 16px;
}

.member-list__pagination {
  display: flex;
  justify-content: flex-end;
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

