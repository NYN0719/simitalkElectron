<script setup>
import { ref, onMounted, onUnmounted, defineProps } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import postCard from '@/components/overView/components/postCard.vue'
import { BASE_OSS_URL } from '@/config'

const { t } = useI18n()
const router = useRouter()

defineProps({
    userId: String
})

const activeSort = ref('latest') // latest, hot
const userPosts = ref([])
const loading = ref(false)
const page = ref(1)
const pagesize = ref(10)
const hasMore = ref(true)
const isLoadingMore = ref(false)
let scrollTimer = null
const lastLoadTime = ref(0)

// 切换排序
const switchSort = (sort) => {
    activeSort.value = sort
    page.value = 1
    hasMore.value = true
    fetchUserPosts(false)
}

// URL处理工具函数
const replaceOssUrl = (url) => url ? url.replace(url.split('/n')[0], BASE_OSS_URL) : url

// 处理图片数组
const processImages = (images) => {
    if (!images) return []
    return Array.isArray(images) 
        ? images.map(replaceOssUrl)
        : [images].filter(Boolean).map(replaceOssUrl)
}

// 处理认证信息
const processAuthInfo = (authInfo) => {
    if (!authInfo) return null
    return {
        authType: authInfo.authType,
        color: authInfo.color,
        iconUrl: replaceOssUrl(authInfo.iconUrl)
    }
}

// 数据映射函数
const mapArticleData = (item) => ({
    userHeadUrl: replaceOssUrl(item.userHeadUrl),
    userNick: item.userNick,
    relativeTime: item.relativeTime,
    contentPreview: item.contentPreview,
    topics: item.topics,
    thumbnailImages: processImages(item.thumbnailImages),
    likeCount: item.likeCount,
    commentCount: item.commentCount,
    forwardCount: item.forwardCount,
    browseCount: item.browseCount,
    articleId: item.articleId,
    content: item.content,
    groupName: item.groupName,
    groupHeadUrl: replaceOssUrl(item.groupHeadUrl),
    groupCurrenPersonNum: item.groupCurrenPersonNum,
    userName: item.userName,
    authTypeInfo: processAuthInfo(item.authTypeInfo)
})

// 识别和处理链接的工具函数
const processTextWithLinks = (text) => {
    if (!text) return text
    
    const urlRegex = /(https?:\/\/[^\s]+|ftp:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/g
    
    return text.replace(urlRegex, (url) => {
        let fullUrl = url
        if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('ftp://')) {
            fullUrl = 'https://' + url
        }
        
        return `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer" class="text-link">${url}</a>`
    })
}

// 获取用户动态列表
const fetchUserPosts = async (isAppend = false) => {
    if (loading.value) return
    
    try {
        loading.value = true
        if (isAppend) isLoadingMore.value = true
        
        // TODO: 调用API获取用户动态
        // const params = {
        //     userId: userId,
        //     page: page.value,
        //     size: pagesize.value,
        //     sortField: activeSort.value === 'latest' ? 1 : 2
        // }
        // const response = await getUserPosts(params)
        
        // 模拟数据
        const mockData = []
        
        if (isAppend) {
            userPosts.value = [...userPosts.value, ...mockData]
        } else {
            userPosts.value = mockData
        }
        
        hasMore.value = mockData.length === pagesize.value
    } catch (error) {
        console.error('获取用户动态失败:', error)
        if (!isAppend) {
            userPosts.value = []
        }
        hasMore.value = false
    } finally {
        loading.value = false
        isLoadingMore.value = false
    }
}

// 节流函数
const throttle = (func, delay) => {
    return (...args) => {
        if (scrollTimer) return
        scrollTimer = setTimeout(() => {
            func.apply(this, args)
            scrollTimer = null
        }, delay)
    }
}

// 滚动事件处理
const handleScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const windowHeight = window.innerHeight
    const docHeight = document.documentElement.scrollHeight
    
    if (!loading.value && !isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) {
        if (Date.now() - lastLoadTime.value < 1500) {
            return
        }
        lastLoadTime.value = Date.now()
        
        const nextPage = page.value + 1
        page.value = nextPage
        
        setTimeout(() => {
            fetchUserPosts(true)
        }, 100)
    }
}

// 跳转到帖子详情
const goToDetails = (item) => {
    window.scrollTo({
        top: 0,
        behavior: 'instant'
    })
    router.push({ name: 'articledetail', params: { id: item.articleId } })
}

// 处理用户点击
const handleUserClick = () => {
    // 在个人中心页面，点击用户卡片不做任何操作
    console.log('当前在个人中心页面')
}

onMounted(() => {
    fetchUserPosts(false)
    window.addEventListener('scroll', throttle(handleScroll, 16))
})

onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
    <div class="user-dynamics">
        <div class="dynamics-header">
            <div class="header-title">{{ t('personalCenter.dynamic') }}</div>
            <div class="sort-tabs">
                <div 
                    class="sort-tab"
                    :class="{ active: activeSort === 'latest' }"
                    @click="switchSort('latest')"
                >
                    {{ t('personalCenter.latestSort') }}
                    <img 
                        v-if="activeSort === 'latest'"
                        src="@/assets/images/new-sort.png" 
                        class="sort-icon" 
                    />
                </div>
            </div>
        </div>

        <div class="posts-list">
            <postCard 
                v-for="(item, index) in userPosts" 
                :key="index"
                :item="item"
                :processTextWithLinks="processTextWithLinks"
                @userClick="handleUserClick"
                @details="goToDetails(item)"
                @action="goToDetails(item)"
            />
            
            <!-- 触底加载指示器 -->
            <div v-if="isLoadingMore" class="load-more-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">{{ t('personalCenter.loadingMore') }}</span>
            </div>

            <!-- 暂无数据 -->
            <div v-if="!loading && userPosts.length === 0" class="no-data">
                {{ t('personalCenter.noData') }}
            </div>
        </div>
    </div>
</template>

<style scoped>
.user-dynamics {
    display: flex;
    flex-direction: column;
    width: 100%;
    background-color: #FFFFFF;
    border-top: 5px solid #F1F1F1;
}

.dynamics-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px;
}

.header-title {
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 600;
}

.sort-tabs {
    display: flex;
    align-items: center;
    gap: 8px;
}

.sort-tab {
    display: flex;
    align-items: center;
    gap: 4px;
    color: #6E6E6E;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    cursor: pointer;
    transition: color 0.3s;
}

.sort-tab.active {
    color: #1A1A1A;
    font-weight: 500;
}

.sort-icon {
    width: 16px;
    height: 16px;
}

.posts-list {
    display: flex;
    flex-direction: column;
    width: 100%;
}

.load-more-indicator {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    gap: 10px;
}

.loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #3D8AF5;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

.loading-text {
    color: #666;
    font-size: 14px;
}

.no-data {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 40px 16px;
    color: #999;
    font-size: 14px;
}
</style>

