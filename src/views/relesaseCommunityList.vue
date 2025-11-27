<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import { getJoinCommunity } from '@/api/home'
import AuthUserName from '@/components/common/AuthUserName.vue'
import { useAuthProvider } from '@/composables/useAuth'
const { fetchAuthList } = useAuthProvider()
const router = useRouter()
const route = useRoute()
const searchInput = ref('')
const communityList = ref([])
const selectedCommunityId = ref(null)

// 判断是否从发布页面进入（选择模式）
const isSelectMode = computed(() => route.query.from === 'release')

// 获取社区列表
const getCommunityList = async () => {
  try {
    const res = await getJoinCommunity({
      pageNum: 1,
      pageSize: 1000,
      userId: localStorage.getItem('userId')
    })
    if (res.status == '200' && res.data.content.data) {
      communityList.value = res.data.content.data.list || []
    }
  } catch (error) {
    console.error('获取社区列表失败:', error)
  }
}

// 搜索过滤
const filteredCommunityList = computed(() => {
  if (!searchInput.value) return communityList.value
  return communityList.value.filter(community => 
    community.name.toLowerCase().includes(searchInput.value.toLowerCase()) ||
    community.userNick.toLowerCase().includes(searchInput.value.toLowerCase())
  )
})

// 判断是否有社区
const hasCommunities = computed(() => {
  return filteredCommunityList.value.length > 0
})

// 选择社区
const handleSelectCommunity = (community) => {
  if (isSelectMode.value) {
    
    // 如果点击的是已选中的社区，则取消选中（使用宽松相等避免类型问题）
    if (selectedCommunityId.value == community.id) {
      selectedCommunityId.value = null
      // 清除 localStorage 中的社区数据
      localStorage.removeItem('selectedCommunity')
    } else {
      // 选中新的社区
      selectedCommunityId.value = community.id
      // 将选中的社区存储到 localStorage
      localStorage.setItem('selectedCommunity', JSON.stringify(community))
    }
    // 不立即返回，等待用户点击完成按钮
  }
}

// 判断社区是否被选中
const isCommunitySelected = (communityId) => {
  return selectedCommunityId.value == communityId
}

// 处理头部按钮点击
const handleHeaderAction = () => {
  // 返回到发布页面，带上标识表示从社区列表返回
  router.push({
    path: '/releaseArticle',
    query: { from: 'relesaseCommunityList' }
  })
}


onMounted(() => {
  fetchAuthList()
  getCommunityList()
  // 如果是选择模式，从 localStorage 恢复已选中的社区
  if (isSelectMode.value) {
    try {
      const savedCommunity = localStorage.getItem('selectedCommunity')
      if (savedCommunity) {
        const community = JSON.parse(savedCommunity)
        if (community && community.id) {
          selectedCommunityId.value = community.id
          console.log('恢复选中社区ID:', community.id)
        }
      }
    } catch (error) {
      console.error('恢复选中社区失败:', error)
      // 清除无效的数据
      localStorage.removeItem('selectedCommunity')
    }
  }
})
</script>

<template>
  <div class="community-list-page">
    <!-- Header -->
     <headerNav title="社区列表">
      <template #right>
        <button class="header-action-btn" @click="handleHeaderAction">
          完成
        </button>
      </template>
     </headerNav>
    <!-- Search -->
    <div class="search-container">
      <el-input
        v-model="searchInput"
        size="large"
        placeholder="搜索"
        :prefix-icon="Search"
        clearable
      />
    </div>
    <!-- Community List -->
    <div class="community-list" v-if="hasCommunities">
      <div 
        v-for="community in filteredCommunityList" 
        :key="community.id" 
        class="community-item"
        :class="{ 'selectable': isSelectMode, 'selected': isCommunitySelected(community.id) }"
        @click="handleSelectCommunity(community)"
      >
        <div class="community-avatar">
          <img :src="community.headUrl" alt="" class="avatar-img" />
          <!-- <img v-if="community.officialMark === 1" src="@/assets/images/official-badge.png" class="official-badge" /> -->
        </div>
        <div class="community-info">
          <div class="community-name">
            <AuthUserName 
              :userNick="community.name" 
              :userId="community.id"
              :authType="'community'"
              size="small"
              />
            <!-- <img v-if="community.officialMark === 1" src="@/assets/images/verified-icon.png" class="verified-icon" /> -->
          </div>
          <div class="community-master">社区主：{{ community.userNick }}</div>
        </div>
        <span v-if="isCommunitySelected(community.id)" class="check-icon">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="12" fill="#3D8AF5"/>
            <path d="M7 12L10.5 15.5L17 9" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </div>
    </div>

    <!-- Empty State -->
    <div class="empty-state" v-if="!hasCommunities">
      <div class="empty-text">{{ searchInput ? '未找到相关社区' : '暂无加入的社区' }}</div>
    </div>
  </div>
</template>

<style scoped>
.community-list-page {
  min-height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid #f0f0f0;
}

.back-icon {
  width: 24px;
  height: 24px;
  cursor: pointer;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #000;
}

.complete-btn {
  padding: 6px 16px;
  background: #3d8af5;
  color: #fff;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
}

.placeholder {
  width: 60px;
}

.search-container {
  padding: 16px;
  background: #fff;
}

.search-container :deep(.el-input__wrapper) {
  background: #F5F5F5;
  box-shadow: none;
  border-radius: 8px;
}

.search-container :deep(.el-input__prefix-inner) {
  font-size: 18px;
}

.community-list {
  flex: 1;
}

.community-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid #F0F0F0;
  transition: background 0.3s;
}

.community-item:last-child {
  border-bottom: none;
}

.community-item.selectable {
  cursor: pointer;
}

.community-item.selectable:hover {
  background: #f5f5f5;
}

.community-item.selectable:active {
  background: #ebebeb;
}

.community-item.selected {
  background: #f0f7ff;
}

.community-avatar {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: #eee;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.official-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
}

.community-info {
  flex: 1;
  min-width: 0;
}

.community-name {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 16px;
  color: #000;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 6px;
}

.verified-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.check-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin-left: auto;
}

.check-icon svg {
  width: 100%;
  height: 100%;
}

.community-master {
  font-size: 13px;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

.empty-text {
  font-size: 14px;
  color: #999;
}

.header-action-btn {
  padding: 6px 16px;
  background: #3d8af5;
  color: #fff;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.3s;
}

.header-action-btn:hover {
  background: #2d7ae5;
}

.header-action-btn:active {
  background: #1d6ad5;
}
:deep(.group-auth .name){
  flex: none !important;
  font-size: 16px;
}
</style>
