<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAsyncData } from '@/api'

const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})

const loading = ref(false)
const reports = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

const detailVisible = ref(false)
const selectedReport = ref(null)

const fetchReports = async () => {
  if (!props.communityId) {
    reports.value = []
    total.value = 0
    return
  }

  loading.value = true
  try {
    const { data } = await useAsyncData('getReportPostList', {
      communityId: props.communityId,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })

    if (data.resultCode === '200') {
      const list = data.content?.data?.list || data.content?.list || []
      reports.value = Array.isArray(list) ? list : []
      total.value = data.content?.data?.total || data.content?.total || 0
    } else {
      throw new Error(data.resultMessage || data.resultMsg || '获取失败')
    }
  } catch (error) {
    ElMessage.error(error?.message || '获取举报帖子失败，请稍后再试')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  pageNum.value = page
  fetchReports()
}

const handleSizeChange = (size) => {
  pageSize.value = size
  pageNum.value = 1
  fetchReports()
}

const openDetail = (report) => {
  selectedReport.value = report
  detailVisible.value = true
}

const getContent = (report) => {
  // 截取前100个字符
  return report?.mainBodyPreview?.substring(0, 100)
}

const getReporterCount = (report) =>
  report?.reportCount ?? report?.reportNum ?? report?.count ?? '--'

watch(
  () => props.communityId,
  () => {
    pageNum.value = 1
    fetchReports()
  }
)

onMounted(() => {
  fetchReports()
})
</script>

<template>
  <div class="reported-posts">
    <div class="reported-posts__header">
      <h2 class="reported-posts__title">被举报的帖子</h2>
    </div>

    <el-table
      v-loading="loading"
      :data="reports"
      border
      style="width: 100%"
      :header-cell-style="{ background: '#f7f8fa', fontWeight: 500 }"
    >
      <el-table-column label="帖子内容" min-width="340">
        <template #default="{ row }">
          <div class="post-content" :title="getContent(row)">
            {{ getContent(row) }}
          </div>
        </template>
      </el-table-column>

      <el-table-column label="举报人数" width="120" align="center">
        <template #default="{ row }">
          {{ getReporterCount(row) }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="100" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="openDetail(row)">
            查看
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="reported-posts__pagination">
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

    <el-dialog
      v-model="detailVisible"
      width="520px"
      top="10vh"
      :show-close="false"
      class="report-detail-dialog"
    >
      <template #header>
        <div class="dialog-header">
          <span>举报详情</span>
          <el-button text size="small" @click="detailVisible = false">关闭</el-button>
        </div>
      </template>

      <div v-if="selectedReport" class="dialog-body">
        <section class="dialog-section">
          <div class="section-title">帖子内容</div>
          <p class="section-text" v-if="selectedReport?.mainBodyPreview">
            {{ getContent(selectedReport) }}
          </p>
          <img v-else-if="selectedReport?.imagesPreview?.length" :src="selectedReport?.imagesPreview[0]" alt="" />
        </section>

        <section class="dialog-section">
          <div class="section-title">举报人数</div>
          <p class="section-text">
            {{ getReporterCount(selectedReport) }}
          </p>
        </section>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="detailVisible = false">我知道了</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">
.reported-posts {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.reported-posts__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.reported-posts__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.post-content {
  color: #1f2937;
  font-size: 14px;
  line-height: 20px;
  line-clamp: 2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.reported-posts__pagination {
  display: flex;
  justify-content: flex-end;
}

.report-detail-dialog :deep(.el-dialog) {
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
  gap: 16px;
}

.dialog-section {
  background: #f8f9fb;
  border-radius: 12px;
  padding: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 500;
  color: #1b1d29;
  margin-bottom: 8px;
}

.section-text {
  margin: 0;
  font-size: 14px;
  color: #4b5563;
  line-height: 22px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
