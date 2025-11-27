<script setup>
// ==================== 1. 导入和基础配置 ====================
// Vue 相关导入
import { ref, onMounted, onUnmounted, computed, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

// API 和工具导入
import { getCommunityById, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { fetchDownloadInfo } from '@/utils/downloadManager'
import { getUrlParam } from '@/utils/getUrlParam'
import { useAuthProvider } from '@/composables/useAuth'
import { processTextWithLinks } from '@/utils'
import { replaceOssInList } from '@/utils/replaceOss'

// 组件导入
import ScrollButtons from '@/components/common/ScrollButtons.vue'
import postCard from '@/components/overView/components/postCard.vue'
import headerNav from '@/components/common/headerNav.vue'
import confirmDialog from '@/components/common/confirmDialog.vue'
import shareDialog from '@/components/common/shareDialog.vue'
import { ElMessageBox } from 'element-plus'
// 基础配置
const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const appSource = localStorage.getItem('appSource')

// 返回上一页
const goBack = () => {
    router.back()
}
import useAction from '@/useHooks/useAction.js'
const { 
    handleFollowClick, 
    handleActionPostMore, 
    handleLikeAction,
    handleActionShare, // 分享
    // 关注管理相关
    showConfirmDialog,
    handleConfirmUnfollow,
    handleCancelUnfollow,
    // 分享弹窗相关
    showShareDialog,
    currentShareId,
    // 举报功能相关
    showReportMenu,
    closeReportMenu
} = useAction()

// ==================== 2. 社区信息相关 ====================
// 社区导航配置（静态数据）
const COMMUNITY_NAV_ITEMS = [
    {
        type: 'admin',
        icon: require('@/assets/images/community-admin.png'),
        label: 'homeView.message.communityAdmin'
    },
    {
        type: 'group', 
        icon: require('@/assets/images/community-group.png'),
        label: 'homeView.message.communityGroup'
    },
    {
        type: 'vip',
        icon: require('@/assets/images/people-vip.png'), 
        label: 'homeView.message.communityVip'
    },
    {
        type: 'member',
        icon: require('@/assets/images/people-list.png'),
        label: 'homeView.message.communityList'
    }
]

// 社区信息状态
const communityInfo = ref({}) // 存储社区信息

// 社区介绍文本展示/收起相关功能
const isIntroductionExpanded = ref(false) // 展开状态

// 社区信息处理函数
const formatMemberCount = (count) => {
    const num = Number(count || 0)
    if (num >= 10000) {
        const wan = Math.floor(num / 10000)
        const remainder = Math.floor((num % 10000) / 1000)
        if (remainder > 0) {
            return `${wan}.${remainder}${t('homeView.message.tenThousand')}`
        }
        return `${wan}${t('homeView.message.tenThousand')}`
    }
    return num.toString()
}


const processIntroduction = (introduction) => {
    if (!introduction) return { 
        fullText: t('homeView.message.noSet'),
        shortText: t('homeView.message.noSet'),
        needShowMore: false 
    }
    const needShowMore = introduction.length > 40
    const fullText = processTextWithLinks(introduction)
    const shortText = processTextWithLinks(needShowMore ? introduction.substring(0, 40) : introduction)
    return { fullText, shortText, needShowMore }
}

const toggleIntroduction = () => {
    isIntroductionExpanded.value = !isIntroductionExpanded.value
}

const fetchCommunityInfo = async () => {
    try {
        const communityId = getUrlParam('communityId') 
        const response = await getCommunityById(communityId)
        if (response?.data?.resultCode == '200') {
            const data = response.data.content.data
            data.headUrl = data?.headUrl?.replace(data.headUrl.split('/n')[0], BASE_OSS_URL)
            if (data.userHeadUrlList && Array.isArray(data.userHeadUrlList)) {
                data.userHeadUrlList = data.userHeadUrlList.map(url => url ? url.replace(url.split('/n')[0], BASE_OSS_URL) : url)
            }
            data.formattedMemberCount = formatMemberCount(data.currentNum)
            const introData = processIntroduction(data.introduction)
            data.introductionData = introData
            communityInfo.value = data
            
            // 检查社区是否未认证
            if (data.officialMark === 0) {
                // 检查是否已经展示过该社区的弹窗
                const storageKey = 'unofficial_communities_shown'
                const shownCommunitiesStr = localStorage.getItem(storageKey) || '[]'
                let shownCommunities = []
                
                try {
                    shownCommunities = JSON.parse(shownCommunitiesStr)
                } catch (e) {
                    shownCommunities = []
                }
                
                const hasShown = shownCommunities.includes(communityId)
                
                if (!hasShown) {
                    // 使用 nextTick 确保在页面渲染后显示弹窗
                    nextTick(() => {
                        ElMessageBox.alert(
                            `<div class="unofficial-dialog-content">
                                <p class="intro-text">本社区为非官方社区，旨在为用户提供交流和分享的空间。在此，我们特别提醒您注意以下几点：</p>
                                
                                <div class="section">
                                    <h3 class="section-title">交易风险：</h3>
                                    <p class="section-text">社区内可能会有用户发布交易、广告等信息。所有交易行为由参与方自行负责，SimiTalk不对任何交易结果承担责任。请务必谨慎核实交易对方身份和商品信息，避免上当受骗。</p>
                                </div>
                                
                                <div class="section">
                                    <h3 class="section-title">广告内容：</h3>
                                    <p class="section-text">本社区可能包含来自不同方的广告和推广内容。这些内容不代表SimiTalk的立场。我们建议您在参与任何广告相关活动时，详细了解相关方信息，保持警惕，防范诈骗风险。</p>
                                </div>
                                
                                <div class="section">
                                    <h3 class="section-title">个人责任：</h3>
                                    <p class="section-text">用户在社区内发布任何内容或参与交易时，须自行承担所有后果。请确保所发布的信息真实可靠，遵守相关法律法规和社区规则。</p>
                                </div>
                                 <div class="section">
                                    <h3 class="section-title">信息安全：</h3>
                                    <p class="section-text">请勿随意透露个人敏感信息，尤其是在未确认对方身份的情况下。SimiTalk不承担因用户间信息泄露或恶意行为带来的任何责任。</p>
                                </div>
                                 <div class="section">
                                    <h3 class="section-title">诈骗防范：</h3>
                                    <p class="section-text">我们强烈建议用户在任何交易或广告行为中保持高度警惕，避免受骗。</p>
                                </div>
                                 <div class="section">
                                    <p class="section-text">SimiTalk致力于提供一个安全、友好的环境，但无法保证所有互动行为的安全性与合法性，用户在参与前应自行判断和承担风险。</p>
                                </div>
                            </div>`,
                            '非官方社区声明',
                            {
                                confirmButtonText: '我知道了',
                                customClass: 'unofficial-community-dialog',
                                showClose: false,
                                closeOnClickModal: false,
                                closeOnPressEscape: false,
                                dangerouslyUseHTMLString: true
                            }
                        ).then(() => {
                            // 用户点击"我知道了"后，将该社区ID添加到已展示列表
                            shownCommunities.push(communityId)
                            localStorage.setItem(storageKey, JSON.stringify(shownCommunities))
                        })
                    })
                }
            }
        }
    } catch (error) {
        console.error('获取社区信息失败:', error)
    }
}

// 社区导航处理
const handleCommunityClick = (type) => {
    const currentCommunityId = getUrlParam('communityId') || communityInfo.value?.id 
    const currentUserId = communityInfo.value?.userId    
    if (type === 'admin') {
        router.push({ 
            name: 'communityAdmin',
            query: { userId: currentUserId }
        })
    } else {
        router.push({ 
            name: 'communityList', 
            params: { type },
            query: { communityId: currentCommunityId }
        })
    }
}

// ==================== 3. 帖子筛选功能 ====================
const sortOptions = [
    { label: t('homeView.message.new'), value: 1 },
    { label: t('homeView.message.like'), value: 2 },
    { label: t('homeView.message.comment'), value: 3 },
    { label: t('homeView.message.collect'), value: 4 },
    { label: t('homeView.message.watch'), value: 5 },
    { label: t('homeView.message.views'), value: 6 },
]

const sortField = ref(1) // 当前筛选字段：1:最新,2:点赞,3:评论,4:收藏,5:观看时长,6:浏览量
const showFilter = ref(false) // 筛选面板显示状态
const currentSortLabel = ref(t('homeView.message.new')) // 当前筛选标签显示

// 处理筛选选择
const handleSort = (option) => {
    sortField.value = option.value
    currentSortLabel.value = option.label
    showFilter.value = false
    page.value = 1
    articleList(false, false)
}


const topicsParam = ref([]) // 选中的话题参数，初始为空数组

// ==================== 4. 认证相关 ====================
const { loading: authLoading, error: authError, fetchAuthList } = useAuthProvider()

// ==================== 5. 帖子列表管理 ====================
const isLoadingPosts = ref(true) // 帖子列表加载状态

// 点击外部区域关闭举报菜单
const handleClickOutside = (event) => {
  if (showReportMenu.value) {
    closeReportMenu()
  }
}

// ==================== 6. 生命周期和监听器 ====================
// 组件挂载
onMounted(async () => {
    await fetchDownloadInfo()
    isLoadingPosts.value = false
    
    await Promise.all([
        articleList(false),
        fetchCommunityInfo(),
        fetchAuthList()
    ])
    window.addEventListener('scroll', throttle(handleScroll, 16))
    // 添加全局点击监听
    document.addEventListener('click', handleClickOutside)

    handleStickyEffect()
})

// 组件卸载
onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    // 移除全局点击监听
    document.removeEventListener('click', handleClickOutside)
})

