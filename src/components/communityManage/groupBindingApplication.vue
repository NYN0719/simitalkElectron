<script setup>
import { ref, onMounted } from 'vue'
import { ArrowDown, Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAsyncData } from '@/api'
const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})
const applications = ref([])
const detailVisible = ref(false)
const selectedApplication = ref(null)

const actionOptions = [
  { label: '通过', value: 'approve' },
  { label: '拒绝', value: 'reject' },
  { label: '查看', value: 'detail' }
]

const openDetailDialog = (application) => {
  selectedApplication.value = application
  detailVisible.value = true
}

const closeDetailDialog = () => {
  detailVisible.value = false
  selectedApplication.value = null
}

const handleAction = async (action, application) => {
  switch (action) {
    case 'approve':
      try {
        await ElMessageBox.confirm('确定要通过该群聊绑定申请吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        console.log(props.communityId, application.id)
        if (!props.communityId || !application?.id) {
          ElMessage.error('缺少社区或群聊信息，无法提交审核结果')
          return
        }

        const { data } = await useAsyncData('approveGroupBindCommunityApply', {
          communityId: props.communityId,
          groupId: application.id
        })

        if (data.resultCode === '200') {
          ElMessage.success('已通过')
          await getGroupBindCommunityApplyList()
        } else {
          throw new Error(data.resultMessage || data.resultMsg || '操作失败')
        }
      } catch (error) {
        if (error === 'cancel' || error === 'close') {
          return
        }
        ElMessage.error(error?.message || '操作失败，请稍后重试')
      }
      break
    case 'reject':
      try {
        await ElMessageBox.confirm('确定要拒绝该群聊绑定申请吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        if (!props.communityId || !application?.id) {
          ElMessage.error('缺少社区或群聊信息，无法提交审核结果')
          return
        }

        const { data } = await useAsyncData('rejectGroupBindCommunityApply', {
          communityId: props.communityId,
          groupId: application.id
        })

        if (data.resultCode === '200') {
          ElMessage.success('已拒绝')
          await getGroupBindCommunityApplyList()
        } else {
          throw new Error(data.resultMessage || data.resultMsg || '操作失败')
        }
      } catch (error) {
        if (error === 'cancel' || error === 'close') {
          return
        }
        ElMessage.error(error?.message || '操作失败，请稍后重试')
      }
      break
    case 'detail':
      openDetailDialog(application)
      break
  }
}

const getGroupBindCommunityApplyList = async () => {
  const {data} = await useAsyncData('getGroupBindCommunityApplyList',{
    communityId: props.communityId,
    pageNum: 1,
    pageSize: 9999
  })
  console.log(data) 
  if(data.resultCode === '200' && data.content?.data?.list){
    applications.value = data.content.data.list
  }
}

onMounted(() => {
  getGroupBindCommunityApplyList()
})
</script>

<template>
  <div class="group-binding-application">
    <div class="group-binding-application__header">
      <h2 class="group-binding-application__title">群聊绑定申请</h2>
    </div>

    <div class="group-binding-application__table">
      <el-table :data="applications" style="width: 100%">
        <el-table-column label="群名称" prop="groupName" min-width="150" />
        
        <el-table-column label="群主" prop="groupUserNick" min-width="120" />
        
        <el-table-column label="群主ID" prop="groupUserId" min-width="150">
          <template #default="{ row }">
            <span class="group-id">{{ row.groupUserId }}</span>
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

    <el-dialog
      v-model="detailVisible"
      width="520px"
      top="5vh"
      title="群详情"
      class="group-detail-dialog"
      @close="closeDetailDialog"
    >
      <div v-if="selectedApplication" class="detail-content">
        <section class="detail-section">
          <div class="group-info row-item">
            <CommonImg :img-url="selectedApplication.groupHeadUrl || '/h5/community/default.png'" alt="group avatar" />
            <div class="group-info__meta">
              <div class="group-info__name">
                <p class="group-name">{{ selectedApplication.groupName || '-' }}</p>
                <p class="group-meta">{{ selectedApplication.groupCurrenPersonNum || 0 }} 成员</p>
              </div>
            </div>
          </div>
          <div class="group-info__date row-item">
            <span class="detail-label">创建时间</span>
            <span class="detail-value">{{ selectedApplication.createTime || '--' }}</span>
          </div>
          <div class="section-block">
            <div class="detail-label">群介绍</div>
            <p class="section-text row-item">
              {{ selectedApplication.groupIntroduction || '-' }}
            </p>
          </div>
        </section>

        <section class="detail-section">
          <div class="detail-label">群主</div>
          <div class="group-info row-item">
            <CommonImg :img-url="selectedApplication.groupMasterHeadUrl || '/h5/community/default.png'" alt="owner avatar" />
            <div class="group-info__meta ">
              <div class="group-info__name">
                <span class="group-name">{{ selectedApplication.groupUserNick || '-' }}</span>
                <span class="group-meta">ID：{{ selectedApplication.groupUserId || '-' }}</span>
              </div>
            </div>
          </div>
          <div class="group-info__date row-item">
            <span class="detail-label">申请时间</span>
            <span class="detail-value">{{ selectedApplication.applyTime || '-' }}</span>
          </div>
        </section>

        <section class="detail-section">
          <div class="detail-label">申请绑定原因</div>
          <p class="section-text row-item">
            {{ selectedApplication.reason || selectedApplication.applyReason || '-' }}
          </p>
        </section>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button
            class="footer-btn footer-btn--secondary"
            @click="selectedApplication && (handleAction('reject', selectedApplication), closeDetailDialog())"
          >
            拒绝
          </el-button>
          <el-button
            type="primary"
            class="footer-btn footer-btn--primary"
            @click="selectedApplication && (handleAction('approve', selectedApplication), closeDetailDialog())"
          >
            通过
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>


<style scoped lang="less">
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
/* 群聊详情弹窗样式 */
.group-detail-dialog :deep(.el-dialog) {
  border-radius: 16px;
}

.group-detail-dialog :deep(.el-dialog__body) {
  padding: 0 24px 24px;
  max-height: 70vh;
  overflow-y: auto;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 18px;
  font-weight: 600;
  color: #1b1d29;
}

.dialog-close {
  cursor: pointer;
  color: #9aa0b4;
  font-size: 18px;
}

.dialog-close:hover {
  color: #1e80ff;
}

.detail-content {
  display: flex;
  flex-direction: column;
}

.detail-section {
  padding: 0 16px;
  margin-bottom: 16px;
}

.group-info {
  display: flex;
  gap: 12px;
  align-items: center;
}

.group-info img {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  object-fit: cover;
  border: 1px solid #eee;
  background: #fff;
}

.group-info__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  .group-name{
    font-weight: 500;
  }
}

