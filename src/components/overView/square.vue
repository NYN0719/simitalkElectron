<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch ,computed} from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getTopicList, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { useAuthProvider } from '@/composables/useAuth'
import postCard from './components/postCard.vue'
const router = useRouter()
const route = useRoute()

// 话题列表容器的ref
const topicListRef = ref(null)

const { t } = useI18n()

// 认证信息提供者
const { authList, loading: authLoading, error: authError, fetchAuthList } = useAuthProvider()

const topicList = ref([])
const topicLoading = ref(false) // 话题列表加载状态
const loading = ref(false) // 帖子列表加载状态
const activeTab = ref('newest') // 默认选中"最新"
const selectedTopicId = ref(null) // 选中的话题ID
const externalTopicName = ref('') // 从路由带入的话题名
const userInfo = ref([]) // 帖子列表数据
const page = ref(1)
const pagesize = ref(10)
const sortField = ref(1) // 1:最新,2:最热
const hasMore = ref(true) // 是否还有更多数据
const isLoadingMore = ref(false) // 是否正在加载更多
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
let scrollTimer = null // 滚动节流定时器

// 图片预览相关
const showImagePreview = ref(false)
const previewImageUrl = ref('')
const previewImageList = ref([])
const currentPreviewIndex = ref(0)

// 监听图片预览状态，控制 header-top-sticky、scroll-buttons 的显示和背景滚动
watch(showImagePreview, (newVal) => {
    const headerTop = document.querySelector('.header-top-sticky')
    const scrollButtons = document.querySelector('.scroll-buttons')
    
    if (headerTop) {
        if (newVal) {
            headerTop.style.display = 'none'
        } else {
            headerTop.style.display = ''
        }
    }
    
    if (scrollButtons) {
        if (newVal) {
            scrollButtons.style.display = 'none'
        } else {
            scrollButtons.style.display = ''
        }
    }
    
    // 控制背景内容滚动
    if (newVal) {
        document.body.style.overflow = 'hidden'
    } else {
        document.body.style.overflow = ''
    }
})

// 切换标签
const switchTab = (tab) => {
    activeTab.value = tab
    selectedTopicId.value = null // 切换标签时清除话题选中状态
    
    // 根据标签切换排序字段
    if (tab === 'newest') {
        sortField.value = 1 // 最新
    } else if (tab === 'hottest') {
        sortField.value = 2 // 最热
    }
    
    // 重置并重新加载数据
    page.value = 1
    hasMore.value = true
    fetchCommunityList(false, false)
}