// 路由监听
watch(() => route.query.communityId, async (newCommunityId, oldCommunityId) => {
    if (newCommunityId && newCommunityId !== oldCommunityId) {
        page.value = 1
        await Promise.all([
            fetchCommunityInfo(),
            articleList(false, false)
        ])
    }
})


// 帖子列表相关状态
const postList = ref([]) // 帖子列表数据
const hasMore = ref(true) // 是否还有更多数据
const loading = ref(true) // 加载状态
const isInitialLoading = ref(true) // 区分初始加载和触底加载

// 更新帖子列表数据
const updatePostList = (newList, isAppend = false) => {
  if (isAppend) {
    postList.value = [...postList.value, ...newList]
  } else {
    postList.value = newList
  }
  
  hasMore.value = newList.length === pagesize.value
  loading.value = false
  isInitialLoading.value = false
}

// 重置帖子列表数据
const resetPostList = () => {
  postList.value = []
  hasMore.value = false
}

// 获取文章列表
const page = ref(1) // 社区列表当前页码
const pagesize = ref(10) // 社区列表每页大小
const isLoadingMore = ref(false) // 防止重复加载更多数据
const articleList = async (isOfficial = false, isAppend = false) => {
  if (isLoadingPosts.value) return
  
  isLoadingPosts.value = true
  if (isAppend) isLoadingMore.value = true
  
  try {
    // 直接构建请求参数
    const params = {
      page: page.value,
      size: pagesize.value,
      sortField: sortField.value,
      communityId: getUrlParam('communityId') || communityInfo.value?.id || communityInfo.value?.communityId
    }
    
    // 添加可选参数
    if (topicsParam.value?.length > 0) {
      params.topics = topicsParam.value
    }
    
    if (isOfficial) {
      params.official = "1"
    }
    
    const response = await getCommunityListNew(params)

    if (response?.data?.content?.data) {
      const data = response.data.content.data
      
      const dataArray = Object.values(data)
      
      // 提取文章列表（通常是第4个元素）
      let articles = dataArray[3] || []
      
      // 验证并更新数据
      if (Array.isArray(articles)) {
        // 替换 OSS 链接
        articles = replaceOssInList(articles, ['communityHeadUrl','images', 'userHeadUrl', 'thumbnailImages'])
        updatePostList(articles, isAppend)
      } else {
        console.warn('接口返回的文章数据格式异常:', articles)
        updatePostList([], isAppend)
      }
    } else {
      resetPostList()
    }
  } catch (error) {
    console.error('数据加载失败:', error)
    resetPostList()
  } finally {
    isLoadingPosts.value = false
    isLoadingMore.value = false
  }
}




