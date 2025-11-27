<script setup>
import { computed, inject, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import { useAsyncData } from '@/api'

const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})

const providedSelectedCommunity = inject('selectedCommunity', ref(null))
const communityDisplayName = computed(() => {
  const info = providedSelectedCommunity?.value
  return info?.communityName || info?.name || info?.title || '当前社区'
})
// 是否官方社区。升级名额数量根据社区是否为官方社区
// 官方社区可以升级10个超级群
// 非官方社区可升级5个超级群
const isOfficialCommunity = computed(() => {
  const info = providedSelectedCommunity?.value
  return info?.officialMark == 1
})

const upgradeQuotaInfo = computed(() => {
  const current = superGroupStats.value.current ?? 0
  const limit = superGroupStats.value.limit ?? (isOfficialCommunity.value ? 10 : 5)
  return {
    current,
    limit
  }
})

const loading = ref(false)
const groups = ref([])
const searchKeyword = ref('')
const superGroupStats = ref({ current: null, limit: null })

const detailVisible = ref(false)
const selectedGroup = ref(null)

const escapeHtml = (text = '') =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const highlightText = (text) =>
  `<span style="color:#1d4ed8;font-weight:600;">${escapeHtml(text)}</span>`

const wrapMessage = (content) =>
  `<div style="text-align:center;line-height:1.6;">${content}</div>`

const fetchGroups = async () => {
  if (!props.communityId) {
    groups.value = []
    superGroupStats.value = { current: null, limit: null }
    return
  }

  loading.value = true
  try {
    const { data } = await useAsyncData('getGroupListByCommunityId', {
      communityId: props.communityId,
      pageNum: 1,
      pageSize: 9999,
      type: 3,
      content: searchKeyword.value
    })

    if (data.resultCode === '200') {
      const payload = data.content?.data || data.content || {}
      const list = payload.list || []
      groups.value = Array.isArray(list) ? list : []
      superGroupStats.value = {
        current: payload.currentSuperGroupNum ?? payload.currentSuperCount ?? null,
        limit: payload.superGroupQuota ?? payload.superGroupLimit ?? null
      }
    } else {
      throw new Error(data.resultMessage || data.resultMsg || '获取失败')
    }
  } catch (error) {
    ElMessage.error(error?.message || '获取超级群列表失败，请稍后再试')
  } finally {
    loading.value = false
  }
}

const filteredGroups = computed(() => groups.value)

const openDetail = (group) => {
  selectedGroup.value = group
  detailVisible.value = true
}

const closeDetail = () => {
  detailVisible.value = false
  selectedGroup.value = null
}

const confirmAction = async (type, group) => {
  const successTextMap = {
    upgrade: '已升级为超级群',
    downgrade: '已降级为普通群',
    unbind: '已解除绑定'
  }
  const groupLabel = highlightText(group.groupName || '该群聊')
  const communityLabel = highlightText(communityDisplayName.value)
  const { current: quotaCurrent, limit: quotaLimit } = upgradeQuotaInfo.value
  const upgradeQuotaHighlight = highlightText(`${quotaCurrent}/${quotaLimit}`)
  const upgradeQuotaTip = `<div style="margin-top:8px;color:#6b7280;">当前升级名额（${upgradeQuotaHighlight}）</div>`
  const downgradeTip = '<div style="margin-top:8px;color:#f97316;">下降后此群聊人数上限为100人，同时将收回1个超级群名额</div>'

  const confirmMessages = {
    upgrade: wrapMessage(`确认将“${groupLabel}”升级为超级群聊吗？${upgradeQuotaTip}`),
    downgrade: wrapMessage(`确认将“${groupLabel}”降级为普通群聊吗？${downgradeTip}`),
    unbind: wrapMessage(`该群聊将不再属于“${communityLabel}”，是否确认解绑？`)
  }

  try {
    await ElMessageBox.confirm(confirmMessages[type], '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
      dangerouslyUseHTMLString: true,
      customClass: 'super-group-message-box'
    })
    await executeAction(type, group, successTextMap[type] || '操作成功')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '操作已取消或失败，请稍后重试')
    }
  }
}

