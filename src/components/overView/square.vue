<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch ,computed} from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getTopicList, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import postCard from './components/postCard.vue'
const router = useRouter()
const route = useRoute()
const { t } = useI18n()


const loading = ref(false) // 帖子列表加载状态
const selectedTopicId = ref(null) // 选中的话题ID
const sortField = ref(1) // 1:最新,2:最热
const hasMore = ref(true) // 是否还有更多数据
const isLoadingMore = ref(false) // 是否正在加载更多
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
let scrollTimer = null // 滚动节流定时器
// 切换标签
const activeTab = ref('newest') // 默认选中"最新"
const switchTab = (tab,id) => {
    activeTab.value = tab
    selectedTopicId.value = null // 切换标签时清除话题选中状态
    communityDataList.value = []
    // 根据标签切换排序字段
    if (tab === 'newest') {
        sortField.value = 1 // 最新
    } else if (tab === 'hottest') {
        sortField.value = 2 // 最热
    }else {
        sortField.value =  null
        selectedTopicId.value = id
    }
    // 重置并重新加载数据
    page.value = 1
    hasMore.value = true
    fetchCommunityList(false, false)
}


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
const topicListRef = ref(null) //话题列表容器的ref
const topicList = ref([]) // 话题列表数据
const topicLoading = ref(false) // 话题列表加载状态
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
const communityDataList = ref([]) // 帖子列表数据
const page = ref(1)
const pagesize = ref(10)
const fetchCommunityList = async (isOfficial = false, isAppend = false) => {
    if (loading.value) return
    try {
        loading.value = true
        if (isAppend) isLoadingMore.value = true
        
        const params = {
            page: page.value,
            size: pagesize.value,
            sortField: sortField.value,
        }
        if(activeTab.value == 'newest' || activeTab.value =='hottest'){
            delete params.topics 
        }else{
            params.topics = [activeTab.value]
        }
        const response = await getCommunityListNew(params)
        const dataList = response?.data?.content?.data?.list
        if (dataList && dataList.length > 0) {
            communityDataList.value = [...communityDataList.value, ...dataList]
        } 
    } catch (error) {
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
//  从话题页面选择话题后进入首页，将选中的话题滚动到可视区
const scrollTopicFn = async () => {
    const topicName = localStorage.getItem('topicName')
    if (topicName) {
        activeTab.value = topicName
        sortField.value = null
        // 等待话题列表渲染完成后滚动到可视区
        await nextTick()
        scrollTopicToView(topicName)
        localStorage.removeItem('topicName') //移除本地缓存的
    }
}
// 组件挂载时获取数据
onMounted(async () => {
    await fetchTopicList()
    await scrollTopicFn() //
    fetchCommunityList(false, false)
    // 添加滚动监听 - 使用 16ms 节流
    window.addEventListener('scroll', throttledHandleScroll)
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
                    @click="switchTab('newest',1)"
                >
                    最新
                </div>
                <div 
                    class="topic-text" 
                    :class="{ active: activeTab === 'hottest' }"
                    @click="switchTab('hottest',2)"
                >
                    最热
                </div>
                <div 
                    v-for="(topic,index) in topicList" 
                    :key="index" 
                    class="topic-item"
                    :class="{ active: activeTab === topic.topicName }"
                    @click="switchTab(topic.topicName,topic.primaryId || topic._id)"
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
                v-for="(item, index) in communityDataList" 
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
    <!-- <transition name="fade">
        <div v-if="showImagePreview" class="preview-mask" @click.self="closeImagePreview">
            <div class="preview-container" 
                 @touchstart="handleTouchStart"
                 @touchmove="handleTouchMove"
                 @touchend="handleTouchEnd">
                <img :src="previewImageUrl" class="preview-img" @click.stop />
                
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
                <div v-if="previewImageList.length > 1" class="preview-indicators">
                    <span v-for="(img, index) in previewImageList" 
                          :key="index"
                          :class="['indicator', { active: index === currentPreviewIndex }]"
                          @click="currentPreviewIndex = index; previewImageUrl = img">
                    </span>
                </div>
                <button class="preview-close" @click="closeImagePreview">×</button>
            </div>
        </div>
    </transition> -->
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