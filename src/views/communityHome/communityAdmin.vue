<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getUserInfo, getMyCommunity, getCommunityListNew } from '@/api/home'
import { getUserCenter } from '@/api/personalCenter'
import { BASE_OSS_URL } from '@/config'
import { getUrlParam } from '@/utils/getUrlParam'
import { useAuthProvider } from '@/composables/useAuth'
import UserProfileHeader from '@/components/personalCenter/userProfileHeader.vue'
import UserDynamics from '@/components/personalCenter/userDynamics.vue'
import ScrollButtons from '@/components/common/ScrollButtons.vue'
import headerNav from '@/components/common/headerNav.vue'
import AuthUserName from '@/components/common/AuthUserName.vue'
import useAction from '@/useHooks/useAction.js'
const { handleActionFollow } = useAction()  

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// 认证信息提供者
const { authList, loading: authLoading, error: authError, fetchAuthList } = useAuthProvider()

// 用户信息相关状态
const userInfo = ref(null)
const loading = ref(false)
// 动态列表数据（这里应该是单独的动态数据，不是userInfo）
const dynamicList = ref([])
// 我的社区数据
const myCommunityList = ref([])

// 分页相关状态
const pageNum = ref(1)
const pageSize = ref(10)
const hasMore = ref(true)
const isLoadingMore = ref(false)
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
const requestId = ref(0) // 请求ID，用于跟踪请求

// 筛选相关状态
const showFilter = ref(false)
const sortField = ref(1) // 1:最新,2:点赞,3:评论,4:收藏,5:观看时长,6:浏览量
const sortOptions = [
    { label: t('homeView.message.new'), value: 1 },
    { label: t('homeView.message.like'), value: 2 },
    { label: t('homeView.message.comment'), value: 3 },
    { label: t('homeView.message.collect'), value: 4 },
    { label: t('homeView.message.watch'), value: 5 },
    { label: t('homeView.message.views'), value: 6 },
]

// 计算当前排序标签
const currentSortLabel = computed(() => {
    const found = sortOptions.find(opt => opt.value === sortField.value)
    return found ? found.label : ''
})

// 计算社区数量
const communityCount = computed(() => {
  return myCommunityList.value.length
})
const communityId = computed(() => {
  return getUrlParam('communityId') || route.query.communityId || 1
})
// 处理弹窗显示
const handleShowDialog = () => {
    // 显示弹窗逻辑
}

// Toast 相关状态
const toastVisible = ref(false)
const toastMessage = ref('')

// 处理Toast显示
const handleShowToast = (message) => {
  // 保存当前滚动位置，防止显示 Toast 时触发滚动
  const scrollY = window.scrollY || document.documentElement.scrollTop
  
  toastMessage.value = message
  toastVisible.value = true
  
  // 使用 nextTick 确保 DOM 更新后再恢复滚动位置
  nextTick(() => {
    window.scrollTo(0, scrollY)
  })
  
  setTimeout(() => {
    toastVisible.value = false
  }, 2000)
}

// 跳转到详情页
const goToDetails = (item) => {
    // 传递帖子id
    router.push({ name: 'articledetail', params: { id: item.articleId } })
}

// 判断是否显示更多内容
const showMoreContent = (item) => {
  return item.contentPreview && item.content && item.contentPreview.length < item.content.length
}

// 处理排序
const handleSort = (option) => {
    sortField.value = option.value
    showFilter.value = false
    
    // 重置分页状态
    pageNum.value = 1
    hasMore.value = true
    dynamicList.value = []
    
    console.log('排序切换，重置分页到第一页')
    
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
    
    // 重新获取数据
    if (userInfo.value?.userId) {
        fetchCommunityList(userInfo.value.userId, false)
    }
}

// 复制到剪贴板功能
const copyToClipboard = async (text, type) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      // 降级方案 - 防止触发滚动
      const textArea = document.createElement('textarea')
      textArea.value = text
      // 设置样式，确保不可见且不会触发滚动
      textArea.style.position = 'fixed'
      textArea.style.left = '-9999px'
      textArea.style.top = '0'
      textArea.style.opacity = '0'
      textArea.setAttribute('readonly', '')
      document.body.appendChild(textArea)
      
      // 保存当前滚动位置
      const scrollY = window.scrollY || document.documentElement.scrollTop
      
      textArea.select()
      textArea.setSelectionRange(0, 99999) // 兼容移动设备
      
      try {
        document.execCommand('copy')
      } catch (err) {
        console.error('复制失败:', err)
      }
      
      document.body.removeChild(textArea)
      
      // 恢复滚动位置（防止 focus 导致的滚动）
      window.scrollTo(0, scrollY)
    }
    handleShowToast(`${type}复制成功`)
  } catch (err) {
    console.error('复制失败:', err)
    handleShowToast('复制失败')
  }
}

