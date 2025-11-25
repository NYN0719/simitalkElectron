<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import headerNav from '@/components/common/headerNav.vue'
import { Search } from '@element-plus/icons-vue'
import { getFrounpList } from '@/api/home'

const router = useRouter()
const route = useRoute()
const searchInput = ref('')
const groupData = ref([])

// 判断是否从发布页面进入（选择模式）
const isSelectMode = computed(() => route.query.from === 'release')

// 获取群组列表
const getGrounpList = async () => {
  try {
    const res = await getFrounpList({
      userId: localStorage.getItem('userId') 
    })
    if (res.status == '200' && res.data.content.data) {
      groupData.value = res.data.content.data
    }
  } catch (error) {
    console.error('获取群组列表失败:', error)
  }
}

// 群组分类配置
const groupSections = [
  { title: 'isMaster', label: '我为群主的群' },
  { title: 'isDeputyMaster', label: '我参与管理的群' },
  { title: 'isUser', label: '我已加入的群组' }
]

// 获取所有分类的群组数据（带搜索过滤）
const filteredGroupSections = computed(() => {
  return groupSections.map(section => {
    const sectionData = groupData.value.find(item => item.title === section.title)
    let groups = sectionData?.data || []
    
    // 搜索过滤
    if (searchInput.value) {
      groups = groups.filter(group => 
        group.groupName.toLowerCase().includes(searchInput.value.toLowerCase())
      )
    }
    
    return {
      ...section,
      groups,
      count: groups.length
    }
  }).filter(section => section.count > 0) // 只显示有数据的分类
})

// 判断是否有任何群组
const hasAnyGroups = computed(() => {
  return filteredGroupSections.value.length > 0
})

// 选择群组
const handleSelectGroup = (group) => {
  if (isSelectMode.value) {
    // 将选中的群组存储到 localStorage
    localStorage.setItem('selectedGroup', JSON.stringify(group))
    // 返回到发布页面
    router.push('/releaseArticle')
  }
}

onMounted(() => {
  getGrounpList()
})
</script>

<template>
  <div class="group-list-page">
    <!-- Header -->
    <headerNav title="群组列表" />

    <!-- Search -->
    <div class="search-container">
      <el-input
        v-model="searchInput"
        size="large"
        placeholder="请输入群组名称"
        :prefix-icon="Search"
        clearable
      />
    </div>

    <!-- Group Sections -->
    <div 
      v-for="section in filteredGroupSections" 
      :key="section.title" 
      class="group-section"
    >
      <div class="section-header">{{ section.label }} ({{ section.count }})</div>
      <div class="group-list">
        <div 
          v-for="item in section.groups" 
          :key="item.id" 
          class="group-item"
          :class="{ 'selectable': isSelectMode }"
          @click="handleSelectGroup(item)"
        >
          <div class="group-avatar">
            <img :src="item.groupHeadUrl" alt="" class="avatar-img" />
          </div>
          <div class="group-info">
            <div class="group-name">{{ item.groupName }}</div>
          </div>
          <div v-if="isSelectMode" class="select-arrow">›</div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div class="empty-state" v-if="!hasAnyGroups">
      <div class="empty-text">{{ searchInput ? '未找到相关群组' : '暂无群组' }}</div>
    </div>
  </div>
</template>

<style scoped>
.group-list-page {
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
}

.back-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  cursor: pointer;
}

.back-icon {
  width: 10px;
  height: 18px;
}

.title {
  font-size: 17px;
  font-weight: 600;
  color: #000;
}

.placeholder {
  width: 24px;
}

.search-container {
  padding: 16px;
  background: #fff;
}

.search-container :deep(.el-input__wrapper) {
  background: #F5F5F5;
  box-shadow: none;
}

.search-container :deep(.el-input__prefix-inner) {
  font-size: 20px;
}

.search-box {
  display: flex;
  align-items: center;
  background: #F5F5F5;
  border-radius: 8px;
  padding: 12px;
  gap: 8px;
}

.search-icon {
  width: 16px;
  height: 16px;
  opacity: 0.5;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 14px;
  color: #333;
}

.search-input::placeholder {
  color: #999;
}

/* .group-section {
  margin-top: 12px;
} */

.section-header {
  padding:16px;
  font-size: 16px;
  color: #000;
  font-weight: 600;
  background: #F5F5F5;
}

.group-list {
  padding: 0 16px;
}

.group-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #F0F0F0;
  transition: background 0.3s;
}

.group-item:last-child {
  border-bottom: none;
}

.group-item.selectable {
  cursor: pointer;
}

.group-item.selectable:hover {
  background: #f5f5f5;
}

.group-item.selectable:active {
  background: #ebebeb;
}

.group-avatar {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: #eee;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.group-info {
  flex: 1;
  min-width: 0;
}

.group-name {
  font-size: 16px;
  color: #000;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 4px;
}

.group-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #999;
}

.group-code {
  color: #666;
}

.group-members {
  color: #999;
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

.select-arrow {
  font-size: 24px;
  color: #999;
  margin-left: auto;
}
</style>
