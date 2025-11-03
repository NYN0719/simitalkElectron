<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCommunityGroupList, communityRecommend, getCommunityUserList } from '@/api/home'
import { isMobile } from '@/utils/isMobile'
import { useI18n } from 'vue-i18n'
import { BASE_OSS_URL } from '@/config'
const { t } = useI18n()

const route = useRoute()
const router = useRouter()
const goDownload = () => {
    // if (isMobile()) {
    //     router.push('/appdownload')
    // } else {
    //     window.open('http://simitalk.top/appdownload/ios', '_blank');
    // }
    window.open('http://simitalk.top/appdownload?communityId', '_blank');
}
// 根据路由参数确定页面类型
const pageType = ref(route.params.type || 'member')

// 群组数据存储
const groupList = ref([])
// VIP数据存储
const vipList = ref([])
// 成员数据存储
const memberList = ref([])
const loading = ref(false)
// 分页相关状态
const currentPage = ref(1)
const hasNextPage = ref(false)
const isLoadingMore = ref(false)

// 群组分页状态
const groupCurrentPage = ref(1)
const groupHasNextPage = ref(false)
const isLoadingMoreGroups = ref(false)

// VIP分页状态
const vipCurrentPage = ref(1)
const vipHasNextPage = ref(false)
const isLoadingMoreVips = ref(false)

// 根据页面类型显示不同的标题
const pageTitle = computed(() => {
  switch (pageType.value) {
    case 'member':
      return t('communityGroup.member')
    case 'group':
      return t('communityGroup.title')
    case 'vip':
      return t('communityGroup.vipTitle')
    default:
      return '社区成员'
  }
})

// 获取社区群组列表
const fetchGroupList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMoreGroups.value = true
    } else {
      loading.value = true
      groupCurrentPage.value = 1
      groupList.value = []
    }
    
    const params = {
      pageNum: groupCurrentPage.value,
      pageSize: 20
    }
    const response = await getCommunityGroupList(params)
    
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      const newGroups = response.data.content.data.list.map(item => ({
        id: item.id,
        groupName: item.groupName,
        groupHeadUrl: item.groupHeadUrl.replace(item.groupHeadUrl.split('/n')[0], BASE_OSS_URL),
        groupIntroduction: item.groupIntroduction,
        groupPk: item.groupPk,
        authType: item.authType,
        userGroupState: item.userGroupState,
        groupState: item.groupState
      }))
      
      if (isLoadMore) {
        groupList.value = [...groupList.value, ...newGroups]
      } else {
        groupList.value = newGroups
      }
      
      // 更新分页状态
      const pageInfo = response.data.content.data
      groupHasNextPage.value = pageInfo.hasNextPage
      
    }
  } catch (error) {
    console.error('获取社区群组列表失败:', error)
  } finally {
    loading.value = false
    isLoadingMoreGroups.value = false
  }
}

// 获取社区大V列表
const fetchVipList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMoreVips.value = true
    } else {
      loading.value = true
      vipCurrentPage.value = 1
      vipList.value = []
    }
    
    const params = {
      page: vipCurrentPage.value,
      size: 20
    }
    const response = await communityRecommend(params)
    
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      const newVips = response.data.content.data.list.map(item => ({
        id: item.id || item.userId,
        userNick: item.userNick,
        cid: item.cid,
        userHeadUrl: item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL),
        userSign: item.userSign,
        fansCount: item.fansCount,
        attentionCount: item.attentionCount,
        blogsCount: item.blogsCount
      }))
      
      if (isLoadMore) {
        vipList.value = [...vipList.value, ...newVips]
      } else {
        vipList.value = newVips
      }
      
      // 更新分页状态
      const pageInfo = response.data.content.data
      vipHasNextPage.value = pageInfo.hasNextPage
      
    
    }
  } catch (error) {
    console.error('获取社区大V列表失败:', error)
  } finally {
    loading.value = false
    isLoadingMoreVips.value = false
  }
}

// 获取社区成员列表
const fetchMemberList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMore.value = true
    } else {
      loading.value = true
      currentPage.value = 1
      memberList.value = []
    }
    
    const params = {
      page: currentPage.value,
      size: 20
    }
    const response = await getCommunityUserList(params)
    
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      const newMembers = response.data.content.data.list.map(item => ({
        id: item.id,
        userNick: item.userNick,
        cid: item.cid,
        userHeadUrl: item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL),
      }))
      
      if (isLoadMore) {
        memberList.value = [...memberList.value, ...newMembers]
      } else {
        memberList.value = newMembers
      }
      
      // 更新分页状态
      const pageInfo = response.data.content.data
      hasNextPage.value = pageInfo.hasNextPage
      
    }
  } catch (error) {
    console.error('获取社区成员列表失败:', error)
  } finally {
    loading.value = false
    isLoadingMore.value = false
  }
}

