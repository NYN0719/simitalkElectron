<template>
  <div class="page">
    <div class="header">
      <img src="@/assets/images/back.png" class="back-icon" @click="goBack" />
      <div class="title">社区管理</div>
      <div class="placeholder"></div>
    </div>

    <div class="tabs">
      <div 
        v-for="tab in tabs" 
        :key="tab.value"
        class="tab-item"
        :class="{ 'active': activeTab === tab.value }"
        @click="activeTabFn(tab)"
      >
        {{ tab.label }}
      </div>
    </div>

    <div class="list">
      <!-- 加载中 -->
      <div v-if="isLoading" class="loading">
        <div class="loading-spinner"></div>
        <span>加载中...</span>
      </div>
      
      <!-- 列表 -->
      <template v-else>
        <div 
          v-for="item in arrList" 
          :key="item.id"
          class="card"
          @click="handleCardClick(item)"
        >
          <div class="card-top">
            <img :src="item.headUrl" class="avatar" />
            <div class="info">
              <div class="name">
                <AuthUserName 
                  :userNick="item.name" 
                  :userId="item.id"
                  :authType="'community'"
                  size="small"
                  />
              </div>
              <div class="members">
                <img 
                  v-for="(img, idx) in item.userHeadUrlList" 
                  :key="idx"
                  :src="img" 
                  class="member-avatar"
                />
                <span class="count">{{ item.currentNum }} 成员</span>
              </div>
            </div>
            <img src="@/assets/images/card-menu.png" class="menu-icon" @click.stop="handleMenuClick(item)" />
          </div>
          
          <div class="JoinTag" v-if="item.isMaster == 0 && item.joinState && !activeTab">已加入</div>
          <div class="freezeTag" v-if="item.communityStatus == 2 && (!activeTab || activeTab == 3)">已冻结</div>
          <div class="createTag" v-if="item.isMaster == 1 && !activeTab">我创建</div>
          <div class="desc">{{ item.introduction }}</div>
        </div>
        
        <!-- 加载更多 -->
        <div v-if="isLoadingMore" class="load-more">
          <div class="loading-spinner"></div>
          <span>加载更多...</span>
        </div>
        
        <!-- 没有更多 -->
        <div v-else-if="!hasMore && arrList.length > 0" class="no-more">
          没有更多了
        </div>
        
        <!-- 空状态 -->
        <div v-if="!isLoading && arrList.length === 0" class="empty">
          <img src="../assets/images/communiytEmpty.png" alt="">
          <div class="empty-text">暂无社区</div>
        </div>
      </template>
    </div>
  </div>

  <!-- 底部菜单 -->
  <bottomMenu
    v-model:visible="showMenu"
    :menuOptions="menuOptions"
    @select="handleMenuSelect"
  />
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAsyncData } from '@/api'
import AuthUserName from '@/components/common/AuthUserName.vue'
import { useAuthProvider } from '@/composables/useAuth'
const { fetchAuthList } = useAuthProvider()
import { replaceOssInList } from '@/utils/replaceOss'
import bottomMenu from '@/components/common/bottomMenu.vue'
import toast from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const router = useRouter()
const tabs = [
  { label: '全部', value: null },
  { label: '我创建的', value: 1 },
  { label: '我加入的', value: 2 },
  { label: '未加入的', value: 3}
]

const activeTab = ref(null)
const arrList = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const hasMore = ref(true)
const isLoading = ref(false)
const isLoadingMore = ref(false)

const activeTabFn = (tab) => {
  activeTab.value = tab.value
  currentPage.value = 1
  arrList.value = []
  hasMore.value = true
  getListArr(false)
}