// 跳转到帖子详情页面
const goToDetails = (item) => {
    // 立即滚动到顶部，确保用户看到滚动效果
    window.scrollTo({
        top: 0,
        behavior: 'instant'
    })
    // 使用 nextTick 确保滚动完成后再跳转
    nextTick(() => {
        router.push({ name: 'articledetail', params: { id: item.articleId } })
    })
}

// 处理社区介绍中的链接点击
const handleLinkClick = (event) => {
    if (event.target.tagName === 'A') {
        event.preventDefault()
        const url = event.target.href
        window.open(url, '_blank', 'noopener,noreferrer')
    }
}


const goDownloadNoParam = () => { //source为空时的展示下载提示
    const downloadUrl = `https://simitalk.top/appdownload`
    window.open(downloadUrl, '_blank')
    // if (isMobile()) {
        // window.location.href = downloadUrl
    // } else {
    //     window.open(downloadUrl, '_blank')
    // }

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

// 吸顶效果相关
const tabContent = ref(null)
const isSticky = ref(false)
const originalOffsetTop = ref(0)
// 监听滚动处理吸顶效果
const handleStickyEffect = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  
  // 吸顶效果逻辑 - 优化防闪屏
  if (tabContent.value) {
    // 记录原始位置
    if (originalOffsetTop.value === 0) {
      originalOffsetTop.value = tabContent.value.offsetTop
    }
    
    // 更精确的吸顶判断，避免闪屏
    const shouldStick = scrollTop >= originalOffsetTop.value
    
    // 使用防抖避免频繁切换
    if (shouldStick !== isSticky.value) {
      isSticky.value = shouldStick
    }
  }
}
// 处理滚动事件（吸顶效果 + 触底加载）
const handleScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const windowHeight = window.innerHeight
    const docHeight = document.documentElement.scrollHeight
    
    // 处理吸顶效果
    handleStickyEffect()
    
    // 触底加载更多逻辑
    if (!isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) {
        page.value++
        articleList(false, true)
    }
}
const handleFollow = (item) => {
    // 构造完整的item对象，与其他组件保持一致
    const followItem = {
        userId: item.userId,
        follower: item.follower,
        communityId: item.communityId,
        articleId: item.articleId,
        // 添加更新回调，直接更新原item的状态
        updateState: (newState) => {
            item.follower = newState
        }
    }
    handleFollowClick(followItem)
}
const handleMenu = (item) => {
    handleActionPostMore(item.articleId,()=>{
        console.log('更多操作');
    })
}
const handleUserClick = (item) => {
   router.push({
        name: 'communityAdmin',
        query: {
            userId: item.userId,
            communityId: item.communityId
        }
   })
}

// 处理帖子操作（点赞、评论、分享等）
const handleAction = async (item, actionType) => {
  switch (actionType) {
    case 'like':
      await handleLikeAction(item)
      break
    case 'comment':
      // 跳转到详情页的评论区
      goToDetails(item)
      break
    case 'share':
      // 处理分享逻辑
      await handleActionShare(item)
      break
    case 'forward':
      // 处理转发逻辑
      break
    default:
      // 未知操作
  }
}
</script>