// 选择话题
const selectTopic = (topicId) => {
    selectedTopicId.value = topicId
    activeTab.value = null // 选择话题时清除标签选中状态
    
    // 重置并重新加载数据
    page.value = 1
    hasMore.value = true
    fetchCommunityList(false, false)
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
    images: processImages(item.imagesPreview), // 添加原图字段映射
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
    userId: item.userId || item.userName, // 使用userId，如果没有则使用userName
    authTypeInfo: processAuthInfo(item.authTypeInfo),
    communityName: item.communityName,
    communityId: item.communityId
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

// 跳转到话题页面
const goToTopicPage = () => {
    router.push({ name: 'topic' })
}

// 获取话题列表
const fetchTopicList = async () => {
    try {
        topicLoading.value = true
        const response = await getTopicList({page: 1, limit:9999 })
        if (response.data?.content?.data) {
            const data = response.data.content.data

            // 过滤出有 topicName 的话题
            topicList.value = data.filter(topic => topic && topic.topicName)
        }
    } catch (error) {
        console.error('获取话题列表失败:', error)
    } finally {
        topicLoading.value = false
    }
}

// 获取社区帖子列表
const fetchCommunityList = async (isOfficial = false, isAppend = false) => {
    if (loading.value) return
    
    try {
        loading.value = true
        if (isAppend) isLoadingMore.value = true
        
        const params = {
            page: page.value,
            size: pagesize.value,
            sortField: sortField.value,
            // communityId: communityId.value
        }
        // 如果选中了话题，添加话题参数
        if (selectedTopicId.value) {
            const selectedTopic = topicList.value.find(t => (t.primaryId || t._id) === selectedTopicId.value)
            if (selectedTopic && selectedTopic.topicName) {
                params.topics = [selectedTopic.topicName]
            }
        } else if (externalTopicName.value) {
            // 来自话题页的外部话题过滤
            params.topics = [externalTopicName.value]
        }
        const response = await getCommunityListNew(params)

        if (response?.data?.content?.data) {
            const data = response.data.content.data
            const communityList = Object.values(data)
            
            // 确保数据存在且为数组
            const articles = communityList[3]
            
            // 检查 articles 是否是有效的数组
            if (articles && Array.isArray(articles) && articles.length >= 0) {
                const newList = articles.map(mapArticleData)
                
                if (isAppend) {
                    // 追加数据
                    userInfo.value = [...userInfo.value, ...newList]
                } else {
                    // 替换数据
                    userInfo.value = newList
                }
                
                // 判断是否还有更多数据
                hasMore.value = newList.length === pagesize.value
            } else {
                // 如果没有有效数据
                if (!isAppend) {
                    userInfo.value = []
                }
                hasMore.value = false
            }
        } else {
            if (!isAppend) {
                userInfo.value = []
            }
            hasMore.value = false
        }
    } catch (error) {
        console.error('获取帖子列表失败:', error)
        if (!isAppend) {
            userInfo.value = []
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
    
    // 处理加载更多 - 添加更严格的防重复请求机制
    if (!loading.value && !isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) {
        // 防止快速连续触发
        if (Date.now() - lastLoadTime.value < 1500) { // 1.5秒内只允许触发一次
            return
        }
        lastLoadTime.value = Date.now()
        
        // 确保分页逻辑正确，避免重置到第一页
        const nextPage = page.value + 1
        page.value = nextPage
        
        // 延迟一点时间再开始加载，让用户看到加载指示器
        setTimeout(() => {
            fetchCommunityList(false, true) // 用于加载更多数据
        }, 100)
    }
}

// 跳转到下载页面（与 homeView 保持一致）
const goDownload = (articleId = null) => {
    // URL 参数名为 communityId，但实际传递的是 articleId
    // 如果有文章 ID，则使用文章 ID；否则传空
    const paramValue = articleId || ''
    const downloadUrl = `https://simitalk.top/appdownload?communityId=${paramValue}`
    window.open(downloadUrl, '_blank')
}

// 跳转到个人中心页面 - 跳转到 communityAdmin 展示用户数据
const goToPersonalCenter = (item) => {
    const userId = item.userId || item.userName
    const communityId = item.communityId
    if (!userId) {
        console.warn('用户ID不存在')
        return
    }
    // 跳转到 communityAdmin 页面，传递 userId
    router.push({
        name: 'communityAdmin',
        query: {
            userId: userId,
            communityId: communityId
        }
    })
}

// 处理关注按钮 - 改为跳转到下载页面（与 homeView 保持一致）
const handleFollow = (item) => {
    goDownload(item.articleId)
}

// 处理菜单按钮 - 改为跳转到下载页面（与 homeView 保持一致）
const handleMenu = (item) => {
    goDownload(item.articleId)
}

// 处理图片预览
const handleImagePreview = ({ item, imageUrl }) => {
    previewImageUrl.value = imageUrl
    // 使用原图 images 进行预览，如果没有则使用缩略图
    previewImageList.value = item.images || item.thumbnailImages || []
    currentPreviewIndex.value = previewImageList.value.findIndex(img => img === imageUrl)
    showImagePreview.value = true
}

// 关闭图片预览
const closeImagePreview = () => {
    showImagePreview.value = false
    previewImageUrl.value = ''
    previewImageList.value = []
    currentPreviewIndex.value = 0
}

// 切换图片
const switchImage = (direction) => {
    if (previewImageList.value.length <= 1) return
    
    if (direction === 'next') {
        currentPreviewIndex.value = (currentPreviewIndex.value + 1) % previewImageList.value.length
    } else {
        currentPreviewIndex.value = (currentPreviewIndex.value - 1 + previewImageList.value.length) % previewImageList.value.length
    }
    previewImageUrl.value = previewImageList.value[currentPreviewIndex.value]
}

// 触摸手势处理
const touchStartX = ref(0)
const touchStartY = ref(0)
const isDragging = ref(false)

const handleTouchStart = (event) => {
    touchStartX.value = event.touches[0].clientX
    touchStartY.value = event.touches[0].clientY
    isDragging.value = false
}

const handleTouchMove = (event) => {
    if (!isDragging.value) {
        const deltaX = Math.abs(event.touches[0].clientX - touchStartX.value)
        const deltaY = Math.abs(event.touches[0].clientY - touchStartY.value)
        if (deltaX > deltaY && deltaX > 10) {
            isDragging.value = true
        }
    }
}

const handleTouchEnd = (event) => {
    if (isDragging.value) {
        const deltaX = event.changedTouches[0].clientX - touchStartX.value
        const threshold = 50 // 滑动阈值
        
        if (Math.abs(deltaX) > threshold) {
            if (deltaX > 0) {
                switchImage('prev')
            } else {
                switchImage('next')
            }
        }
    }
    isDragging.value = false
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

// 滚动话题到可视区
const scrollTopicToView = (topicName) => {
    if (!topicName || !topicListRef.value) return
    
    // 使用多次nextTick确保DOM完全渲染
    nextTick(() => {
        nextTick(() => {
            // 找到对应的话题元素
            const topicItems = topicListRef.value?.querySelectorAll('.topic-item')
            if (!topicItems || topicItems.length === 0) return
            
            const targetTopic = Array.from(topicItems).find(item => {
                return item.textContent.trim() === topicName
            })
            
            if (targetTopic && topicListRef.value) {
                const container = topicListRef.value
                const containerRect = container.getBoundingClientRect()
                const topicRect = targetTopic.getBoundingClientRect()
                
                // 计算需要滚动的距离
                const scrollLeft = container.scrollLeft
                const topicLeft = topicRect.left - containerRect.left + scrollLeft
                const topicWidth = topicRect.width
                const containerWidth = containerRect.width
                
                // 如果话题不在可视区域内，滚动到可视区
                if (topicRect.left < containerRect.left || topicRect.right > containerRect.right) {
                    // 滚动到话题中心位置
                    const targetScrollLeft = topicLeft - (containerWidth / 2) + (topicWidth / 2)
                    container.scrollTo({
                        left: targetScrollLeft,
                        behavior: 'smooth'
                    })
                }
            }
        })
    })
}

const throttledHandleScroll = throttle(handleScroll, 16)

// 组件挂载时获取数据
onMounted(async () => {
    await Promise.all([
        fetchTopicList(),
        fetchAuthList() // 获取认证信息
    ])
    // 首次根据路由topicName过滤
    const topicName = localStorage.getItem('topicName')
    if (topicName) {
        externalTopicName.value = topicName
        activeTab.value = null
        // 清除URL中的topicName参数
        if (route.query.topicName) {
            const newQuery = { ...route.query }
            delete newQuery.topicName
            router.replace({ 
                path: route.path, 
                query: newQuery
            })
        }
        // 等待话题列表渲染完成后滚动到可视区
        await nextTick()
        scrollTopicToView(topicName)
    }
    fetchCommunityList(false, false)
    localStorage.removeItem('topicName') //移除本地缓存的
    // 添加滚动监听 - 使用 16ms 节流
    window.addEventListener('scroll', throttledHandleScroll)
})

// 监听路由 query 的话题名变化，保持与话题页点击逻辑一致
watch(() => route.query.topicName, async (newVal) => {
    if (typeof newVal === 'string' && newVal.trim()) {
        externalTopicName.value = newVal
        // 赋值后清除URL中的topicName参数
        const newQuery = { ...route.query }
        delete newQuery.topicName
        router.replace({ 
            path: route.path, 
            query: newQuery
        })
        // 等待话题列表渲染完成后滚动到可视区
        await nextTick()
        scrollTopicToView(newVal)
    } else {
        externalTopicName.value = ''
    }
    page.value = 1
    hasMore.value = true
    fetchCommunityList(false, false)
})
// 组件卸载时移除监听
onUnmounted(() => {
    window.removeEventListener('scroll', throttledHandleScroll)
})
const appSource = localStorage.getItem('appSource')
const headerTop = computed(() => {
    return appSource ? '58px' : '126px'
})
</script>

<template>
    <div class="square">
        <div class="topic" :style="{ top: headerTop }">
            <div class="topic-list" ref="topicListRef">
                <div 
                    class="topic-text" 
                    :class="{ active: activeTab === 'newest' }"
                    @click="switchTab('newest')"
                >
                    最新
                </div>
                <div 
                    class="topic-text" 
                    :class="{ active: activeTab === 'hottest' }"
                    @click="switchTab('hottest')"
                >
                    最热
                </div>
                <div 
                    v-for="topic in topicList" 
                    :key="topic.primaryId || topic._id" 
                    class="topic-item"
                    :class="{ active: selectedTopicId === (topic.primaryId || topic._id) || (!!externalTopicName && topic.topicName === externalTopicName) }"
                    @click="selectTopic(topic.primaryId || topic._id)"
                >
                    {{ topic.topicName }}
                </div>
            </div>
            <div class="more-topic" @click="goToTopicPage">
                更多
            </div>
        </div>
        <div class="square-content">
            <postCard 
                v-for="(item, index) in userInfo" 
                :key="index"
                :item="item"
                :processTextWithLinks="processTextWithLinks"
                @userClick="goToPersonalCenter"
                @follow="handleFollow"
                @menu="handleMenu"
                @details="goToDetails(item)"
                @action="goToDetails(item)"
                @imagePreview="handleImagePreview"
            />
            
            <!-- 触底加载指示器 -->
            <div v-if="isLoadingMore" class="load-more-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">加载更多...</span>
            </div>
        </div>
    </div>
    
    <!-- 图片预览弹窗 -->
    <transition name="fade">
        <div v-if="showImagePreview" class="preview-mask" @click.self="closeImagePreview">
            <div class="preview-container" 
                 @touchstart="handleTouchStart"
                 @touchmove="handleTouchMove"
                 @touchend="handleTouchEnd">
                <img :src="previewImageUrl" class="preview-img" @click.stop />
                
                <!-- 左右切换按钮 -->
                <button v-if="previewImageList.length > 1" 
                        class="preview-nav preview-prev" 
                        @click="switchImage('prev')"
                        @touchstart.stop>
                    ‹
                </button>
                <button v-if="previewImageList.length > 1" 
                        class="preview-nav preview-next" 
                        @click="switchImage('next')"
                        @touchstart.stop>
                    ›
                </button>
                
                <!-- 图片指示器 -->
                <div v-if="previewImageList.length > 1" class="preview-indicators">
                    <span v-for="(img, index) in previewImageList" 
                          :key="index"
                          :class="['indicator', { active: index === currentPreviewIndex }]"
                          @click="currentPreviewIndex = index; previewImageUrl = img">
                    </span>
                </div>
                
                <!-- 关闭按钮 -->
                <button class="preview-close" @click="closeImagePreview">×</button>
            </div>
        </div>
    </transition>
</template>

<style scoped>
.square {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
}

.topic {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: 10px;
    position: sticky;
    background: #FFFFFF;
    z-index: 9;
    padding: 10px;
}

.topic-list {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 10px;
    flex: 1;
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    /* 隐藏滚动条 */
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE 和 Edge */
    /* 平滑滚动 */
    scroll-behavior: smooth;
    /* 防止子元素收缩 */
    min-width: 0;
}

/* 隐藏滚动条 - Webkit 浏览器 (Chrome, Safari) */
.topic-list::-webkit-scrollbar {
    display: none;
}

 .topic-text {
    color: #1A1A1A;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    border-radius: 40px;
    background: #F5F5F5;
    padding: 8px 16px;
    flex-shrink: 0;
    /* 防止收缩 */
    white-space: nowrap;
    /* 防止文字换行 */
    cursor: pointer;
    transition: all 0.3s;
}

.topic-text.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.topic-item {
    color: #1A1A1A;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    border-radius: 40px;
    background: #F5F5F5;
    padding: 8px 16px;
    flex-shrink: 0;
    /* 防止收缩 */
    white-space: nowrap;
    /* 防止文字换行 */
    cursor: pointer;
    transition: all 0.3s;
}

.topic-item.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.more-topic {
    color: #3D8AF5;
    text-align: center;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
    /* 防止收缩 */
    white-space: nowrap;
    /* 防止文字换行 */
    position: relative;

}
.square-content{
    width: 100%;
    margin-top: 15px;
}

/* 触底加载指示器 */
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

/* 图片预览样式 */
.preview-mask {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    touch-action: none;
    overflow: hidden;
}

.preview-container {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.preview-img {
    max-width: 92vw;
    max-height: 86vh;
    object-fit: contain;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35);
    transition: transform 0.3s ease;
}

.preview-close {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    font-size: 22px;
    line-height: 36px;
    text-align: center;
    cursor: pointer;
    z-index: 10001;
}

/* 左右切换按钮 */
.preview-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    background: rgba(255, 255, 255, 0.15);
    border: none;
    color: white;
    font-size: 28px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10001;
    transition: background 0.3s ease;
    line-height: 1;
}

.preview-nav:hover {
    background: rgba(255, 255, 255, 0.25);
}

.preview-prev {
    left: 20px;
}

.preview-next {
    right: 20px;
}

/* 图片指示器 */
.preview-indicators {
    position: absolute;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 10001;
}

.indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
    cursor: pointer;
    transition: background 0.3s ease;
}

.indicator.active {
    background: white;
}

.indicator:hover {
    background: rgba(255, 255, 255, 0.7);
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>