const executeAction = async (type, group, successMessage) => {
  const groupId = group?.groupId || group?.id

  if (!props.communityId || !groupId) {
    throw new Error('缺少社区或群聊信息，无法完成操作')
  }

  const apiNameMap = {
    upgrade: 'upgradeGroup',
    downgrade: 'downgradeGroup',
    unbind: 'unbindGroup'
  }

  const apiName = apiNameMap[type]
  if (!apiName) {
    throw new Error('未找到对应操作接口')
  }

  const { data } = await useAsyncData(apiName, {
    communityId: props.communityId,
    groupId
  })

  if (data.resultCode === '200') {
    ElMessage.success(successMessage)
    await fetchGroups()
  } else {
    throw new Error(data.resultMessage || data.resultMsg || '操作失败')
  }
}

const handleCommand = (command, group) => {
  switch (command) {
    case 'view':
      openDetail(group)
      break
    case 'upgrade':
    case 'downgrade':
    case 'unbind':
      confirmAction(command, group)
      break
    default:
      break
  }
}

watch(
  () => props.communityId,
  (newId, oldId) => {
    if (newId !== oldId) {
      fetchGroups()
    }
  }
)

onMounted(() => {
  fetchGroups()
})
</script>

<template>
  <div class="super-group">
    <div class="super-group__header">
      <div class="title-block">
        <h2 class="title">社区群管理</h2>
      </div>
      <div class="controls">
        <el-input
          v-model="searchKeyword"
          placeholder="支持搜索群名称"
          clearable
          class="controls__search"
          @keyup.enter="fetchGroups"
        />
      </div>
    </div>

    <el-table
      v-loading="loading"
      :data="filteredGroups"
      style="width: 100%"
      :header-cell-style="{ background: '#f7f8fa', fontWeight: 500 }"
      empty-text="暂无群聊数据"
    >
      <el-table-column label="群聊名称" min-width="180">
        <template #default="{ row }">
          <span class="group-name">{{ row.groupName || '--' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="群主" prop="groupOwnerName" min-width="120">
        <template #default="{ row }">
          {{ row.groupOwnerName || row.groupUserNick || '--' }}
        </template>
      </el-table-column>

      <el-table-column label="群主ID" prop="groupOwnerId" min-width="150">
        <template #default="{ row }">
          <span class="mono">{{ row.groupOwnerId || row.groupUserId || '--' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="申请时间" prop="applyTime" min-width="160">
        <template #default="{ row }">
          {{ row.applyTime || row.createTime || '--' }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="140" align="center">
        <template #default="{ row }">
          <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, row)">
            <span class="action-dropdown">
              管理
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="view">查看</el-dropdown-item>
                <el-dropdown-item command="unbind" >解除绑定</el-dropdown-item>
                <el-dropdown-item command="upgrade" v-if="row.category === 0">升级为超级群</el-dropdown-item>
                <el-dropdown-item command="downgrade" v-if="row.category === 1">降级为普通群</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="detailVisible"
      width="520px"
      top="8vh"
      :title="'群详情'"
      class="group-detail-dialog"
      @close="closeDetail"
    >
      <div v-if="selectedGroup" class="detail-content">
        <section class="detail-section">
          <div class="group-info row-item">
            <CommonImg :img-url="selectedGroup.groupHeadUrl || '/h5/community/default.png'" alt="group avatar" />
            <div class="group-info__meta">
              <div class="group-info__name">
                <p class="group-name">{{ selectedGroup.groupName || '-' }}</p>
                <p class="group-meta">
                  {{ selectedGroup.groupMemberCount ? `${selectedGroup.groupMemberCount} 成员` : '0 成员' }}
                </p>
              </div>
            </div>
          </div>
          <div class="group-info__date row-item">
            <span class="detail-label">创建时间</span>
            <span class="detail-value">{{ selectedGroup.createTime || selectedGroup.applyTime || '-' }}</span>
          </div>
          <div class="group-info__date row-item">
            <span class="detail-label">群类型</span>
            <span class="detail-value">{{ selectedGroup.category === 1 ? '超级群' : '普通群' }}</span>
          </div>
          <div class="section-block">
            <div class="detail-label">群介绍</div>
            <p class="section-text row-item">
              {{ selectedGroup.groupIntro || selectedGroup.groupIntroduction || '-' }}
            </p>
          </div>
        </section>

        <section class="detail-section">
          <div class="detail-label">群主</div>
          <div class="group-info row-item">
            <CommonImg :img-url="selectedGroup.groupOwnerHeadUrl || selectedGroup.groupMasterHeadUrl || '/h5/community/default.png'" alt="owner avatar" />
            <div class="group-info__meta">
              <div class="group-info__name">
                <span class="group-name">{{ selectedGroup.groupOwnerName || selectedGroup.groupUserNick || '-' }}</span>
                <span class="group-meta">ID：{{ selectedGroup.groupOwnerId || selectedGroup.groupUserId || '-' }}</span>
              </div>
            </div>
          </div>
          <div class="group-info__date row-item">
            <span class="detail-label">申请时间</span>
            <span class="detail-value">{{ selectedGroup.applyTime || '-' }}</span>
          </div>
        </section>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button
            v-if="selectedGroup && selectedGroup.category === 0"
            type="primary"
            class="footer-btn footer-btn--primary"
            @click="handleCommand('upgrade', selectedGroup)"
          >
            升级超级群
          </el-button>
          <el-button
            v-else-if="selectedGroup && selectedGroup.category === 1"
            type="primary"
            class="footer-btn footer-btn--primary"
            @click="handleCommand('downgrade', selectedGroup)"
          >
            降级为普通群
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">
.super-group {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.super-group__header {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.title-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.subtitle {
  margin: 0;
  font-size: 14px;
  color: #6b7280;
}

.controls {
  display: flex;
  gap: 12px;
  align-items: center;
}

.controls__search {
  width: 240px;
}

.controls__select {
  width: 200px;
}

.group-name {
  color: #1f2937;
  font-size: 14px;
  line-height: 20px;
  line-clamp: 2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.mono {
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  font-size: 13px;
  color: #4b5563;
}

.action-dropdown {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  cursor: pointer;
  color: #409eff;
  font-size: 14px;
}

.action-dropdown:hover {
  color: #66b1ff;
}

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

.group-detail-dialog .detail-content {
  display: flex;
  flex-direction: column;
}

.group-detail-dialog .detail-section {
  padding: 0 16px;
  margin-bottom: 16px;
}

.group-detail-dialog .group-info {
  display: flex;
  gap: 12px;
  align-items: center;
}

.group-detail-dialog .group-info img {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  object-fit: cover;
  border: 1px solid #eee;
  background: #fff;
}

.group-detail-dialog .group-info__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.group-detail-dialog .group-info__name {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 16px;
  color: #1b1d29;
}

.group-detail-dialog .group-meta {
  font-size: 14px;
  color: #666;
}

.group-detail-dialog .group-info__date {
  font-size: 14px;
  color: #333;
  display: flex;
  align-items: center;
}

.group-detail-dialog .section-block {
  margin-top: 12px;
}

.group-detail-dialog .section-text {
  font-size: 14px;
  color: #4c5162;
  line-height: 1.6;
  white-space: pre-line;
}

.group-detail-dialog .detail-label {
  font-weight: 500;
  color: #333;
  padding-right: 6px;
  font-size: 15px;
}

.group-detail-dialog .detail-value {
  color: #000;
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

.group-detail-dialog .row-item {
  border-bottom: 1px solid #eee;
  padding: 16px 0;
  display: flex;
  align-items: center;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}

:global(.super-group-message-box) {
  --el-messagebox-width: 500px;
  width: 500px !important;
  max-width: 500px !important;
}
</style>