<template>
    <div class="box">
        <HeaderTop v-if="appSource == 5 || !appSource" />
        
        <!-- <headerNav v-if="['2','3','6'].includes(appSource)"/> -->

        <!-- <div class="header-down"  v-if="!getUrlParam('source')">
            <div class="header-down-text">
                <span>{{t('headerTop.title')}}</span>
            </div>
            <div class="header-down-content-box">
                <span>{{t('headerTop.desc')}}</span>
            </div>
        </div> -->
        <div class="header-down-content">
            <div class="content">
                <div class="community-header">
                    <div class="top">
                        <div
                            class="newTopBg"
                            :style="{ backgroundImage: communityInfo?.headUrl ? `url(${communityInfo.headUrl})` : '' }"
                        >
                            <div class="back-arrow" @click="goBack"  v-if="['2','3','6'].includes(appSource)">
                                <img src="@/assets/images/back.png" class="back-icon" />
                            </div>
                        </div>
                    </div>
                    <div class="center">
                        <div class="new-header">
                            <img v-lazy="communityInfo.headUrl" class="newHeader">
                        </div>
                        <div class="community-info">
                            <div class="community-name">
                                {{ communityInfo.name }}
                            </div>
                            <div class="people-info">   
                                <div class="people-num">
                                    <img v-for="item in communityInfo?.userHeadUrlList" class="people-img" v-lazy="item" index="2" alt="">
                                </div>
                                <div class="people-num-text">{{ communityInfo.formattedMemberCount }}{{t('homeView.message.people')}}</div>
                            </div>
                        </div>
                    </div>
                    <div class="bottom">
                        <div class="bottom-text" @click="handleLinkClick">
                            <span>{{t('homeView.message.communityIntroduction')}}：<span v-html="isIntroductionExpanded ? communityInfo.introductionData?.fullText : communityInfo.introductionData?.shortText"></span></span>
                            <span v-if="communityInfo.introductionData?.needShowMore && !isIntroductionExpanded" class="more-btn" @click="toggleIntroduction">...{{t('homeView.message.more')}}</span>
                            <span v-if="communityInfo.introductionData?.needShowMore && isIntroductionExpanded" class="more-btn" @click="toggleIntroduction">{{t('homeView.message.close')}}</span>
                        </div>
                    </div>
                </div>
                <div class="line">
                </div>
                <div class="gps">
                    <div class="gps-name">
                        {{t('homeView.message.gps')}}
                    </div>
                    <div class="gps-bottom">
                        <div 
                            v-for="item in COMMUNITY_NAV_ITEMS" 
                            :key="item.type"
                            class="community-admin" 
                            @click="handleCommunityClick(item.type)"
                        >
                            <img :src="item.icon" class="gps-icon">
                            {{ t(item.label) }}
                        </div>
                    </div>
                </div>
                <div class="tab-content" :class="{ sticky: isSticky }" ref="tabContent">
                    <div class="tab-left">
                        {{t('homeView.message.all')}}
                    </div>
                    <div class="time">
                        <div class="time-text" @click="showFilter = !showFilter">{{ currentSortLabel }}</div>
                        <img src="@/assets/images/down-arrow.png" class="down-arrow" :style="{ transform: showFilter ? 'rotate(180deg)' : 'none' }" />
                    </div>
                </div>
                <!-- 吸顶占位元素，防止内容跳跃 -->
                <div v-if="isSticky" class="tab-content-placeholder"></div>
                    <transition name="fade">
                        <div v-if="showFilter" class="filter-mask" @click="showFilter = false">
                            <div class="filter" v-if="showFilter">
                                <div class="fileter-menu fileter-line"></div>
                                <div 
                                v-for="option in sortOptions" 
                                :key="option.value" 
                                class="filter-menu"
                                :class="{active: sortField === option.value}"
                                @click="handleSort(option)"
                                >{{ option.label }}</div>
                                <div class="cancel" @click="showFilter = false">{{t('homeView.message.cancel')}}</div>
                            </div>
                        </div>
                    </transition>
                </div>
                <!-- 骨架屏：只在初始加载时显示 -->
                <template v-if="isLoadingPosts && isInitialLoading">
                    <div class="skeleton-card" v-for="n in 3" :key="n">
                        <div class="skeleton-header"></div>
                        <div class="skeleton-text"></div>
                        <div class="skeleton-img"></div>
                        <div class="skeleton-footer"></div>
                    </div>
                </template>
                <template v-else>
                    <postCard 
                        v-for="(item, index) in postList" 
                        :key="index"
                        :item="item"
                        :processTextWithLinks="processTextWithLinks"
                        @userClick="handleUserClick"
                        @follow="handleFollow"
                        @menu="handleMenu"
                        @details="goToDetails(item)"
                        @action="(type) => handleAction(item, type)"
                    />
                    
                    <!-- 触底加载指示器 -->
                    <div v-if="isLoadingMore" class="load-more-indicator">
                        <div class="loading-spinner"></div>
                        <span class="loading-text">{{ t('communityAdmin.loadingMore') || '加载更多...' }}</span>
                    </div>
                </template>
            </div>
            <!-- 如果source为空，则显示下载提示 -->
            <div class="down-tips" @click="goDownloadNoParam" v-if="!appSource || appSource ==5">
                <span class="downTips-text">{{ t('homeView.message.downTips') }}</span>
            </div>
        </div>
        
        <!-- 滚动按钮 -->
        <ScrollButtons />
        
        <!-- 取消关注确认弹窗 -->
        <confirmDialog
            v-model:visible="showConfirmDialog"
            message="确定要取消关注吗？"
            confirm-text="确定"
            cancel-text="取消"
            @confirm="handleConfirmUnfollow"
            @cancel="handleCancelUnfollow"
        />
        
        <!-- 分享弹窗 -->
        <shareDialog 
            v-model:visible="showShareDialog"
            :article-id="currentShareId"
        />
    <!-- filepath: /Users/cuiqinglong/Desktop/Simi_PC/community-h5/src/views/homeView.vue -->
    
</template>

<style scoped>
.box {
    width: 100%;
    height: 100%;
    background-color: #F3F4F6;
    position: relative;
}

.down-box {
    width: 50%;
    height: 100%;
    margin: 0 auto;
}

.header-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    width: 100%;
}

.header-line {
    width: 100%;
    height: 100%;
    background: #FFF;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05);
    display: flex;
    align-items: center;
    justify-content: center;
}

.header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 20px;
    margin-bottom: 20px;
    margin: 0 auto;
    background-color: #fff;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05);
}

.header-top-content {
    display: flex;
    width: 90%;
    align-items: center;
    justify-content: space-between;
    margin: 0 auto;
    padding: 10px 0px;
}

.header-down {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 10px;
    margin-bottom: 10px;

}

.header-down-text {
    color: #111827;
    text-align: center;
    font-family: Inter;
    font-size: 40px;
    font-style: normal;
    font-weight: 700;
    line-height: 60px;
    /* 150% */
}
.card-over {
    width: 100%;
}
.header-down-content-box {
    color: #4B5563;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 24px;
    /* 150% */
    margin-top: 10px;
    width: 80%;
}

.logo-img {
    width: 207px;
    height: 56px;
}