// 滚动按钮功能
const showScrollButtons = ref(false)
const showTopButton = ref(false)
const showDownButton = ref(false)

// 滚动加载更多
const handleScroll = () => {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop
  const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight
  const clientHeight = document.documentElement.clientHeight || window.innerHeight
  
  // 处理滚动按钮显示/隐藏
  // TOP按钮：滚动超过60px时显示
  showTopButton.value = scrollTop > 60
  
  // 向下按钮：在页面顶部显示，距离底部100px时隐藏
  showDownButton.value = scrollTop + clientHeight < scrollHeight - 100
  
  // 只有当至少有一个按钮需要显示时才显示按钮组
  showScrollButtons.value = showTopButton.value || showDownButton.value
  
  // 当滚动到距离底部100px时开始加载
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    if (pageType.value === 'member' && !isLoadingMore.value && hasNextPage.value) {
      currentPage.value += 1
      fetchMemberList(true)
    } else if (pageType.value === 'group' && !isLoadingMoreGroups.value && groupHasNextPage.value) {
      groupCurrentPage.value += 1
      fetchGroupList(true)
    } else if (pageType.value === 'vip' && !isLoadingMoreVips.value && vipHasNextPage.value) {
      vipCurrentPage.value += 1
      fetchVipList(true)
    }
  }
}

// 回到顶部
const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

// 向下滚动一页
const scrollDown = () => {
  const windowHeight = window.innerHeight
  const currentScroll = window.scrollY || document.documentElement.scrollTop
  window.scrollTo({
    top: currentScroll + windowHeight,
    behavior: 'smooth'
  })
}

// 返回上一页
const goBack = () => {
  router.go(-1)
}

// 监听路由变化
onMounted(() => {
  if (route.params.type) {
    pageType.value = route.params.type
  }
  
  // 根据类型请求对应接口
  if (pageType.value === 'group') {
    fetchGroupList()
  } else if (pageType.value === 'vip') {
    fetchVipList()
  } else if (pageType.value === 'member') {
    fetchMemberList()
  }
  
  // 为所有类型添加滚动监听
  window.addEventListener('scroll', handleScroll)
  
  // 初始化滚动按钮状态
  setTimeout(() => {
    handleScroll() // 使用现有的handleScroll函数来初始化按钮状态
  }, 100) // 稍微延迟确保页面内容已加载
})