// 处理Facebook点击
const handleFacebookClick = (event) => {
  event.preventDefault()
  event.stopPropagation()
  if (userInfo.value?.facebook) {
    copyToClipboard(userInfo.value.facebook, 'Facebook')
  } else {
    handleShowToast('暂无Facebook信息')
  }
}

// 处理Twitter点击
const handleTwitterClick = (event) => {
  event.preventDefault()
  event.stopPropagation()
  if (userInfo.value?.twitter) {
    copyToClipboard(userInfo.value.twitter, 'Twitter')
  } else {
    handleShowToast('暂无Twitter信息')
  }
}

// 链接识别和处理 - 支持 http(s):// 和 www. 开头的链接
const linkRegex = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/g

// 处理文本中的链接
const processTextWithLinks = (text) => {
  if (!text) return text
  
  return text.replace(linkRegex, (url) => {
    // 移除末尾的标点符号
    const cleanUrl = url.replace(/[.,;!?]+$/, '')
    const punctuation = url.slice(cleanUrl.length)
    
    // 如果是 www. 开头的链接，添加 https:// 前缀
    const fullUrl = cleanUrl.startsWith('www.') ? `https://${cleanUrl}` : cleanUrl
    
    return `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer" class="text-link" onclick="event.stopPropagation()">${cleanUrl}</a>${punctuation}`
  })
}

// 处理链接点击
const handleLinkClick = (event, url) => {
  event.stopPropagation()
  window.open(url, '_blank', 'noopener,noreferrer')
}


// 触底加载函数
const handleScroll = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
  const documentHeight = document.documentElement.scrollHeight
  
  // 距离底部100px时触发加载
  if (scrollTop + windowHeight >= documentHeight - 100) {
    // 防止快速连续触发
    if (Date.now() - lastLoadTime.value < 500) { // 0.5秒内只允许触发一次
      return
    }
    
    if (hasMore.value && !isLoadingMore.value && userInfo.value?.userId) {
      lastLoadTime.value = Date.now()
      
      // pageNum 自动加1
      pageNum.value++
      
      // 立即开始加载，不需要延迟
      fetchCommunityList(userInfo.value.userId, true) // 用于加载更多数据
    }
  }
}