.header-top-right {
    display: flex;
    padding: 10px 13px 10px 14px;
    justify-content: center;
    align-items: center;
    gap: 3.612px;
    flex-shrink: 0;
    border-radius: 9999px;
    background: rgba(79, 70, 229, 0.10);
    position: relative;
}

.download-menu-card {
    position: absolute;
    top: 110%;
    /* 稍微下移，避免遮挡按钮 */
    right: 0;
    min-width: 160px;
    background: #fff;
    border-radius: 18px;
    box-shadow: 0 4px 24px 0 rgba(0, 0, 0, 0.08);
    padding: 18px 0 10px 0;
    z-index: 999;
    display: flex;
    flex-direction: column;
    align-items: stretch;
}

.download-menu-item {
    font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
    font-size: 18px;
    color: #222;
    font-weight: 600;
    padding: 12px 22px 12px 22px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    transition: background 0.2s;
}

.download-menu-item:hover {
    background: #f5f6fa;
}

.arrow {
    font-size: 20px;
    color: black;
    margin-left: 8px;
}

.msg-img {
    width: 16px;
    height: 16px;
}

.msg-text {
    color: #4F46E5;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 24px;
    /* 150% */
}

.down-arrow-img {
    width: 12px;
    height: 8px;
}

.header-center {
    color: #111827;
    text-align: center;
    font-family: Inter;
    font-size: 40px;
    font-style: normal;
    font-weight: 700;
    line-height: 60px;
    /* 150% */
    display: flex;
    flex-direction: column;
}

.header-center-text2 {
    color: #4B5563;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 24px;
    /* 150% */
}

.header-down-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 768px;
    height: 100%;
    margin: 0 auto;
    background-color: #fff;
}



.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 90%;
    margin: 0 auto;
    margin-top: 15px;
    margin-bottom: 20px;
}

.left {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 20px;
}

.discover span,
.follow span {
    color: grey;
    /* 未选中时为灰色 */
    text-decoration: none;
    /* 未选中时无下划线 */
    transition: all 0.3s ease;
    /* 添加过渡效果使切换更平滑 */
}

.active-tab {
    color: #121212 !important;
    /* 选中时为黑色，!important 确保优先级 */
    text-decoration-line: underline !important;
    text-decoration-style: solid !important;
    text-decoration-color: #3D8AF5 !important;
    text-decoration-thickness: 5px !important;
    text-underline-offset: 2px !important;
    font-weight: 500;
    color: var(--Elements-Black, #121212);
    text-align: center;
    font-family: "Helvetica Neue";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}

.right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
}

.search-icon {
    width: 18px;
    height: 19px;
}

.msg-icon {
    width: 17px;
    height: 18px;
}

.post {
    padding: 4px 10px;
    position: relative;
    z-index: 1;
    border-radius: 19px;
    background: #fff;
    /* 内部背景色 */
    cursor: pointer;
    /* 取消原有border/border-image */
    border: none;
}

.post::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 19px;
    padding: 2px;
    /* 边框宽度 */
    background: linear-gradient(90deg, #3D8AF5, #3DF574);
    -webkit-mask:
        linear-gradient(#fff 0 0) content-box,
        linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask:
        linear-gradient(#fff 0 0) content-box,
        linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
}

.post-text {
    color: #000;
    text-align: center;
    font-family: Helvetica;
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}

.banner {
    margin-top: 30px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 15px;
    width: 100%;
}

.bannerList {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    overflow-x: scroll;
    width: 90%;
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE和Edge */
}

.bannerList::-webkit-scrollbar {
    display: none;
    /* Chrome、Safari、Opera */
}

.banner-info {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-right: 15px;

}

.recommend-avatar {
    width: 64px;
    height: 64px;
    border-radius: 10px;
}

.recommend-name {
    display: flex;
    justify-content: center;
    align-items: center;
}

.name-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
    /* 162.722% */
}

.more {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    width: 10%;
    z-index: 2;
    box-shadow:
        -24px 0 48px -24px rgba(0, 0, 0, 0.08),
        -8px 0 16px -8px rgba(0, 0, 0, 0.04);
    background-color: #FFF;
    /* height: 100%; */
}

.all {
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    display: block;
    height: 100%;
}

.topic {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    margin: 0 auto;
    margin-top: 15px;
}

.topic-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
    /* 151.099% */
}

.sort-icon {
    width: 16px;
    height: 16px;
}

.topic-list {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 95%;
    margin: 0 auto;
    margin-top: 10px;
    overflow-x: auto;
    scroll-behavior: smooth;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE and Edge */
    gap: 10px;
    padding: 5px 0;
}

.topic-list::-webkit-scrollbar {
    display: none;
    /* Chrome, Safari, Opera */
}

.topic-item {
    flex-shrink: 0;
    border-radius: 18px;
    background: #EDEDED;
    display: flex;
    white-space: nowrap;
}

.topic-item-text {
    color: #1A1A1A;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    padding: 8px 10px;
}

.all-topic {
    flex-shrink: 0;
    display: flex;
    z-index: 3;
}

.all-topic-text {
    color: #1A1A1A;
    background: #EDEDED;
    /* 默认灰色背景 */
    border-radius: 18px;
    /* 和高亮时一致 */
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    padding: 8px 10px;
    transition: background 0.2s, color 0.2s;
}

.all-topic-text.active-topic {
    background: #3D8AF5;
    color: #fff;
}

.topic-more {
    flex-shrink: 0;
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    line-height: 21px;
    z-index: 3;
}

.content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 16px;
    width: 100%;
    max-width: 768px;
    margin: 0 auto;
}

.tab {
    width: 100%;
    background: #F1F1F1;
}

