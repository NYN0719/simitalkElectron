<template>
  <div class="operation-log">
    <!-- 标题区域 -->
    <div class="operation-log__header">
      <div class="header-info">
        <h2 class="header-title">操作日志</h2>
      </div>
    </div>

    <!-- 标签页导航 -->
    <div class="operation-log__tabs">
      <div
        v-for="tab in logTabs"
        :key="tab.value"
        class="tab-item"
        :class="{ 'tab-item--active': activeTab === tab.value }"
        @click="handleTabChange(tab.value)"
      >
        {{ tab.label }}
      </div>
    </div>

    <!-- 筛选区域 -->
    <div class="operation-log__filters">
      <div class="filter-item">
        <label class="filter-label">操作日期:</label>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="YYYY/MM/DD"
          value-format="YYYY/MM/DD"
          class="date-picker"
          @change="handleFilterChange"
        />
      </div>

      <div class="filter-item">
        <label class="filter-label">操作人:</label>
        <el-select
          v-model="selectedOperator"
          placeholder="全部"
          clearable
          class="filter-select"
          @change="handleFilterChange"
        >
          <el-option label="全部" value="" />
          <!-- TODO: 从接口获取操作人列表 -->
          <el-option
            v-for="operator in operatorOptions"
            :key="operator.id"
            :label="operator.userNick"
            :value="operator.id"
          />
        </el-select>
      </div>

      <div class="filter-item">
        <label class="filter-label">原因:</label>
        <el-select
          v-model="selectedReason"
          placeholder="全部"
          clearable
          class="filter-select"
          @change="handleFilterChange"
        >
          <el-option label="全部" value="" />
          <!-- TODO: 从接口获取原因列表 -->
          <el-option
            v-for="reason in reasonOptions"
            :key="reason.value"
            :label="reason.label"
            :value="reason.value"
          />
        </el-select>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="operation-log__table">
      <el-table
        v-loading="loading"
        :data="logList"
        border
        style="width: 100%"
        :header-cell-style="{ background: '#f7f8fa', fontWeight: 500 }"
      >
        <el-table-column label="用户名称" prop="blackUserNick" />
        
        <el-table-column label="用户ID" prop="blackUserName" >
          <template #default="{ row }">
            <span class="user-id">{{ row.blackUserName }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作人" prop="userNick"  />
        
        <el-table-column label="操作人ID" prop="userName" >
          <template #default="{ row }">
            <span class="operator-id">{{ row.userName }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作时间" prop="createTime" min-width="120">
          <template #default="{ row }">
            {{ formatTime(row.createTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="原因" >
          <template #default="{ row }">
            {{ REPORT_REASONS[row.reasonId] || row.reason || '--' }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="100" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleViewDetail(row)">
              查看
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="operation-log__pagination">
      <el-pagination
        background
        layout="sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 30, 50]"
        hide-on-single-page
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      width="520px"
      top="10vh"
      :show-close="false"
      class="log-detail-dialog"
    >
      <template #header>
        <div class="dialog-header">
          <span>操作详情</span>
          <el-button text size="small" @click="detailVisible = false">关闭</el-button>
        </div>
      </template>

      <div v-if="selectedLog" class="dialog-body">
        <div class="info-item">
          <span class="label">操作人：</span>
          <div class="user-info">
            <el-avatar :size="24" :src="selectedLog.userHeadUrl" class="avatar">
              {{ (selectedLog.userNick || '').charAt(0) }}
            </el-avatar>
            <span class="name">{{ selectedLog.userNick || '--' }}</span>
            <span class="id">ID: {{ selectedLog.userName || '--' }}</span>
          </div>
        </div>

        <div class="info-item">
          <span class="label">操作时间：</span>
          <span class="content">{{ formatTime(selectedLog.createTime) || '--' }}</span>
        </div>

        <div class="info-item">
          <span class="label">删除原因：</span>
          <span class="content">{{ REPORT_REASONS[selectedLog.reasonId] || '--' }}</span>
        </div>

        <div class="info-item">
          <span class="label">详细原因：</span>
          <div class="detail-content-wrapper">
            <div class="text">{{ selectedLog.extendReason || '--' }}</div>
            <div class="image-list" v-if="selectedLog.images && selectedLog.images.length">
              <el-image 
                v-for="(img, index) in selectedLog.images" 
                :key="index" 
                :src="img" 
                :preview-src-list="selectedLog.images"
                class="reason-image"
                fit="cover"
              />
            </div>
          </div>
        </div>

        <div class="info-item">
          <span class="label">被操作用户：</span>
          <div class="user-info">
            <el-avatar :size="24" :src="selectedLog.blackUserHeadUrl" class="avatar">
              {{ (selectedLog.blackUserNick || '').charAt(0) }}
            </el-avatar>
            <span class="name">{{ selectedLog.blackUserNick || '--' }}</span>
            <span class="id">ID: {{ selectedLog.blackUserName || '--' }}</span>
          </div>
        </div>
      </div>

      <post-content
        v-if="selectedLog.communityIndex"
        :content-preview="selectedLog.communityIndex?.mainBodyPreview || ''"
        :content="selectedLog.communityIndex?.mainBody || ''"
        :topics="selectedLog.communityIndex?.hotWords || []"
        :thumbnail-images="selectedLog.communityIndex?.imagesPreview || []"
        :images="selectedLog.communityIndex?.imagesPreview || []"
        :group-head-url="selectedLog.communityIndex?.groupHeadUrl"
        :group-name="selectedLog.communityIndex?.groupName"
        :group-curren-person-num="selectedLog.communityIndex?.groupCurrenPersonNum"
        :process-text-with-links="()=>null"
      />

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="detailVisible = false">我知道了</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAsyncData } from '@/api'
import { REPORT_REASONS } from '@/constants'
import { formatTime } from '@/utils/formatTime'
import postContent from '@/components/overView/components/postContent.vue'

const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})

// 标签页配置
const logTabs = [
  { label: '拉黑', value: 1 },
  { label: '删除成员', value: 2 },
  { label: '删除帖子', value: 3 },
  { label: '标记为广告', value: 4 }
]

// 社区信息
const communityInfo = ref({})
const activeTab = ref(1)
const loading = ref(false)
const logList = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

// 筛选条件
const dateRange = ref(null)
const selectedOperator = ref('')
const selectedReason = ref('')

// 下拉选项（预留接口位置）
const operatorOptions = ref([
  // TODO: 从接口获取操作人列表
  // { label: '操作人1', value: '1' },
  // { label: '操作人2', value: '2' }
])

const reasonOptions = ref(
  Object.keys(REPORT_REASONS).map(key => ({
    label: REPORT_REASONS[key],
    value: key
  }))
)

// 详情对话框
const detailVisible = ref(false)
const selectedLog = ref(null)

// 格式化成员数
const formatMemberCount = (count) => {
  const num = Number(count || 0)
  if (num >= 10000) {
    const wan = Math.floor(num / 10000)
    const remainder = Math.floor((num % 10000) / 1000)
    if (remainder > 0) {
      return `${wan}.${remainder}万`
    }
    return `${wan}万`
  }
  return num.toString()
}

// 获取操作日志列表
const fetchOperationLogs = async () => {
  if (!props.communityId) {
    logList.value = []
    total.value = 0
    return
  }

  loading.value = true
  try {
    // TODO: 替换为实际的操作日志接口
    const params = {
      communityId: props.communityId,
      logType: activeTab.value,
      page: pageNum.value,
      size: pageSize.value
    }
    
    if (dateRange.value && dateRange.value.length === 2) {
      params.startTime = new Date(dateRange.value[0] + ' 00:00:00').getTime()
      params.endTime = new Date(dateRange.value[1] + ' 23:59:59').getTime()
    }
    
    if (selectedOperator.value) {
      params.operatorId = selectedOperator.value
    }
    
    if (selectedReason.value) {
      params.reasonId = selectedReason.value
    }
    
    const { data } = await useAsyncData('getOperationLogList', params)
    
    if (data.resultCode === '200') {
      const list = data.content?.data?.list || data.content?.list || []
      logList.value = Array.isArray(list) ? list : []
      total.value = data.content?.data?.total || data.content?.total || 0
    } else {
      throw new Error(data.resultMessage || data.resultMsg || '获取失败')
    }

    // 临时模拟数据
    // logList.value = [
    //   {
    //     userName: '用户名称',
    //     userId: '12343242341',
    //     operatorName: '用户名称',
    //     operatorId: '12343242341',
    //     operationTime: '2025/08/09 20:23:23',
    //     reason: '色情暴力'
    //   }
    // ]
    // total.value = 1
  } catch (error) {
    ElMessage.error(error?.message || '获取操作日志失败，请稍后再试')
  } finally {
    loading.value = false
  }
}

// 标签页切换
const handleTabChange = (tab) => {
  activeTab.value = tab
  pageNum.value = 1
  fetchOperationLogs()
}

// 筛选条件变化
const handleFilterChange = () => {
  pageNum.value = 1
  fetchOperationLogs()
}

// 分页变化
const handlePageChange = (page) => {
  pageNum.value = page
  fetchOperationLogs()
}

const handleSizeChange = (size) => {
  pageSize.value = size
  pageNum.value = 1
  fetchOperationLogs()
}

// 查看详情
const handleViewDetail = (log) => {
  selectedLog.value = log
  detailVisible.value = true
}

const getOperatorList = async () => {
  const { data } = await useAsyncData('getOperatorList', {
    logType: activeTab.value,
    communityId: props.communityId
  })
  if (data.resultCode === '200') {
    operatorOptions.value = data.content?.list || []
  }
}

// 监听社区ID变化
watch(
  () => props.communityId,
  () => {
    pageNum.value = 1
    fetchOperationLogs()
    getOperatorList()
  }
)

onMounted(() => {
  fetchOperationLogs()
  getOperatorList()
})
</script>

<style scoped lang="less">
.operation-log {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.operation-log__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.header-title {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #1b1d29;
}

.header-members {
  font-size: 14px;
  color: #8a8fa3;
}

.operation-log__tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid #f0f2f7;
}

.tab-item {
  padding: 12px 24px;
  font-size: 14px;
  color: #8a8fa3;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s ease;
  position: relative;
  top: 1px;
}

.tab-item:hover {
  color: #409eff;
}

.tab-item--active {
  color: #409eff;
  font-weight: 500;
  border-bottom-color: #409eff;
}

.operation-log__filters {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
  padding: 16px 0;
  border-bottom: 1px solid #f0f2f7;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 14px;
  color: #1b1d29;
  white-space: nowrap;
}

.date-picker {
  width: 280px;
}

.filter-select {
  width: 200px;
}

.operation-log__table {
  margin-top: 16px;
}

.user-id,
.operator-id {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  color: #5a5e7a;
}

.operation-log__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.log-detail-dialog :deep(.el-dialog) {
  border-radius: 16px;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 18px;
  font-weight: 600;
  color: #1b1d29;
}

.dialog-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 10px 0;
}

.info-item {
  display: flex;
  align-items: flex-start;
  font-size: 14px;
  line-height: 24px;
}

.info-item .label {
  color: #1b1d29;
  font-weight: 500;
  width: 84px;
  flex-shrink: 0;
  margin-right: 8px;
}

.info-item .content {
  color: #1b1d29;
  flex: 1;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.user-info .name {
  color: #1b1d29;
  font-weight: 500;
}

.user-info .id {
  color: #8a8fa3;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.detail-content-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-content-wrapper .text {
  color: #1b1d29;
  line-height: 22px;
  word-break: break-all;
}

.image-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.reason-image {
  width: 80px;
  height: 80px;
  border-radius: 4px;
  cursor: pointer;
  background-color: #f5f7fa;
  border: 1px solid #e1e4ef;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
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