// 调用获取用户信息接口
const fetchUserInfo = async () => {
  try {
    loading.value = true
    
    // 优先检查是否有 userId 参数（用于从其他页面跳转过来查看用户信息）
    const userId = getUrlParam('userId') || route.query.userId
    
    let response
    
    if (userId) {
      // 如果有 userId，调用 getUserCenter 接口
      console.log('使用 getUserCenter 接口，userId:', userId)
      response = await getUserCenter({ userId: userId })
    } else {
      // 如果没有 userId，使用原来的逻辑（通过 communityId 获取社区主信息）
      const communityId = getUrlParam('communityId') || route.query.communityId || 1
      console.log('使用 getUserInfo 接口，communityId:', communityId)
      response = await getUserInfo(communityId)
    }
    
    if (response.data && response.data.resultCode === '200' && response.data.content) {
      const data = response.data.content
      userInfo.value = {
        byLikeCount: data.byLikeCount || 0,
        attentionCount: data.attentionCount || 0,
        fansCount: data.fansCount || 0,
        userName: data.userName || '',
        userHeadUrl: data.userHeadUrl ? data.userHeadUrl.replace(data.userHeadUrl.split('/n')[0], BASE_OSS_URL) : data.userHeadUrl,
        userNick: data.userNick || '',
        userSign: data.userSign || '',
        facebook: data.facebook || '',
        twitter: data.twitter || '',
        blogsCount: data.blogsCount || 0,
        userId: data.userId || '',
        // 存储 authTypeInfo 信息
        authTypeInfo: data.authTypeInfo ? {
          authType: data.authTypeInfo.authType,
          color: data.authTypeInfo.color,
          iconUrl: data.authTypeInfo.iconUrl ? data.authTypeInfo.iconUrl.replace(data.authTypeInfo.iconUrl.split('/n')[0], BASE_OSS_URL) : data.authTypeInfo.iconUrl
        } : null
      }
      
      // 获取用户信息成功后，调用社区列表接口
      if (userInfo.value.userId) {
        await fetchCommunityList(userInfo.value.userId, false)
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  } finally {
    loading.value = false
  }
}

// 调用获取我的社区接口
const fetchMyCommunity = async () => {
  try {
    // 获取 userId 参数，如果有则传递给 getMyCommunity 接口
    const userId = getUrlParam('userId') || route.query.userId
    
    // 使用 userId 调用 getMyCommunity 接口
    const response = await getMyCommunity(userId)
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      // 存储社区列表，提取 name 和 headUrl
      myCommunityList.value = response.data.content.data.list.map(item => ({
        id: item.id,
        name: item.name,
        headUrl: item.headUrl ? item.headUrl.replace(item.headUrl.split('/n')[0], BASE_OSS_URL) : item.headUrl,
        introduction: item.introduction,
        currentNum: item.currentNum,
        communityType: item.communityType,
        description: item.description
      }))
    } else {
      myCommunityList.value = []
    }
  } catch (error) {
    console.error('获取社区信息失败:', error)
    myCommunityList.value = []
  }
}

// 调用获取社区列表接口，使用userId作为authorId
const fetchCommunityList = async (userId, isLoadMore = false) => {
  // 防止重复请求
  if (isLoadingMore.value) {
    console.log('正在加载中，跳过重复请求')
    return
  }
  
  // 设置加载状态
  isLoadingMore.value = true
  
  // 生成请求ID
  const currentRequestId = ++requestId.value
  
  
  try {
    // 从 URL 获取 communityId，如果没有则使用默认值 1
    const communityId = getUrlParam('communityId') || route.query.communityId || 1
    
    const params = {
      size: pageSize.value,   
      page: pageNum.value,
      authorId: userId,  // 使用userId作为authorId
      sortField: sortField.value,  // 添加排序字段
      communityId: communityId  // 使用动态的 communityId
    }
    const response = await getCommunityListNew(params)
    
    // 检查请求是否仍然有效（防止过期请求覆盖新数据）
    if (currentRequestId !== requestId.value) {
      console.log('请求已过期，跳过处理', { currentRequestId, latestRequestId: requestId.value })
      return
    }
    
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      const newList = response.data.content.data.list.map(item => ({
        articleId: item.articleId,
        userHeadUrl: item.userHeadUrl ? item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL) : item.userHeadUrl,
        userNick: item.userNick,
        userName: item.userName,
        content: item.content,
        contentPreview: item.contentPreview,
        topics: item.topics || [],
        thumbnailImages: item.thumbnailImages ? item.thumbnailImages.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img) : [],
        images: item.imagesPreview ? item.imagesPreview.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img) : [], // 添加原图字段映射
        likeCount: item.likeCount || 0,
        commentCount: item.commentCount || 0,
        forwardCount: item.forwardCount || 0,
        browseCount: item.browseCount || 0,
        createTime: item.createTime,
        relativeTime: item.relativeTime,
        groupHeadUrl: item.groupHeadUrl ? item.groupHeadUrl.replace(item.groupHeadUrl.split('/n')[0], BASE_OSS_URL) : item.groupHeadUrl,
        groupName: item.groupName,
        groupCurrenPersonNum: item.groupCurrenPersonNum,
        // 存储 authTypeInfo 信息
        authTypeInfo: item.authTypeInfo ? {
          authType: item.authTypeInfo.authType,
          color: item.authTypeInfo.color,
          iconUrl: item.authTypeInfo.iconUrl ? item.authTypeInfo.iconUrl.replace(item.authTypeInfo.iconUrl.split('/n')[0], BASE_OSS_URL) : item.authTypeInfo.iconUrl
        } : null
      }))
      
      // 根据是否为加载更多来决定数据合并方式
      if (isLoadMore) {
        dynamicList.value = [...dynamicList.value, ...newList]
      } else {
        dynamicList.value = newList
      }
      
      // 判断是否还有更多数据
      // 如果返回的数据量小于请求的数量，说明没有更多数据了
      hasMore.value = newList.length >= pageSize.value
      
    }
  } catch (error) {
    console.error('获取用户动态列表失败:', error)
  } finally {
    isLoadingMore.value = false
  }
}