.tab-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    width: 100%;
    margin: 0 auto;
    background: #F6F6F6;
    margin-top: 15px;
    transition: box-shadow 0.2s ease;
}

/* 吸顶效果样式 - 优化防闪屏 */
.tab-content.sticky {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    margin-top: 0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    /* 确保吸顶时保持原有样式 */
    background: #F6F6F6;
    padding: 10px 15px;
}

/* 吸顶占位元素样式 */
.tab-content-placeholder {
    height: 50px; /* 与tab-content高度一致 */
    background: transparent;
}

.tab-left {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: #000;
    font-weight: 500;
}

.time {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 5px;
}

.time-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 21.154px;
    /* 151.099% */
    cursor: pointer;
    font-weight: 500;
}

.filter-mask {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.05);
    z-index: 1000;
    display: flex;
    align-items: flex-end;
    justify-content: center;
}

.filter {
    width: 100vw;
    background: #fff;
    border-radius: 30px 30px 0 0;
    box-shadow: 0 -2px 16px rgba(0, 0, 0, 0.08);
    padding: 10px 0 24px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    animation: none;
    max-width: 768px;
    margin: 0 auto;
}

.down-arrow {
    width: 11px;
    height: 6px;
}

.Featured-text,
.announcement-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
    /* 151.099% */
    cursor: pointer;
}

.active-content-tab {
    color: #3D8AF5 !important;
}

.down-tips {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 29px;
    background: #3D8AF5;
    padding: 12px 20px;
    z-index: 11;
    width: fit-content;
    margin: 0 auto;
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
}

.downTips-text {
    color: #FFF;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 21px;
    white-space: nowrap;
}

.card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 100%;
    margin: 0 auto;
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
    margin-top: 10px;
}

.personal-info {
    display: flex;
    align-items: center;
    gap: 5px;
}

.name-time {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 2px;
}
 .mark{
     display: flex;
     align-items: center;
     border: 1px solid #3D8AF5;
     border-radius: 30px;
     padding: 2px 4px;
     width: fit-content;
 }
.mark-img{
    width:  18px;
    height: 18px;
    margin-right: 4px;
}
.avatar-img {
    width: 50px;
    height: 50px;
    border-radius: 10px;
}

.name {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 700;
}

.card-time {
    color: #6E6E6E;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
}

.follow-info {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 5px;
}

.follow-btn {
    display: flex;
    border-radius: 19px;
    border: 1px solid #3D8AF5;
    background: #3D8AF5;
    padding: 5px 10px;
    justify-content: center;
    align-items: center;
}

.follow-text {
    color: #FFF;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 500;
}

.card-menu-icon {
    margin-top: 4px;
}

.card-menu-img {
    width: 24px;
    height: 24px;
}

.card-text {
    /* display: flex; */
    justify-content: flex-start;
    align-items: flex-start;
    flex-wrap: wrap;
    width: 95%;
    margin-top: 10px;
}

.card-text-content {
    color: #1A1A1A;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    /* 137.5% */
    word-break: break-word;
    /* 或者 break-all，不含空格的字符串也可断行 */
    overflow-wrap: anywhere;
    /* 更激进的断行，现代浏览器支持更好 */
    box-sizing: border-box;
    /* 避免未来加内边距时的视觉超宽 */
    max-width: 100%;
    /* 进一步限制 */
}

.card-text-topic {
    color: #3D8AF5;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    margin-top: 5px;

    border-radius: 47px;
    border: 1px solid rgba(61, 138, 245, 0.30);
    width: fit-content;
    padding: 6px;
    display: flex;
    align-items: center;
}
.Newtopic{
    color: #fff;
    background-color: #3D8AF5;
    border-radius: 50%;
    width: fit-content;
    padding: 2px 6px;
    font-size: 14px;
    margin-right: 2px;
}
.card-img {
    display: flex;
    margin-top: 20px;
    width: 95%;
    max-height: 400px;
    min-height: 200px;
    cursor: pointer;
}

/* 单张图片样式 */
.single-image {
    width: 100%;
}

.card-img-icon {
    width: 100%;
    object-fit: cover;
    border-radius: 8px;
    height: 100%;
}

/* 两张图片样式：左右平分 */
.two-images {
    display: flex;
    gap: 2px;
    width: 100%;
    height: 200px;
}

.two-img-item {
    width: 50%;
    object-fit: cover;
    height: 100%;
}

.two-img-item:first-child {
    border-radius: 8px 0 0 8px;
}

.two-img-item:last-child {
    border-radius: 0 8px 8px 0;
}

/* 三张图片样式：左边大图，右边两张小图 */
.three-images {
    display: flex;
    gap: 2px;
    width: 100%;
}

.three-left {
    width: 50%;
    height: 100%;
}

.three-left-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 8px 0 0 8px;
}

