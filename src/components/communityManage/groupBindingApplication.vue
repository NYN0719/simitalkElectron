<script setup>
import { ref } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const applications = ref([
  { id: '1234hdkhg', groupName: '无链群', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '4567hdkhg', groupName: '私米群', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '7890hdkhg', groupName: '逛吃', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '2234hdkhg', groupName: 'MAO', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '3234hdkhg', groupName: 'MAO Study', owner: 'MAO', applyTime: '2025/11/13 16:03' }
])

const actionOptions = [
  { label: '通过', value: 'approve' },
  { label: '拒绝', value: 'reject' },
  { label: '查看详情', value: 'detail' }
]

const handleAction = (action, application) => {
  switch (action) {
    case 'approve':
      ElMessageBox.confirm('确定要通过该群聊绑定申请吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          ElMessage.success('已通过')
        })
        .catch(() => {})
      break
    case 'reject':
      ElMessageBox.confirm('确定要拒绝该群聊绑定申请吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          ElMessage.success('已拒绝')
        })
        .catch(() => {})
      break
    case 'detail':
      ElMessage.info(`群聊 ${application.groupName} 的详情功能开发中`)
      break
  }
}
</script>

<template>
  <div class="group-binding-application">
    <div class="group-binding-application__header">
      <h2 class="group-binding-application__title">群聊绑定申请</h2>
    </div>

    <div class="group-binding-application__table">
      <el-table :data="applications" style="width: 100%">
        <el-table-column label="群名称" prop="groupName" min-width="150" />
        
        <el-table-column label="群主" prop="owner" min-width="120" />
        
        <el-table-column label="ID" prop="id" min-width="150">
          <template #default="{ row }">
            <span class="group-id">{{ row.id }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="申请时间" prop="applyTime" min-width="180" />
        
        <el-table-column label="操作" width="120" align="center" >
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
.group-binding-application {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.group-binding-application__header {
  margin-bottom: 24px;
}

.group-binding-application__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.group-binding-application__table {
  margin-top: 16px;
}

.group-id {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  color: #5a5e7a;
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
</style>