// 节流函数
let scrollTimer = null
const throttle = (func, delay) => {
  return (...args) => {
    if (scrollTimer) return
    scrollTimer = setTimeout(() => {
      func.apply(this, args)
      scrollTimer = null
    }, delay)
  }
}

// 创建节流后的滚动处理函数
const throttledHandleScroll = throttle(handleScroll, 16)

// 页面挂载时调用接口
onMounted(() => {
  fetchUserInfo()
  fetchMyCommunity()
  fetchAuthList() // 获取认证信息
  // 添加滚动监听
  window.addEventListener('scroll', throttledHandleScroll)
  
})

// 页面卸载时移除监听器
onUnmounted(() => {
  window.removeEventListener('scroll', throttledHandleScroll)
})

// 监听路由参数变化，当 communityId 或 userId 改变时重新获取数据
watch(() => route.query.communityId, async (newCommunityId, oldCommunityId) => {
  if (newCommunityId && newCommunityId !== oldCommunityId) {
    console.log('社区ID变化，重新加载社区主数据:', newCommunityId)
    // 重置分页
    pageNum.value = 1
    dynamicList.value = []
    // 重新获取用户信息和社区列表
    await fetchUserInfo()
    await fetchMyCommunity()
  }
})

// 监听 userId 参数变化
watch(() => route.query.userId, async (newUserId, oldUserId) => {
  if (newUserId && newUserId !== oldUserId) {
    console.log('用户ID变化，重新加载用户数据:', newUserId)
    // 重置分页
    pageNum.value = 1
    dynamicList.value = []
    // 重新获取用户信息和社区列表
    await fetchUserInfo()
    await fetchMyCommunity()
  }
})


const goDownload = (item) => {
    if (item?.articleId) {
        window.open('https://simitalk.top/appdownload?communityId=' + item?.articleId, '_blank');
    } else {
        window.open('https://simitalk.top/appdownload', '_blank');
    }
    // if (isMobile()) {
    //     router.push('/appdownload')
    // } else {
    //     window.open('http://simitalk.top/appdownload/ios', '_blank');
    // }
}

// 跳转到子社区页面
const goToCommunity = (community) => {
    if (community?.id) {
        router.push({
            name: 'communityHome',
            query: {
                communityId: community.id
            }
        })
    }
}

// 关注/取消关注
const handleFollow = (item) => {
    // TODO: 调用API更新关注状态
    console.log('点击关注按钮',item)
    // goDownload()
    handleActionFollow({communityId:communityId.value,userId:userInfo.value.userId})
}

// 打开菜单
const handleMenu = () => {
    // TODO: 显示更多操作菜单
    console.log('打开菜单')
    goDownload()
}

// 切换排序
const switchSort = (sort) => {
  sortField.value = sort;
  pageNum.value = 1;
  hasMore.value = true;
  fetchCommunityList(userInfo.value.userId, false);
};

</script>