.three-right {
    width: 50%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.three-right-img:first-child {
    width: 100%;
    height: calc(50% - 1px);
    object-fit: cover;
    border-radius: 0 8px 0 0;
}

.three-right-img:last-child {
    width: 100%;
    height: calc(50% - 1px);
    object-fit: cover;
    border-radius: 0 0 8px 0;
}

/* 四张及以上图片样式：2x2网格 */
.four-plus-images {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
}

.grid-row {
    display: flex;
    gap: 2px;
    height: calc(50% - 1px);
}

.grid-img {
    width: 50%;
    height: 100%;
    object-fit: cover;
}

/* 四宫格每个位置的圆角 */
.grid-row:first-child .grid-img:first-child {
    border-radius: 8px 0 0 0;
    /* 左上角 */
}

.grid-row:first-child .grid-img:last-child {
    border-radius: 0 8px 0 0;
    /* 右上角 */
}

.grid-row:last-child .grid-img:first-child {
    border-radius: 0 0 0 8px;
    /* 左下角 */
}

.grid-row:last-child .grid-img:last-child {
    border-radius: 0 0 8px 0;
    /* 右下角 */
}

.more-images-overlay {
    position: relative;
    overflow: hidden;
}

.grid-img-bg {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.overlay-content {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0 0 8px 0;
}

.more-count {
    color: #fff;
    font-size: 24px;
    font-weight: bold;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

.card-menu {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    padding: 10px 0px;
}

.menu-icon {
    width: 24px;
    height: 24px;
}

.line {
    width: 100%;
    height: 10px;
    background-color: #F1F1F1;
    
}

.image-container {
    position: relative;
    width: 100%;
    height: 551px;
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
    cursor: grab;
}

.image-container:active {
    cursor: grabbing;
}

/* .card-img-icon {
    width: 100%;
    height: auto;
    max-height: 551px;
    object-fit: contain;
    transition: transform 0.3s ease;
    user-select: none;
    -webkit-user-drag: none;
    border-radius: 8px;
} */

.image-indicators {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 10;
    background: rgba(0, 0, 0, 0.3);
    padding: 4px 8px;
    border-radius: 12px;
}

.image-indicators span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.5);
    transition: all 0.3s ease;
}

.image-indicators span.active {
    background: white;
    transform: scale(1.2);
}

.card-group {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    background-color: #F1F1F1;
    width: 95%;
    margin-top: 8px;
    border-radius: 8px;
}

.group-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #F1F1F1;
    margin-left: 10px;
    width: 95%;
    padding: 5px 0px;
}

.group-head {
    display: flex;
    align-items: center;
    justify-content: flex-start;
}

.group-name {
    display: flex;
    align-items: center;
}

.group-avatar {
    width: 37px;
    height: 37px;
    border-radius: 10px;
}

.group-name {
    margin-left: 10px;
}

.group-num {
    display: flex;
    align-items: center;
    margin-right: 10px;
    gap: 10px;
}

.group1 {
    width: 20px;
    height: 20px;
    margin-left: 10px;
}

.group2 {
    width: 7px;
    height: 14px;
}

.menu-div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    transition: opacity 0.3s ease;
}

.menu-div.loading {
    opacity: 0.6;
    pointer-events: none;
}

.menu-text {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}

.more-text {
    color: #3D8AF5;
    cursor: pointer;
    margin-left: 2px;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2;
    /* 137.5% */
}

.text-link {
    color: #3D8AF5;
    text-decoration: underline;
    cursor: pointer;
    word-break: break-all;
    font-size: inherit;
    font-family: inherit;
}


.filter {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1000;
    background-color: #FFF;
    border-radius: 20px 20px 0 0;
    box-shadow: 0 -2px 16px rgba(0, 0, 0, 0.08);
    padding: 10px 0 30px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    animation: none;
    gap: 25px;
}

/* 进入和离开动画 */
.slide-up-enter-active,
.slide-up-leave-active {
    transition: transform 0.3s cubic-bezier(.25, .8, .25, 1), opacity 0.3s;
}

.slide-up-enter-from,
.slide-up-leave-to {
    transform: translateY(100%);
    opacity: 0;
}

.slide-up-enter-to,
.slide-up-leave-from {
    transform: translateY(0);
    opacity: 1;
}

.fileter-line {
    background-color: #6E6E6E;
    width: 9%;
    height: 4px;
    border-radius: 10px;

}

.cancel {
    display: flex;
    background-color: #EDEDED;
    border-radius: 20px;
    width: 85%;
    align-items: center;
    justify-content: center;
    padding: 10px 0px;
    cursor: pointer;
}

.filter-menu { 
    cursor: pointer;
}
.filter-menu.active {
    color: #3D8AF5;
    font-weight: bold;
}

.topic-item-text.active-topic {
    background: #3D8AF5;
    color: #fff;
    border-radius: 18px;
}

.community-header {
   width: 100%;
   display: flex;
   flex-direction: column;
   align-items: center;
   justify-content: center;
}
.top{
    width: 100%;
    height: 300px;
}
.newTop {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.newTopBg{
    width: 100%;
    height: 100%;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
}

.back-arrow {
    position: absolute;
    top: 16px;
    left: 16px;
    width: 36px;
    height: 36px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.3s;
    z-index: 10;
}

.back-arrow:hover {
    background: rgba(0, 0, 0, 0.5);
}

.back-icon {
    width: 18px;
    height: 18px;
    filter: brightness(0) invert(1);
}

.center {
    width: 95%;
    margin: 0 auto;
    display: flex;
    align-items: end;
    margin-top: -28px;
}

.newHeader {
    border-radius: 16px;
    border: 0 solid #FFF;
    width: 80px;
    height: 80px;
    position: relative;
}

.community-info {
    margin-left: 10px;
    flex: 1;
    min-width: 0;
}

.community-name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 24px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
}

.people-info {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 300;
    line-height: normal;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 5px;
}
.people-num{
    display: flex;
    align-items: center;
}
.people-img{
    width: 20px;
    border-radius: 50px;
    border: 2px solid #FFF;
    margin-right: -6px;
    height: 20px;
}
.people-num-text{
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 300;
    line-height: normal;
}
.bottom {
    width: 95%;
    margin: 0 auto;
    margin-top: 10px;

    display: flex;
    align-items: center;
    justify-content: space-between;
}
.bottom-text{
    color: #555;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2;
}

.more-btn {
    color: #3D8AF5;
    cursor: pointer;
    font-weight: 500;
    margin-left: 2px;
}

.more-btn:hover {
    color: #2563eb;
}

/* 文本链接样式 */
.text-link {
    color: #3D8AF5;
    text-decoration: underline;
    cursor: pointer;
}