const getListArr = async(isLoadMore = false) => {
  if (isLoading.value || isLoadingMore.value) return
  
  try {
    if (isLoadMore) {
      isLoadingMore.value = true
    } else {
      isLoading.value = true
    }

    const { data } = await useAsyncData('getMyManagenmentCommunity', {
      type: activeTab.value,
      page: currentPage.value,
      size: pageSize.value
    })
    
    if(data.resultCode == 200){
      let newList = data?.content?.data?.list || []
      // 先处理 OSS 链接
      newList = replaceOssInList(newList, ['headUrl', 'userHeadUrlList'])
      
      if (isLoadMore) {
        // 加载更多时追加数据
        arrList.value = [...arrList.value, ...newList]
      } else {
        // 首次加载时直接赋值
        arrList.value = newList
      }
      
      // 判断是否还有更多数据
      hasMore.value = newList.length === pageSize.value
    }
  } catch (error) {
    console.error('获取列表失败:', error)
    hasMore.value = false
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
  }
}

// 触底加载
const handleScroll = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
  const docHeight = document.documentElement.scrollHeight

  if (!isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) {
    currentPage.value++
    getListArr(true)
  }
}

// 菜单相关
const showMenu = ref(false)
const currentItem = ref(null)

// 根据社区状态动态生成菜单选项
const menuOptions = computed(() => {
  if (!currentItem.value) return []
  
  const item = currentItem.value
  
  // 如果社区被冻结
  if (item.status === 'frozen' || item.communityStatus == 2) {
    return []
  }
  
  // 如果是社区创建者（isMaster === 1），显示解散社区
  if (item.isMaster === 1) {
    return [{ label: '解散社区', value: 'dissolve' }]
  }
  
  // 如果是已加入的社区（joinState === 1）
  if (activeTab.value === 2 || item.joinState == 1) {
    return [{ label: '退出社区', value: 'exit' }]
  }
  
  // 如果是未加入的社区（joinState !== 1）
  if (activeTab.value === 3 || item.joinState !== 1) {
    return [{ label: '加入社区', value: 'join' }]
  }
  
  return []
})

// 点击菜单图标
const handleMenuClick = (item) => {
  currentItem.value = item
  
  // 如果社区被冻结，直接提示
  if (item.status === 'frozen' || item.communityStatus ==2) {
    toast('该社区已被冻结')
    return
  }
  
  showMenu.value = true
}

// 处理菜单选择
const handleMenuSelect = async (value) => {
  const itemId = currentItem.value.id
  
  if (value === 'dissolve') {
    // 解散社区 - 二次确认
    ElMessageBox.confirm('解散后社区将被永久删除，确定要解散该社区吗？', '解散社区', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    }).then(async () => {
      const res = await useAsyncData('deleteCommunity', {
        id: itemId
      })
      if(res.data.resultCode == 200){
        toast('解散社区成功')
        // 直接从列表中移除该项
        const index = arrList.value.findIndex(item => item.id === itemId)
        if (index !== -1) {
          arrList.value.splice(index, 1)
        }
      }else{
        toast('解散社区失败')
      }
    }).catch(() => {
      // 用户取消操作
    })
  } else if (value === 'exit') {
    // 退出社区 - 二次确认
    ElMessageBox.confirm('确定要退出该社区吗？', '退出社区', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    }).then(async () => {
      const res = await useAsyncData('quitCommunity', {
        id: itemId
      })
      if(res.data.resultCode == 200){
        toast('退出社区成功')
        const index = arrList.value.findIndex(item => item.id === itemId)
        if (index !== -1) {
          // 如果在"我加入的"标签页，直接移除该项
          if (activeTab.value === 2) {
            arrList.value.splice(index, 1)
          } else {
            // 否则更新加入状态为0（未加入）
            arrList.value[index].joinState = 0
            // 如果有成员数，减1
            if (arrList.value[index].currentNum > 0) {
              arrList.value[index].currentNum--
            }
          }
        }
      }else{
        toast('退出社区失败')
      }
    }).catch(() => {
      // 用户取消操作
    })
  } else if (value === 'join') {
    // 加入社区 - 直接执行，无需确认
    const res = await useAsyncData('joinCommunity', {
      id: itemId
    })
    if(res.data.resultCode == 200){
      toast('加入社区成功')
      const index = arrList.value.findIndex(item => item.id === itemId)
      if (index !== -1) {
        // 如果在"未加入的"标签页，直接移除该项
        if (activeTab.value === 3) {
          arrList.value.splice(index, 1)
        } else {
          // 否则更新加入状态为1（已加入）
          arrList.value[index].joinState = 1
          // 成员数加1
          arrList.value[index].currentNum++
        }
      }
    }else{
      toast('加入社区失败')
    }
  }
}