<template>
    <div class="box">
        <div class="content">
            <headerNav :title="t('communityAdmin.title')"/>
            <!-- 用户信息卡片 -->
            <div class="user-card">
                <UserProfileHeader
                    :userHeadUrl="userInfo?.userHeadUrl"
                    :userNick="userInfo?.userNick"
                    :userName="userInfo?.userName"
                    :userId="userInfo?.userId"
                    :authTypeInfo="userInfo?.authTypeInfo"
                    :isFollowed="userInfo?.isAttention"
                    :blogsCount="userInfo?.blogsCount"
                    :byLikeCount="userInfo?.byLikeCount"
                    :fansCount="userInfo?.attentionCount"
                    @follow="handleFollow"
                    @menu="handleMenu"
                />

                <!-- 用户简介 -->
                <div class="user-bio">
                    {{ userInfo?.userSign ? userInfo.userSign : t('personalCenter.noSign') }}
                </div>
                
                <!-- 社交媒体图标 - 仅在有数据时显示 -->
                <div class="icon" v-if="userInfo?.twitter || userInfo?.facebook">
                <img 
                    v-if="userInfo?.twitter" 
                    src="@/assets/images/Twitter.png" 
                    class="social-icon"
                    @click="handleTwitterClick"
                    :title="userInfo.twitter"
                >
                    <img 
                        v-if="userInfo?.facebook" 
                        src="@/assets/images/Facebook.png" 
                        class="social-icon"
                        @click="handleFacebookClick"
                        :title="userInfo.facebook"
                    >
                </div>
            </div>
            <div class="my-community" v-if="myCommunityList && myCommunityList.length > 0">
                <div class="my-community-title">
                    <div class="title">
                        {{t('communityAdmin.create')}}
                    </div>
                    <!-- <div class="see-more">
                        查看更多 
                        <img src="@/assets/images/newBack.png" class="right-img">
                    </div> -->
                </div>
                <div class="community-list">
                    <div class="community-item" @click="goToCommunity(community)" v-for="(community, index) in myCommunityList" :key="community.id">
                        <img v-lazy="community.headUrl" class="community-icon">
                        <div class="community-name-wrapper">
                            <AuthUserName 
                                :userNick="community.name" 
                                :userId="community.id"
                                :authType="'community'"
                                size="small"
                            />
                        </div>
                    </div>
                </div>
            </div>
            <!-- 用户动态列表 -->
            <UserDynamics :dynamicList="dynamicList" @switchSort="switchSort" />
        </div>
        
        <!-- 滚动按钮 -->
        <ScrollButtons />
        
    </div>
    
    <!-- Toast 消息 - 使用 Teleport 传送到 body，确保相对于视口定位 -->
    <Teleport to="body">
        <transition name="fade">
            <div v-if="toastVisible" class="toast-mask-global">
                <div class="toast-content-global">
                    {{ toastMessage }}
                </div>
            </div>
        </transition>
    </Teleport>
</template>

<style scoped>
.box {
    width: 100%;
    height: 100vh;
    background: #F6F6F6;
}

.content {
    max-width: 768px;
    background: #FFF;
    margin: 0 auto;
    position: relative;
}

.user-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    padding: 20px 16px;
    background-color: #FFFFFF;
}
.user-bio {
    width: 100%;
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-top: 12px;
}

/* 保留旧样式以防其他地方使用 */

.icon {
    width: 100%;
    display: flex;
    gap: 10px;
  
    margin-top: 15px;
}

.social-icon {
    width: 24px;
    cursor: pointer;
    transition: transform 0.2s ease;
}

.social-icon:hover {
    transform: scale(1.1);
}

.my-community {
    width: 95%;
    margin: 0 auto;
    margin-top: 15px;
}

.my-community-title {

    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
}
.title{
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
}
.community-list {
    width: 100%;
    margin: 0 auto;
    margin-top: 10px;
    margin-bottom: 10px;
    display: flex;
    justify-content: flex-start;
    flex-wrap: nowrap;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    -ms-overflow-style: none;
}

.community-list::-webkit-scrollbar {
    display: none;
}

.community-item {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    flex: 0 0 auto;
    min-width: 80px;
    max-width: 80px;
    white-space: nowrap;
    cursor: pointer;
}

.community-icon {
    width: 60px;
    height: 60px;
    border-radius: 10px;
}

.community-name-wrapper {
    text-align: center;
    margin-top: 5px;
    width: 100%;
    overflow: hidden;
}

.community-name-wrapper .auth-user-name {
    width: 100%;
    justify-content: center;
}

.community-name-wrapper .group-auth {
    justify-content: center;
}

.community-name-wrapper .name {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}


.text-link {
    color: #3D8AF5;
    text-decoration: underline;
    cursor: pointer;
    word-break: break-all;
    font-size: inherit;
    font-family: inherit;
}

.line {
    width: 105%;
    height: 10px;
    background-color: #F1F1F1;
}

</style>

<!-- 全局样式 - Toast 样式，确保相对于视口定位 -->
<style>
.toast-mask-global {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}

.toast-content-global {
    background: rgba(0, 0, 0, 0.8);
    color: #fff;
    border-radius: 12px;
    padding: 18px 32px;
    font-size: 16px;
    font-family: "PingFang SC";
    font-weight: 500;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
    white-space: nowrap;
    pointer-events: auto;
    max-width: 80vw;
}
</style>

<style>
/* 全局样式 - 确保认证组件样式正确显示 */
.search-highlight {
    color: #3d8af5 !important;
    font-weight: 500 !important;
}
</style>