.text-link:hover {
    color: #2563eb;
    text-decoration: underline;
}
.group-icon2{
    width: 14px;
    height: 14px;
}
.line {
    width: 100%;
    height: 5px;
    background: #F6F6F6;
    margin-top: 10px;
    margin-bottom: 10px;
}

.gps {
    display: flex;
    width: 95%;
    flex-direction: column;
}

.gps-name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    margin-top: 10px;
}

.gps-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 10px;
}

.gps-icon {
    width: 60%;
}

.community-admin {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 15%;

    color: #000;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    white-space: nowrap;
    cursor: pointer;
}

.card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
    margin-top: 10px;
}

.new-sort {
    width: 20px;
    height: 20px;
}

.skeleton-avatar {
    width: 64px;
    height: 64px;
    border-radius: 10px;
    background: #eee;
    margin-right: 15px;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-topic {
    width: 60px;
    height: 32px;
    border-radius: 18px;
    background: #eee;
    margin-right: 10px;
    display: inline-block;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-card {
    width: 95%;
    margin: 20px auto 0 auto;
    background: #fff;
    border-radius: 10px;
    padding: 16px;
    box-sizing: border-box;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-header {
    width: 120px;
    height: 20px;
    background: #eee;
    border-radius: 10px;
    margin-bottom: 12px;
}

.skeleton-text {
    width: 100%;
    height: 16px;
    background: #eee;
    border-radius: 8px;
    margin-bottom: 12px;
}

.skeleton-img {
    width: 100%;
    height: 180px;
    background: #eee;
    border-radius: 10px;
    margin-bottom: 12px;
}

.skeleton-footer {
    width: 60%;
    height: 16px;
    background: #eee;
    border-radius: 8px;
}

@keyframes skeleton-loading {
    0% {
        background-color: #eee;
    }

    50% {
        background-color: #f5f5f5;
    }

    100% {
        background-color: #eee;
    }
}

.card-swiper {
    width: 100%;
    /* height: 551px; */
}

/* Swiper 分页小圆点样式 */
:deep(.swiper-pagination-bullet) {
    background: #3D8AF5;
    opacity: 0.5;
}

:deep(.swiper-pagination-bullet-active) {
    background: #3D8AF5;
    opacity: 1;
}

/* 触底加载指示器样式 */
.load-more-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    gap: 10px;
    background: #fff;
    margin: 10px 0;
    border-radius: 8px;
}

.loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #3D8AF5;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

.loading-text {
    color: #666;
    font-size: 14px;
    font-family: "PingFang SC";
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

/* 非官方社区弹窗样式 */
:deep(.unofficial-community-dialog) {
    max-width: 85vw;
    width: 340px;
    border-radius: 24px !important;
    padding: 0;
}

:deep(.unofficial-community-dialog .el-message-box__header) {
    padding: 28px 24px 20px;
    border-bottom: none;
    text-align: center;
}

:deep(.unofficial-community-dialog .el-message-box__title) {
    font-size: 20px !important;
    font-weight: 600 !important;
    color: #000 !important;
    font-family: "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif !important;
    width: 100% !important;
    display: block !important;
    text-align: center !important;
}

:deep(.unofficial-community-dialog .el-message-box__header) {
    display: flex !important;
    justify-content: center !important;
}
:deep(.unofficial-community-dialog .el-message-box__content) {
    padding: 0 24px;
    max-height: 60vh;
    overflow-y: auto;
}

:deep(.unofficial-community-dialog .el-message-box__message) {
    font-size: 15px;
    line-height: 1.7;
    color: #333;
    text-align: left;
    font-family: "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif;
}

/* 弹窗内容样式 */
:deep(.unofficial-dialog-content) {
    text-align: left;
}

:deep(.unofficial-dialog-content .intro-text) {
    margin: 0 0 20px 0;
    font-size: 18px;
    line-height: 1.7;
    color: #000;
}

:deep(.unofficial-dialog-content .section) {
    margin-bottom: 20px;

}

:deep(.unofficial-dialog-content .section:last-child) {
    margin-bottom: 0;
}

:deep(.unofficial-dialog-content .section-title) {
    margin: 0 0 8px 0;
    font-size: 16px;
    font-weight: 600;
    color: #000;
    line-height: 1.5;
}

:deep(.unofficial-dialog-content .section-text) {
    margin: 0;
    font-size: 16px;
    line-height: 1.7;
    color: #000;
}

/* :deep(.unofficial-community-dialog .el-message-box__btns) {
    padding: 24px 24px 28px;
    display: flex;
    outline: none;
    justify-content: center;
} */

:deep(.unofficial-community-dialog .el-button--primary) {
    width: 100%;
    height: 48px;
    background: #3D8AF5;
    border-color: #3D8AF5;
    border-radius: 24px;
    font-size: 17px;
    font-weight: 500;
    font-family: "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif;
    box-shadow: none;
}


</style>

<!-- 全局样式 - 用于覆盖 Element Plus 的默认样式 -->
<style>
.unofficial-community-dialog .el-message-box__header {
    text-align: center !important;
    display: flex !important;
    justify-content: center !important;
}

.unofficial-community-dialog .el-message-box__title {
    text-align: center !important;
    width: 100% !important;
    padding: 15px 0 10px;
}
.unofficial-community-dialog{
    border-radius: 14px;
}
.unofficial-community-dialog .el-message-box__btns{
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 0 10px;
}
.unofficial-community-dialog .el-message-box__content{
    max-height: 400px;
    overflow-y: scroll;
}
.unofficial-community-dialog .section-title{
    font-weight: bold;
    color: #000;
}
.unofficial-community-dialog .section{
    margin: 20px 0;
}
</style>