const goBack = () => router.back()
const handleCardClick = (item) => {
  router.push({
    name: 'communityHome',
    query: { communityId: item.id }
  }).then(() => {
    // 跳转后滚动到页面顶部
    window.scrollTo(0, 0)
  })
}
onMounted(() => {
  getListArr(false)
  fetchAuthList()
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.page { width: 100%; min-height: 100vh; background: #EDEDED; }
.header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #fff; position: sticky; top: 0; z-index: 11; }
.back-icon { width: 20px; height: 20px; cursor: pointer; }
.title { font-size: 17px; font-weight: 600; color: #1A1A1A; }
.placeholder { width: 20px; }
.tabs { display: flex;  padding: 16px 0 0; background: #fff; border-bottom: 1px solid #E5E5E5; position: sticky; top: 44px; z-index: 10; }
.tab-item {flex: 1; font-size: 15px; color: #333; padding-bottom: 14px; cursor: pointer; text-align: center; }
.tab-item.active { color: #3D8AF5; font-weight: 500; }

.list { padding: 12px 16px; display: flex; flex-direction: column; gap: 12px; }
.card { background: #fff; border-radius: 8px; padding: 16px; cursor: pointer;}
.card-top { display: flex; gap: 12px; margin-bottom: 12px; }
.avatar { width: 68px; height: 68px; border-radius: 16px; }
.info { flex: 1;display: flex;flex-direction: column;justify-content: center;padding: 0 0 5px; }
.name { font-size: 17px; font-weight: 500; color: #1A1A1A; margin-bottom: 6px; white-space: pre-wrap;line-height: 1.2;}
.members { display: flex; align-items: center; }
.member-avatar { width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid #fff; margin-left: -6px; }
.member-avatar:first-child { margin-left: 0; }
.count { font-size: 13px; color: #666; margin-left: 6px; }
.menu-icon { width: 24px; height: 24px; cursor: pointer; flex-shrink: 0; transform: rotate(90deg);margin-top: 10px; }
.menu-icon:hover { opacity: 1; }
.JoinTag { display: inline-block; padding: 10px 15px; background: rgba(241, 241, 241, 1); color: #000; font-size: 14px; border-radius: 18px; margin-bottom: 10px; }
.freezeTag { display: inline-block; padding:10px 15px; background:rgba(255, 245, 238, 1); color: rgba(249, 139, 103, 1); font-size: 14px; border-radius: 18px; margin-bottom: 10px; }
.createTag { display: inline-block; padding:10px 15px;background: rgba(236, 243, 255, 1);
 color: rgba(61, 138, 245, 1); font-size: 14px; border-radius: 18px; margin-bottom: 10px; }
.desc { font-size: 13px; color: #666; line-height: 1.5; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; text-overflow: ellipsis; word-break: break-word; }
.loading, .load-more { display: flex; align-items: center; justify-content: center; padding: 20px; gap: 10px; color: #666; }
.loading-spinner { width: 20px; height: 20px; border: 2px solid #f3f3f3; border-top: 2px solid #3D8AF5; border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
.no-more { text-align: center; padding: 20px; color: #999; font-size: 14px; }
.empty { text-align: center; padding: 60px 20px; color: #999; font-size: 14px;background-color: #fff;height: 82vh; }
:deep(.group-auth .name){
  flex: none !important;
  font-size: 16px;
}
</style>
