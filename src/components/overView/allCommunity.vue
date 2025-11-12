<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getAllCommunityList, getTopicList, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { useAuthProvider } from '@/composables/useAuth'
import AuthUserName from '@/components/common/AuthUserName.vue'
import postCard from './components/postCard.vue'

const router = useRouter()

// 认证信息提供者
const { authList, loading: authLoading, error: authError, fetchAuthList } = useAuthProvider()

// 社区相关的状态和逻辑
const communityList = ref([])
const loading = ref(false)
const selectedCommunityId = ref(null) // 当前选中的社区ID
const topicList = ref([]) // 话题列表
const topicLoading = ref(false) // 话题加载状态

// 帖子列表相关的状态
const postList = ref([]) // 帖子列表
const postLoading = ref(false) // 帖子加载状态

// 排序相关状态
const showSortMenu = ref(false) // 控制排序菜单显示
const sortField = ref(1) // 1:最热, 2:最新（默认最新）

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

// 筛选器选项列表
const filterItems = ref([
    { id: 1, name: '社区主页' },
    { id: 2, name: '社区概览' },
    { id: 3, name: '社区主' },
    { id: 4, name: '社区群组' },
    { id: 5, name: '社区大v' },
    { id: 6, name: '社区成员' }
])
const selectedFilterId = ref(1) // 默认选中第一个筛选器
const selectedTopicId = ref('all') // 默认选中"全部"

