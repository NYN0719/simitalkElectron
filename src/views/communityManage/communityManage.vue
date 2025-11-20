<script setup>
import { computed, reactive, ref } from 'vue'

import communitySidebar from '@/components/communityManage/communitySidebar.vue'
import managementTabs from '@/components/communityManage/managementTabs.vue'
import communityForm from '@/components/communityManage/communityForm.vue'
import communityIntro from '@/components/communityManage/communityIntro.vue'
import memberList from '@/components/communityManage/memberList.vue'
import groupBindingApplication from '@/components/communityManage/groupBindingApplication.vue'

const sidebarSections = ref([
  {
    id: 'created',
    title: '我创建的',
    count: 1,
    items: [
      { id: 'simitalka', name: 'SimiTalk社区', memberCount: '10.5万' }
    ]
  },
  {
    id: 'managed',
    title: '我管理的(3)',
    count: 3,
    items: [
      { id: 'chainless', name: '无链社区', memberCount: '10.5万' },
      { id: 'ancient', name: '古董币', memberCount: '10.5万' },
      { id: 'ai', name: 'Ai社区', memberCount: '10.5万' }
    ]
  }
])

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
  {
    key: 'groups',
    label: '社区群管理',
    children: [
      { key: 'groups-super', label: '超级群管理' },
      { key: 'groups-unbind', label: '群聊解绑' }
    ]
  },
  { key: 'stats', label: '社区数据管理' },
  { key: 'logs', label: '操作日志' }
]

const selectedCommunity = ref(sidebarSections.value[0]?.items[0] || null)
const activeTab = ref('members')
const isCreating = ref(false)

const communityDetails = reactive({
  simitalka: {
    avatar: '',
    name: 'SimiTalk社区',
    description: '这是一个专注于 Web3 社区运营的示例描述，支持成员共创。',
    siteLogo: '',
    website: 'https://simitalk.example.com',
    status: 'published'
  },
  chainless: {
    avatar: '',
    name: '无链社区',
    description: '无链社区聚焦于去中心化应用和隐私计算方向的讨论。',
    siteLogo: '',
    website: 'https://chainless.example.com',
    status: 'draft'
  },
  ancient: {
    avatar: '',
    name: '古董币',
    description: '古董币社区致力于分享早期区块链项目与收藏品相关资讯。',
    siteLogo: '',
    website: 'https://ancient.example.com',
    status: 'published'
  },
  ai: {
    avatar: '',
    name: 'Ai社区',
    description: 'AI 社区围绕大模型、AIGC 与链上数据智能化运营展开交流。',
    siteLogo: '',
    website: 'https://ai.example.com',
    status: 'published'
  }
})

const selectedCommunityDetail = computed(() => {
  const selectedId = selectedCommunity.value?.id
  if (!selectedId) {
    return {
      avatar: '',
      name: '',
      description: '',
      siteLogo: '',
      website: '',
      status: 'draft'
    }
  }
  return communityDetails[selectedId] || {
    avatar: '',
    name: selectedCommunity.value?.name || '',
    description: '',
    siteLogo: '',
    website: '',
    status: 'draft'
  }
})

const allMembers = ref([
  { id: '1234hdkhg', name: 'MAO', avatar: '', role: 'admin' },
  { id: '2234hdkhg', name: 'MAO', avatar: '', role: 'admin' },
  { id: '3234hdkhg', name: 'MAO', avatar: '', role: 'admin' },
  { id: '4234hdkhg', name: 'MAO', avatar: '', role: 'admin' },
  { id: '5234hdkhg', name: 'MAO', avatar: '', role: 'member' },
  { id: '6234hdkhg', name: 'MAO', avatar: '', role: 'vip' },
  { id: '7234hdkhg', name: 'MAO', avatar: '', role: 'member' }
])

const searchKeyword = ref('')
const filterRole = ref('all')

const filteredMembers = computed(() => {
  let result = allMembers.value

  // 搜索筛选
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(
      (member) =>
        member.name.toLowerCase().includes(keyword) ||
        member.id.toLowerCase().includes(keyword)
    )
  }

  // 角色筛选
  if (filterRole.value !== 'all') {
    const roleMap = {
      blacklist: 'blacklist',
      vip: 'vip',
      admin: 'admin'
    }
    const targetRole = roleMap[filterRole.value]
    if (targetRole) {
      result = result.filter((member) => member.role === targetRole)
    }
  }

  return result
})

const handleMemberSearch = (keyword) => {
  searchKeyword.value = keyword
}

const handleMemberFilter = (role) => {
  filterRole.value = role
}

const handleMemberAction = ({ action, member }) => {
  console.log('Member action:', action, member)
  // TODO: 实现具体的操作逻辑
}

const bindingApplications = ref([
  { id: '1234hdkhg', groupName: '无链群', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '1234hdkhg', groupName: '私米群', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '1234hdkhg', groupName: '逛吃', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '1234hdkhg', groupName: 'MAO', owner: 'MAO', applyTime: '2025/11/13 16:03' },
  { id: '1234hdkhg', groupName: 'MAO', owner: 'MAO', applyTime: '2025/11/13 16:03' }
])

const handleBindingAction = ({ action, application }) => {
  console.log('Binding action:', action, application)
  // TODO: 实现具体的操作逻辑
}
const handleCreateCommunity = () => {
  isCreating.value = true
}

const handleSelectCommunity = (community) => {
  selectedCommunity.value = community
  isCreating.value = false
  // TODO: fetch data by community id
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

const handleFormSubmit = (payload) => {
  console.log('form submit', payload)
  isCreating.value = false
  // TODO: 调用创建社区 API
}

</script>

<template>
  <div class="manage-page">
    <communitySidebar
      :sections="sidebarSections"
      :selected-community-id="selectedCommunity?.id"
      @create="handleCreateCommunity"
      @select="handleSelectCommunity"
    />
    <main class="main">
      <!-- <header class="main__header" v-if="!isCreating">
        <div class="main__title-group">
          <h1>{{ isCreating ? '创建社区' : selectedCommunity?.name || '社区管理' }}</h1>
          <p v-if="!isCreating">{{ selectedCommunity?.memberCount }} 成员</p>
        </div>
      </header> -->
      <div v-if="isCreating" class="main__form">
        <communityForm mode="create" @cancel="handleFormCancel" @submit="handleFormSubmit" />
      </div>
      <div v-else class="main__body">
        <managementTabs v-model="activeTab" :tabs="tabs" class="main__menu" />
        <section class="main__content">
          <template v-if="activeTab === 'intro'">
            <communityIntro :community-data="selectedCommunityDetail" />
          </template>
          <template v-else-if="activeTab === 'members'">
            <memberList
              :members="filteredMembers"
              @search="handleMemberSearch"
              @filter="handleMemberFilter"
              @action="handleMemberAction"
            />
          </template>
          <template v-else-if="activeTab === 'review-bind'">
            <groupBindingApplication
              :applications="bindingApplications"
              @action="handleBindingAction"
            />
          </template>
          <template v-else>
            <div class="placeholder">
              <p>模块 {{ activeMenuLabel || activeTab }} 设计中</p>
            </div>
          </template>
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

.main__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.main__title-group h1 {
  margin: 0;
  font-size: 22px;
  color: #1b1d29;
}

.main__title-group p {
  margin: 4px 0 0;
  color: #8a8fa3;
  font-size: 13px;
}

.main__content {
  flex: 1;
  margin-top: 0;
  padding: 16px;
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