.group-info__name {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 16px;
  color: #1b1d29;
}

.group-meta {
  font-size: 14px;
  color: #666;
}

.group-info__date {
  font-size: 14px;
  color: #333;
}

.section-block {
  margin-top: 12px;
}

.detail-label {
  font-weight: 500;
  color: #333;
  padding-right: 6px;
  font-size: 15px;
}
.detail-value{
  color: #000;
}

.section-text {
  font-size: 14px;
  color: #4c5162;
  line-height: 1.6;
  white-space: pre-line;
}

.group-detail-dialog .dialog-footer {
  display: flex;
  justify-content: center;
  gap: 24px;
  padding: 12px 0 4px;
}

.group-detail-dialog .footer-btn {
  min-width: 132px;
  height: 42px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.group-detail-dialog .footer-btn--secondary {
  background: #e6ebf5;
  color: #1b1d29;
  border: none;
}

.group-detail-dialog .footer-btn--secondary:hover {
  background: #d8deeb;
}

.group-detail-dialog .footer-btn--primary {
  background: #1e80ff;
  border: none;
  box-shadow: 0 8px 16px rgba(30, 128, 255, 0.24);
}

.group-detail-dialog .footer-btn--primary:hover {
  background: #106af3;
}
.row-item{
  border-bottom: 1px solid #eee;
  padding: 16px 0;
  display: flex;
  align-items: center;
}
</style>