// 组件卸载时清理滚动监听
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
<div class="box">
    <div class="content">
        <div class="back-title">
          
                <img src="@/assets/images/back.png" class="back-img" @click="goBack">

            <div class="title">
                {{ pageTitle }}
            </div>
        </div>
        <div class="list">
            <!-- 群组类型显示 -->
            <div class="item" v-if="pageType === 'group'" v-for="(group, index) in groupList" :key="group.id">
                <div class="people-info" @click="goDownload">
                    <img v-lazy="group.groupHeadUrl || '@/assets/images/Twitter.png'" class="avatar">
                    <div class="name-cid">
                        <div class="name">
                            {{ group.groupName }}
                        </div>
                        <div class="cid" v-if="group.groupIntroduction">
                            {{ group.groupIntroduction }}
                        </div>
                    </div>
                </div>
                <div class="follow" @click="goDownload">
                    {{ t('communityGroup.join') }}
                </div>
            </div>
            
            <!-- VIP类型显示 -->
            <div class="item" v-else-if="pageType === 'vip'" v-for="(vip, index) in vipList" :key="vip.id">
                <div class="people-info" @click="goDownload">
                    <img v-lazy="vip.userHeadUrl || '@/assets/images/Twitter.png'" class="avatar">
                    <div class="name-cid">
                        <div class="name">
                            {{ vip.userNick }}
                        </div>
                        <div class="cid">
                            ID:{{ vip.cid }}
                        </div>
                    </div>
                </div>
                <div class="follow" @click="goDownload">
                    {{ t('communityGroup.follow') }}
                </div>
            </div>
            
            <!-- 成员类型显示 -->
            <div class="item" v-else-if="pageType === 'member'" v-for="(member, index) in memberList" :key="member.id">
                <div class="people-info"  @click="goDownload">
                    <img v-lazy="member.userHeadUrl || '@/assets/images/Twitter.png'" class="avatar">
                    <div class="name-cid">
                        <div class="name">
                            {{ member.userNick }}
                        </div>
                        <div class="cid">
                            ID:{{ member.cid }}
                        </div>
                    </div>
                </div>
                <div class="follow" @click="goDownload">
                    {{ t('communityGroup.follow') }}
                </div>
            </div>         
            <!-- 加载状态显示 -->
            <div v-if="loading && (pageType === 'group' || pageType === 'vip' || pageType === 'member')" class="loading-item">
                {{ t('communityGroup.loading') }}
            </div>
            
            <!-- 无数据时显示 -->
            <div v-if="!loading && pageType === 'group' && groupList.length === 0" class="empty-item">
              {{ t('communityGroup.empty') }}
            </div>
            <div v-if="!loading && pageType === 'vip' && vipList.length === 0" class="empty-item">
                {{t('communityGroup.noVipdata')}}
            </div>
            <div v-if="!loading && pageType === 'member' && memberList.length === 0" class="empty-item">
               {{ t('communityGroup.noMemberdata') }}
            </div>
            
            <!-- 加载更多提示 -->
            <div v-if="pageType === 'member' && isLoadingMore" class="loading-more-item">
                {{ t('communityGroup.loadingMore') }}
            </div>
            <div v-if="pageType === 'group' && isLoadingMoreGroups" class="loading-more-item">
               {{ t('communityGroup.loadingMore') }}
            </div>
            <div v-if="pageType === 'vip' && isLoadingMoreVips" class="loading-more-item">
                {{ t('communityGroup.loadingMore') }}
            </div>
            
            <!-- 没有更多数据提示 -->
            <div v-if="pageType === 'member' && !loading && !hasNextPage && memberList.length > 0" class="no-more-item">
              {{ t('communityGroup.nodata') }}
            </div>
            <div v-if="pageType === 'group' && !loading && !groupHasNextPage && groupList.length > 0" class="no-more-item">
              {{ t('communityGroup.nodata') }}
            </div>
            <div v-if="pageType === 'vip' && !loading && !vipHasNextPage && vipList.length > 0" class="no-more-item">
              {{ t('communityGroup.nodata') }}
            </div>
        </div>
    </div>
    
    <!-- 滚动按钮 -->
    <transition name="fade">
        <div v-if="showScrollButtons" class="scroll-buttons">
            <div v-if="showTopButton" class="scroll-btn top-btn" @click="scrollToTop">
                <img src="@/assets/images/upPage.png" class="top-btn-img">
            </div>
            <div v-if="showDownButton" class="scroll-btn down-btn" @click="scrollDown">
                <img src="@/assets/images/nextPage.png" class="top-btn-img">
            </div>
        </div>
    </transition>
</div>
</template>

<style scoped>

.box{
    width: 100%;
    min-height: 100vh;
    background: #F6F6F6;
}
.content{
    max-width: 768px;
    background: #FFF;
    margin: 0 auto;
    min-height: 100vh;
    padding-bottom: 20px;
}
.back-title{
    width: 95%;
    margin: 0 auto;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: flex-start;
}
.back{
    cursor: pointer;
}

.back-img{
    width: 14px;
    height: 14px;
    margin-right: 5px;
}
.title{
    color: #000;
    font-family: "PingFang SC";
    font-size: 18px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 0.96px;
   
}
.list{
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    width: 95%;
    margin: 0 auto;
    margin-top: 20px;
    gap: 15px;
}
.item{ 
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
}
.avatar{
    width: 48px;
    height: 48px;
    border-radius: 10px;
}
.people-info{
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    flex: 1;
    min-width: 0;
}
.name{
    color: #000;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 0.96px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 200px;
}
.cid{
    color: #737373;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    letter-spacing: 0.8px;
    margin-top: 2px;
}
.follow{
    border-radius: 56px;
    background: #3D8AF5;

    color: #FFF;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 1.08px;
    padding: 6px 12px;
    cursor: pointer;
}

.loading-item, .empty-item, .loading-more-item, .no-more-item {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    padding: 20px;
    color: #999;
    font-family: "PingFang SC";
    font-size: 14px;
}

.loading-more-item {
    color: #3D8AF5;
}

.no-more-item {
    color: #ccc;
}

/* 滚动按钮样式 */
.scroll-buttons {
    position: fixed;
    right: 20px;
    bottom: 50px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    z-index: 999;
}

.scroll-btn {
    width: 40px;
    height: 40px;
    background: #fff;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #3D8AF5;
    box-shadow: 0px 4px 12.3px rgba(0, 0, 0, 0.25);
    transition: all 0.3s ease;
}

.scroll-btn:active {
    transform: scale(0.95);
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}

.top-btn-img {
    width: 24px;
    height: 24px;
}
</style>