// 点击筛选器
const handleFilterClick = (filterId) => {
    selectedFilterId.value = filterId
    
    // 如果点击的是"社区概览"（id为2），跳转到 homeView 并传递社区ID
    if (filterId === 2) {
        if (selectedCommunityId.value) {
            router.push({
                name: 'home',
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    } 
    // 如果点击的是"社区主"（id为3），跳转到 communityAdmin 页面
    else if (filterId === 3) {
        if (selectedCommunityId.value) {
            router.push({
                name: 'communityAdmin',
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    } 
    // 如果点击的是"社区群组"（id为4），跳转到 communityList 页面，类型为 group
    else if (filterId === 4) {
        if (selectedCommunityId.value) {
            router.push({
                name: 'communityList',
                params: { type: 'group' },
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    }
    // 如果点击的是"社区大v"（id为5），跳转到 communityList 页面，类型为 vip
    else if (filterId === 5) {
        if (selectedCommunityId.value) {
            router.push({
                name: 'communityList',
                params: { type: 'vip' },
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    }
    // 如果点击的是"社区成员"（id为6），跳转到 communityList 页面，类型为 member
    else if (filterId === 6) {
        if (selectedCommunityId.value) {
            router.push({
                name: 'communityList',
                params: { type: 'member' },
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    }
    else {
        // TODO: 根据其他筛选器类型加载不同内容
        console.log('选中筛选器:', filterId)
    }
}

// 点击话题
const handleTopicClick = (topicId) => {
    selectedTopicId.value = topicId
    // 重新加载帖子列表，根据选中的话题筛选
    if (selectedCommunityId.value) {
        fetchPostList(selectedCommunityId.value, topicId)
    }
}

// 替换 OSS 地址
const replaceOssUrl = (url) => {
    if (!url) return ''
    return url.replace(url.split('/n')[0], BASE_OSS_URL)
}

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
    userId: item.userId || item.userName,
    authTypeInfo: processAuthInfo(item.authTypeInfo),
    communityName: item.communityName,
    communityId: selectedCommunityId.value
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

// 获取话题列表
const fetchTopicList = async (communityId) => {
    try {
        topicLoading.value = true
        const params = {
            communityId,
            page: 1,
            limit: 7
        }
        
        // 如果有选择排序方式，添加 sortFieId 参数
        if (sortField.value) {
            params.sortField = sortField.value
        }
        
        const response = await getTopicList(params)
        
        if (response?.data?.content?.data) {
            const data = response.data.content.data
            // 过滤出有效的话题数据
            topicList.value = data.filter(topic => topic && topic.topicName).map(topic => ({
                id: topic.primaryId || topic._id,
                name: topic.topicName
            }))
            console.log('话题列表数据:', topicList.value)
        }
    } catch (error) {
        console.error('获取话题列表失败:', error)
    } finally {
        topicLoading.value = false
    }
}

// 获取社区列表
const fetchCommunityList = async () => {
    try {
        loading.value = true
        const response = await getAllCommunityList(7)
        
        if (response?.data?.content?.data?.list) {
            const list = response.data.content.data.list
            // 处理 OSS 地址
            communityList.value = list.map(item => ({
                ...item,
                headUrl: replaceOssUrl(item.headUrl),
                id: item.id,
                name: item.name
            }))
            console.log('社区列表数据:', communityList.value)
            
            // 自动选择第一个社区并获取其话题和帖子
            if (communityList.value.length > 0) {
                const firstCommunityId = communityList.value[0].id
                selectedCommunityId.value = firstCommunityId
                fetchTopicList(firstCommunityId)
                fetchPostList(firstCommunityId, selectedTopicId.value)
            }
        }
    } catch (error) {
        console.error('获取社区列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 获取帖子列表
const fetchPostList = async (communityId, topicId = null) => {
    try {
        postLoading.value = true
        
        const params = {
            page: 1,
            size: 20,
            sortField: 2, // 固定为2（最新），不受话题排序影响
            communityId: communityId
        }
        
        // 如果选中了话题，添加话题参数
        if (topicId && topicId !== 'all') {
            const selectedTopic = topicList.value.find(t => t.id === topicId)
            if (selectedTopic && selectedTopic.name) {
                params.topics = [selectedTopic.name]
            }
        }
        
        const response = await getCommunityListNew(params)
        
        if (response?.data?.content?.data) {
            const data = response.data.content.data
            const communityList = Object.values(data)
            
            // 确保数据存在且为数组
            const articles = communityList[3]
            
            // 检查 articles 是否是有效的数组
            if (articles && Array.isArray(articles) && articles.length >= 0) {
                postList.value = articles.map(mapArticleData)
            } else {
                postList.value = []
            }
        } else {
            postList.value = []
        }
    } catch (error) {
        console.error('获取帖子列表失败:', error)
        postList.value = []
    } finally {
        postLoading.value = false
    }
}

// 点击社区项
const handleCommunityClick = (communityId) => {
    selectedCommunityId.value = communityId
    fetchTopicList(communityId)
    fetchPostList(communityId, selectedTopicId.value)
}

// 帖子卡片事件处理

// 跳转到下载页面（与 homeView 保持一致）
const goDownload = (articleId = null) => {
    // URL 参数名为 communityId，但实际传递的是 articleId
    // 如果有文章 ID，则使用文章 ID；否则传空
    const paramValue = articleId || ''
    const downloadUrl = `https://simitalk.top/appdownload?communityId=${paramValue}`
    window.open(downloadUrl, '_blank')
}

const goToDetails = (item) => {
    // 立即滚动到顶部，确保用户看到滚动效果
    window.scrollTo({
        top: 0,
        behavior: 'instant'
    })
    // 跳转到帖子详情页面
    router.push({ name: 'articledetail', params: { id: item.articleId } })
}

// 点击关注按钮 - 跳转到下载页面（与 homeView 保持一致）
const handleFollow = (item) => {
    goDownload(item.articleId)
}

// 点击菜单按钮 - 跳转到下载页面（与 homeView 保持一致）
const handleMenu = (item) => {
    goDownload(item.articleId)
}

// 处理操作按钮点击
const handleAction = (item, type) => {
    console.log('Action:', type, item)
    // 这里可以添加具体的操作逻辑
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

// 排序相关函数
const handleSortClick = () => {
    showSortMenu.value = true
}

const handleSortChange = (type) => {
    if (type === 'hot') {
        sortField.value = 1 // 最热
    } else if (type === 'new') {
        sortField.value = 2 // 最新
    }
    
    showSortMenu.value = false
    
    // 只重新加载话题列表
    if (selectedCommunityId.value) {
        fetchTopicList(selectedCommunityId.value)
    }
}

const closeSortMenu = () => {
    showSortMenu.value = false
}

// 点击用户信息 - 跳转到 communityAdmin 展示用户数据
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

onMounted(() => {
    fetchCommunityList()
    fetchAuthList() // 获取认证信息
})
</script>

<template>
    <div class="community">
        <div class="community-content">
            <div class="community-list">
                <div 
                    v-for="community in communityList" 
                    :key="community.id"
                    class="community-item"
                    :class="{ 'active': selectedCommunityId === community.id }"
                    @click="handleCommunityClick(community.id)"
                >
                    <div class="community-item-img-wrapper">
                        <img 
                            :src="community.headUrl" 
                            class="community-item-img"
                            :alt="community.name"
                        >
                    </div>
                    <div class="community-item-text">
                        <AuthUserName 
                            :userNick="community.name" 
                            :userId="community.id"
                            :authType="'community'"
                            size="small"
                        />
                    </div>
                </div>
            </div>
            <div class="more-community">
                更多
            </div>
        </div>
        <div class="community-fillter">
            <div 
                v-for="item in filterItems" 
                :key="item.id" 
                class="community-fillter-item"
                :class="{ 'active': selectedFilterId === item.id }"
                @click="handleFilterClick(item.id)"
            >
                {{ item.name }}
            </div>
        </div>
        <div class="topic-fillter">
                <div class="topic-all">
                    社区话题
                </div>
                <div class="topic-img" @click="handleSortClick">
                    <img src="@/assets/images/new-sort.png" class="topic-img">
                </div>
            </div>
        <div class="community-topic">
            <div class="topic-list">
                <div 
                    class="all-topic"
                    :class="{ 'active': selectedTopicId === 'all' }"
                    @click="handleTopicClick('all')"
                >
                    全部
                </div>
                <div 
                    v-for="topic in topicList" 
                    :key="topic.id" 
                    class="topic-item"
                    :class="{ 'active': selectedTopicId === topic.id }"
                    @click="handleTopicClick(topic.id)"
                >
                    {{ topic.name }}
                </div>
            </div>
            <div class="more-topic">
                更多
            </div>
        </div>
        <div class="community-card">
            <div v-if="postLoading" class="loading-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">加载中...</span>
            </div>
            <div v-else-if="postList.length > 0" class="post-list">
                <postCard 
                    v-for="(item, index) in postList" 
                    :key="index"
                    :item="item"
                    :processTextWithLinks="processTextWithLinks"
                    @userClick="goToPersonalCenter"
                    @follow="handleFollow"
                    @menu="handleMenu"
                    @details="() => goToDetails(item)"
                    @action="(type) => handleAction(item, type)"
                    @imagePreview="handleImagePreview"
                />
            </div>
            <div v-else class="empty-state">
                暂无帖子
            </div>
        </div>
    </div>

    <!-- 底部排序菜单 -->
    <transition name="fade">
        <div v-if="showSortMenu" class="sort-menu-mask" @click="closeSortMenu">
            <transition name="slide-up">
                <div v-if="showSortMenu" class="sort-menu-content" @click.stop>
                    <div class="sort-menu-item" @click="handleSortChange('hot')">
                        最热
                    </div>
                    <div class="sort-menu-item" @click="handleSortChange('new')">
                        最新
                    </div>
                    <div class="sort-menu-item sort-menu-cancel" @click="closeSortMenu">
                        取消
                    </div>
                </div>
            </transition>
        </div>
    </transition>
    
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
.community {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.community-content {
    width: 95%;
    /* margin-top: 20px; */
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    z-index: 2;
}
.community-list{
    display: flex;
    gap: 10px;
    flex: 1;
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE 和 Edge */
    scroll-behavior: smooth;
    min-width: 0;
}

.community-list::-webkit-scrollbar {
    display: none;
}

.placeholder {
    text-align: center;
    padding: 40px 20px;
    color: #999;
    font-size: 16px;
}
.community-item{
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 5px;
    flex-shrink: 0; /* 防止收缩 */
    cursor: pointer;
    padding: 5px;
    position: relative;
    transition: all 0.3s;
}


/* 图片包裹容器 */
.community-item-img-wrapper {
    width: 60px;
    height: 60px;
    position: relative;
    z-index: 1;
    border-radius: 10px;
    overflow: hidden;
}

/* 图片 */
.community-item-img{
    width: 100%;
    height: 100%;
    border-radius: 10px;
    display: block;
    transition: all 0.3s;
}

/* 未选中时的遮罩层 */
.community-item:not(.active) .community-item-img-wrapper::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 10px;
    transition: all 0.3s;
    pointer-events: none;
}

.community-item.active .community-item-text {
    /* color: #3D8AF5; */
    position: relative;
    z-index: 1;
}
.community-item-text{
    color: #000;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    white-space: nowrap; /* 防止文字换行 */
    overflow: hidden; /* 隐藏溢出内容 */
    text-overflow: ellipsis; /* 显示省略号 */
    max-width: 80px; /* 限制最大宽度 */
    transition: color 0.3s; /* 添加颜色过渡效果 */
}
.more-community{
    flex-shrink: 0; /* 防止收缩 */
    white-space: nowrap; /* 防止文字换行 */
    color: #000;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    cursor: pointer;
    position: relative;
    color: #3D8AF5;
}
.community-fillter{
    display: flex;
    gap: 20px;
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE 和 Edge */
    scroll-behavior: smooth;
    min-width: 0;
    width: 100%;
    padding: 10px 10px;

   
}

.community-fillter::-webkit-scrollbar {
    display: none;
}

.community-fillter-item{
    flex-shrink: 0; /* 防止收缩 */
    white-space: nowrap; /* 防止文字换行 */
    color: #3D8AF5;
    font-family: "PingFang SC";
    font-size: 18px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    cursor: pointer;
    transition: all 0.3s;
    padding: 5px 15px;
    border-radius: 20px;
    border: 1px solid #3D8AF5;
    background: transparent;
}

.community-fillter-item.active {
    background: #3D8AF5;
    color: #FFFFFF;
}
.topic-fillter{
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
}
.topic-img{
    width: 20px;
    height: 20px;
}
.topic-all{
    color: #1A1A1A;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
}
.community-topic {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    gap: 10px;
    margin: 15px auto 0;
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
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE 和 Edge */
    scroll-behavior: smooth;
    min-width: 0;
}

/* 隐藏滚动条 - Webkit 浏览器 (Chrome, Safari) */
.topic-list::-webkit-scrollbar {
    display: none;
}

.all-topic {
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
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.3s;
}

.all-topic.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.community-topic .topic-item {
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
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.3s;
}

.community-topic .topic-item.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.community-topic .more-topic {
    color: #3D8AF5;
    text-align: center;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
    white-space: nowrap;
    position: relative;
}

.community-card {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 20px;
}

.post-list {
    width: 100%;
    display: flex;
    flex-direction: column;
}

.loading-indicator {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px;
    gap: 10px;
}

.loading-spinner {
    width: 30px;
    height: 30px;
    border: 3px solid #f3f3f3;
    border-top: 3px solid #3D8AF5;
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

.empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    color: #999;
    font-size: 16px;
}

/* 排序菜单样式 */
.sort-menu-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    align-items: flex-end;
}

.sort-menu-content {
    width: 100%;
    background-color: #fff;
    border-radius: 20px 20px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
}

.sort-menu-item {
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    color: #333;
    cursor: pointer;
  
}

.sort-menu-item:active {
    background-color: #f5f5f5;
}

.sort-menu-cancel {
    color: #666;
    margin-top: 8px;
    border-bottom: none;
}

/* 淡入淡出动画 */
.fade-enter-active, .fade-leave-active {
    transition: opacity 0.3s;
}

.fade-enter-from, .fade-leave-to {
    opacity: 0;
}

/* 上滑动画 */
.slide-up-enter-active, .slide-up-leave-active {
    transition: transform 0.3s ease-out;
}

.slide-up-enter-from, .slide-up-leave-to {
    transform: translateY(100%);
}

/* 为排序图标添加点击效果 */
.topic-img {
    cursor: pointer;
    transition: opacity 0.2s;
}

.topic-img:active {
    opacity: 0.6;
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

