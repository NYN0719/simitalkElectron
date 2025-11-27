<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAsyncData } from '@/api'
import postContent from '@/components/overView/components/postContent.vue'
import { REPORT_REASONS } from '@/constants/index.js'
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
const detailLoading = ref(false)
const currentReportRow = ref(null)

const processTextWithLinks = (text) => {
  return text || ''
}

const parseEvidenceImages = (fileUrl) => {
  if (!fileUrl) return []
  if (Array.isArray(fileUrl)) return fileUrl.filter(Boolean)
  return String(fileUrl)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const openReportDialog = () =>
  new Promise((resolve, reject) => {
    try {
      window.api?.reportWindow({
        onlyReponseData: true,
        callback: (res) => {
          if (!res) {
            reject(new Error('用户取消'))
          } else {
            resolve(res)
          }
        }
      })
    } catch (error) {
      reject(error)
    }
  })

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
const openDetail = async (report) => {
  currentReportRow.value = report

  detailLoading.value = true
  detailVisible.value = true

  try {
    const id = report.id
    const { data } = await useAsyncData('reportInfo', { id })

    if (data.resultCode === '200') {
      const content = data.content?.data || data.content || {}
      const reportUsers = Array.isArray(content.reportUsers) ? content.reportUsers : []
      selectedReport.value = {
        ...content,
        reportUsers: reportUsers.map((user) => ({
          ...user,
          evidenceImages: parseEvidenceImages(user.fileUrl)
        }))
      }
    } else {
      throw new Error(data.resultMessage || data.resultMsg || '获取举报详情失败')
    }
  } catch (error) {
    ElMessage.error(error?.message || '获取举报详情失败，请稍后再试')
  } finally {
    detailLoading.value = false
  }
}

const getContent = (report) => {
  // 截取前100个字符
  return report?.mainBodyPreview?.substring(0, 100)
}

const getReporterCount = (report) =>
  report?.reportCount ?? report?.reportNum ?? report?.count ?? '--'

const getReportReasonText = (reason) => {
  if (!reason) return '-'
  const map = REPORT_REASONS;
  const key = String(reason)
  return map[key] || '-'
}

const handleReportAction = async (action) => {
  if (action === 'ad') {
    let reportDialogResult = null
    try {
      reportDialogResult = await openReportDialog()
    } catch (error) {
      if (error?.message !== '用户取消') {
        ElMessage.error(error?.message || '打开标记为广告窗口失败')
      }
      return
    }

    const params = {
      communityId: props.communityId,
      type: 'setAdSignage',
      reasonId: reportDialogResult.reasonId || '',
      articleId: currentReportRow.value?.articleId,
      extendReason: reportDialogResult.extendReason || ''
    }

    if (!params.articleId) {
      ElMessage.error('缺少帖子信息，无法标记为广告')
      return
    }

    if (reportDialogResult?.fileUrl) {
      if (Array.isArray(reportDialogResult.fileUrl)) {
        if (reportDialogResult.fileUrl.length > 0) {
          params.fileUrl = reportDialogResult.fileUrl.join(',')
        }
      } else if (typeof reportDialogResult.fileUrl === 'string') {
        params.fileUrl = reportDialogResult.fileUrl
      }
    }

    try {
      const { data } = await useAsyncData('operationAdSignage', params)
      if (data.resultCode === '200') {
        ElMessage.success('已标记为广告')
        detailVisible.value = false
        fetchReports()
      } else {
        throw new Error(data.resultMessage || data.resultMsg || '标记失败')
      }
    } catch (error) {
      ElMessage.error(error?.message || '标记为广告失败，请稍后再试')
    }
    return
  }

  if (action === 'delete') {
    let reportDialogResult = null
    try {
      reportDialogResult = await openReportDialog()
    } catch (error) {
      if (error?.message !== '用户取消') {
        ElMessage.error(error?.message || '打开删除帖子窗口失败')
      }
      return
    }

    const params = {
      communityId: props.communityId,
      reasonId: reportDialogResult.reasonId || '',
      articleId: currentReportRow.value?.articleId,
      extendReason: reportDialogResult.extendReason || ''
    }

    if (!params.articleId) {
      ElMessage.error('缺少帖子信息，无法删除')
      return
    }

    if (reportDialogResult?.fileUrl) {
      if (Array.isArray(reportDialogResult.fileUrl)) {
        if (reportDialogResult.fileUrl.length > 0) {
          params.fileUrl = reportDialogResult.fileUrl.join(',')
        }
      } else if (typeof reportDialogResult.fileUrl === 'string') {
        params.fileUrl = reportDialogResult.fileUrl
      }
    }

    try {
      const { data } = await useAsyncData('deleteByAdmin', params)
      if (data.resultCode === '200') {
        ElMessage.success('帖子已删除')
        detailVisible.value = false
        fetchReports()
      } else {
        throw new Error(data.resultMessage || data.resultMsg || '删除失败')
      }
    } catch (error) {
      ElMessage.error(error?.message || '删除帖子失败，请稍后再试')
    }
    return
  }

  if (action === 'ignore') {
    detailVisible.value = false
    return
  }
}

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
      width="620px"
      top="5vh"
      title="举报详情"
      class="report-detail-dialog"
    >
      <div v-if="selectedReport" class="dialog-body" v-loading="detailLoading">
        <section class="dialog-section article-section">
          <div class="article-header">
            <div class="article-avatar">
              <CommonImg
                :img-url="selectedReport.articleInfo?.userHeadUrl || ''"
                alt="avatar"
              />
            </div>
            <div class="article-user">
              <div class="article-user-name">
                {{ selectedReport.articleInfo?.userNick || selectedReport.articleInfo?.userName || '-' }}
              </div>
              <div class="article-user-id">
                ID：{{ selectedReport.articleInfo?.userName || selectedReport.articleInfo?.userId || '-' }}
              </div>
            </div>
          </div>

          <div class="article-content">
            <post-content
              :content-preview="selectedReport.articleInfo?.contentPreview || ''"
              :content="selectedReport.articleInfo?.content || ''"
              :topics="selectedReport.articleInfo?.topics || []"
              :thumbnail-images="selectedReport.articleInfo?.imagesPreview || []"
              :images="selectedReport.articleInfo?.imagesPreview || []"
              :group-head-url="selectedReport.articleInfo?.groupHeadUrl"
              :group-name="selectedReport.articleInfo?.groupName"
              :group-curren-person-num="selectedReport.articleInfo?.groupCurrenPersonNum"
              :process-text-with-links="processTextWithLinks"
            />
          </div>

          <div class="article-footer">
            <div class="article-report-count">
              举报人数
              <span class="article-report-number">
                {{ selectedReport.reportUsers?.[0]?.reportNum || selectedReport.reportUsers?.length || 0 }}
              </span>
            </div>
            <div class="article-actions">
              <el-button type="primary" @click="handleReportAction('delete')">删除帖子</el-button>
              <el-button type="primary" plain @click="handleReportAction('ad')">标记为广告</el-button>
              <el-button @click="handleReportAction('ignore')">暂不处理</el-button>
            </div>
          </div>
        </section>

        <section class="dialog-section report-users-section">
          <div class="section-title">举报人</div>
          <div
            v-for="user in selectedReport.reportUsers || []"
            :key="user.id"
            class="report-user-item"
          >
            <div class="report-user-header">
              <div class="report-user-avatar">
                <CommonImg :img-url="user.reportUserHeadUrl || ''" alt="avatar" />
              </div>
              <div class="report-user-info">
                <div class="report-user-name">{{ user.reportUserNick || user.reportUserName }}</div>
                <div class="report-user-id">ID：{{ user.reportUserName || user.reportUserId }}</div>
              </div>
            </div>
            <div class="report-user-body">
              <div class="report-row">
                <span class="report-label">举报原因：</span>
                <span class="report-value">{{ getReportReasonText(user.reportReason) }}</span>
              </div>
              <div class="report-row" v-if="user.extendReason">
                <span class="report-label">描述：</span>
                <span class="report-value">{{ user.extendReason }}</span>
              </div>
              <div class="report-evidence" v-if="user.evidenceImages?.length">
                <CommonImg
                  v-for="(img, idx) in user.evidenceImages"
                  :key="`${user.id || idx}-${img}`"
                  :img-url="img"
                  :need-preview="true"
                  fit="cover"
                  :initial-index="idx"
                  :preview-teleported="true"
                  class="evidence-image"
                  :preview-src-list="user.evidenceImages"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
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

.article-section {
  padding: 16px 16px 12px;
}

.article-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.article-avatar img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.article-user-name {
  font-size: 14px;
  font-weight: 600;
  color: #1b1d29;
}

.article-user-id {
  font-size: 12px;
  color: #333;
  margin-top: 6px;
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #9ca3af;
  margin-top: 2px;
}

.article-content {
  margin: 8px 0 12px;
  border-radius: 8px;
  background: #fff;
  padding: 8px 8px 12px;
}

.article-footer {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  margin-top: 4px;
  gap: 20px;
}

.article-report-count {
  font-size: 14px;
  color: #374151;
  margin-top: 8px;
}

.article-report-number {
  margin-left: 4px;
  font-weight: 600;
  color: #2563eb;
}

.article-actions {
  display: flex;
  gap: 8px;
}

.report-users-section {
  max-height: 260px;
  overflow-y: auto;
}

.report-user-item {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
}

.report-user-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.report-user-avatar img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.report-user-name {
  font-size: 13px;
  font-weight: 500;
  color: #111827;
}

.report-user-id {
  font-size: 12px;
  color: #333;
  margin-top: 4px;
}

.report-row {
  display: flex;
  color: #000;
  margin: 10px 0;
}

.report-label {
  min-width: 64px;
}

.report-value {
  flex: 1;
}

.report-evidence {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.evidence-image {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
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
