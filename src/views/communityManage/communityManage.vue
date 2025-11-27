<script setup>
import { computed, nextTick, ref, provide } from 'vue'

import communitySidebar from '@/components/communityManage/communitySidebar.vue'
import managementTabs from '@/components/communityManage/managementTabs.vue'
import communityForm from '@/components/communityManage/communityForm.vue'
import communityIntro from '@/components/communityManage/communityIntro.vue'
import memberList from '@/components/communityManage/memberList.vue'
import groupBindingApplication from '@/components/communityManage/groupBindingApplication.vue'
import reportedPosts from '@/components/communityManage/reportedPosts.vue'
import groupManagement from '@/components/communityManage/groupManagement.vue'
import operationLog from '@/components/communityManage/operationLog.vue'
import communityStats from '@/components/communityManage/communityStats.vue'

const tabs = [
  { key: 'intro', label: '社区介绍' },
  { key: 'members', label: '全部成员' },
  {
    key: 'review',
    label: '待审核',
    children: [
      { key: 'review-bind', label: '群聊绑定申请' },
      { key: 'review-report', label: '被举报帖子' }
    ]
  },
  { key: 'groupManagement', label: '社区群管理' },
  { key: 'stats', label: '社区数据管理' },
  { key: 'logs', label: '操作日志' }
]
const selectedCommunity = ref(null) 
const selectedCommunityId = ref(null)
const selectedCommunityOwnership = ref(null)
const activeTab = ref('intro')
const isCreating = ref(false)

const tabComponents = {
  intro: {
    component: communityIntro,
  },
  members: {
    component: memberList
  },
  'review-bind': {
    component: groupBindingApplication
  },
  'review-report': {
    component: reportedPosts
  },
  'groupManagement': {
    component: groupManagement
  },
  'stats': {
    component: communityStats
  },
  'logs':{
    component: operationLog
  }
}

const activeComponent = computed(() => tabComponents[activeTab.value]?.component || null)
const isCreatedCommunity = computed(() => selectedCommunityOwnership.value === 'created')

const activeComponentProps = computed(() => {
  const baseProps = { communityId: selectedCommunityId.value }
  if (activeTab.value === 'intro') {
    baseProps.canEdit = isCreatedCommunity.value
  }
  const config = tabComponents[activeTab.value]
  if (!config || !config.props) return baseProps
  return { ...config.props(), ...baseProps }
})
const sidebarRef = ref(null)

provide('selectedCommunity', selectedCommunity)

const handleCreateCommunity = () => {
  isCreating.value = true
}

const handleSelectCommunity = (payload) => {
  selectedCommunity.value = payload
  selectedCommunityId.value = payload?.id || null
  selectedCommunityOwnership.value = payload?.sectionId || null
  isCreating.value = false
  activeTab.value = 'intro'
  nextTick(() => {
    document.querySelector('.main__content').scrollTo({
      top: 0,
    })
  })
}

const findMenuLabel = (key, items = tabs) => {
  for (const item of items) {
    if (item.key === key) {
      return item.label
    }
    if (item.children) {
      const match = findMenuLabel(key, item.children)
      if (match) {
        return match
      }
    }
  }
  return ''
}

const activeMenuLabel = computed(() => findMenuLabel(activeTab.value))

const handleFormCancel = () => {
  isCreating.value = false
}

const editInitialData = ref(null)

const handleFormSubmit = (payload) => {
  isCreating.value = false
  editInitialData.value = null
  sidebarRef.value?.refreshCreatedCommunities?.()
  if (payload?.id) {
    handleSelectCommunity({ id: payload.id, sectionId: 'created' })
  }
}

const handleEditRequest = (community) => {
  editInitialData.value = community || {}
  isCreating.value = true
}

</script>

<template>
  <div class="manage-page">
    <communitySidebar
      ref="sidebarRef"
      @create="handleCreateCommunity"
      @select="handleSelectCommunity"
    />
    <main class="main">
      <div v-if="isCreating" class="main__form">
        <communityForm
          :mode="editInitialData?.id ? 'edit' : 'create'"
          :initial-data="editInitialData"
          @cancel="handleFormCancel"
          @submit="handleFormSubmit"
        />
      </div>
      <div v-else class="main__body">
        <managementTabs v-model="activeTab" :tabs="tabs" class="main__menu" />
        <section class="main__content">
          <component
            v-if="activeComponent"
            :is="activeComponent"
            v-bind="activeComponentProps"
            @edit="handleEditRequest"
            @refresh="sidebarRef?.refreshAllCommunities?.()"
          />
          <div v-else class="placeholder">
            <p>模块 {{ activeMenuLabel || activeTab }} 设计中</p>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.manage-page {
  display: flex;
  min-height: 100vh;
  background: #f2f4f7;
  font-family: 'PingFang SC', 'Helvetica Neue', Helvetica, Arial, sans-serif;
}

.main {
  flex: 1;
  background: #fff;
  max-height: 100vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.main__body {
  display: flex;
  align-items: flex-start;
  flex: 1;
}

.main__form {
  margin-top: 8px;
}

.main__menu {
  width: 220px;
  flex-shrink: 0;
}

.main__content {
  flex: 1;
  margin-top: 0;
  padding: 16px;
  height: 100vh;
  overflow: auto;
}

.placeholder {
  padding: 60px;
  text-align: center;
  color: #8a8fa3;
  border: 1px dashed #e0e4ef;
  border-radius: 16px;
  background: #f7f8fa;
}
</style>

