<script setup>
import { ref, onMounted, onUnmounted ,nextTick} from 'vue'
import { useI18n } from 'vue-i18n'
import { getTopicList, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { useRouter,useRoute} from 'vue-router'
const router = useRouter()
const route = useRoute()

const { t } = useI18n()

const topicList = ref([])
const topicLoading = ref(false) // 话题列表加载状态
const loading = ref(false) // 帖子列表加载状态
const activeTab = ref('newest') // 默认选中"最新"
const selectedTopicId = ref(null) // 选中的话题ID
const userInfo = ref([]) // 帖子列表数据
const page = ref(1)
const pagesize = ref(10)
const sortField = ref(1) // 1:最新,2:最热
const hasMore = ref(true) // 是否还有更多数据
const isLoadingMore = ref(false) // 是否正在加载更多
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
let scrollTimer = null // 滚动节流定时器

// 卡片菜单数据数组
const cardMenuItems = ref([
    {
        type: 'like',
        icon: require('@/assets/images/nolike-icon.png'),
        countKey: 'likeCount',
        class: 'like'
    },
    {
        type: 'comment',
        icon: require('@/assets/images/comment-icon.png'),
        countKey: 'commentCount',
        class: 'comment'
    },
    {
        type: 'forward',
        icon: require('@/assets/images/forward-icon.png'),
        countKey: 'forwardCount',
        class: 'forward'
    },
    {
        type: 'hot',
        icon: require('@/assets/images/hot-icon.png'),
        countKey: 'browseCount',
        class: 'hot'
    }
])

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

// 判断是否显示更多内容
const showMoreContent = (item) => {
    return item.content && item.content.length > 300
}

// 获取话题列表
const fetchTopicList = async () => {
    try {
        topicLoading.value = true
        const response = await getTopicList()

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

// 跳转到下载页
const goDownload = (articleId) => {
    console.log('跳转到下载页:', articleId)
    // 这里可以添加跳转逻辑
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


// 组件挂载时获取数据
onMounted(() => {
    fetchTopicList()
    fetchCommunityList(false, false)
    
    // 添加滚动监听 - 使用 16ms 节流
    window.addEventListener('scroll', throttle(handleScroll, 16))
})

// 组件卸载时移除监听
onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
    <div class="square">
        <div class="topic">
            <div class="topic-list">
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
                    :class="{ active: selectedTopicId === (topic.primaryId || topic._id) }"
                    @click="selectTopic(topic.primaryId || topic._id)"
                >
                    {{ topic.topicName }}
                </div>
            </div>
            <div class="more-topic">
                更多
            </div>
        </div>
        <div class="square-content">
            <div class="card" v-for="(item, index) in userInfo" :key="index">
                <div class="card-header">
                    <div class="personal-info" @click="goDownload(item.articleId)">
                        <img v-lazy="item.userHeadUrl" class="avatar-img" />
                        <div class="name-time">
                            <div class="mark" v-if="item.authTypeInfo"
                                :style="{ borderColor: item.authTypeInfo.color }">
                                <img v-lazy="item.authTypeInfo.iconUrl" class="mark-img" />
                                <div class="name" :style="{ color: item.authTypeInfo.color }">
                                    {{ item.userNick }}
                                </div>
                            </div>
                            <div class="name" v-else>
                                {{ item.userNick }}
                            </div>
                            <div class="card-time">ID:{{ item.userName }}</div>
                            <div class="card-time">{{ item.relativeTime }}</div>
                        </div>
                    </div>
                    <div class="follow-info">
                        <div class="follow-btn" @click="goDownload(item.articleId)">
                            <span class="follow-text">{{ t('homeView.message.follow') }}</span>
                        </div>
                        <div class="card-menu-icon" @click="goDownload(item.articleId)">
                            <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                        </div>
                    </div>
                </div>
                <div class="card-text" @click="goToDetails(item)">
                    <div class="card-text-content" v-html="processTextWithLinks(item.contentPreview)">
                    </div>
                    <span v-if="showMoreContent(item)" class="more-text" @click.stop="goToDetails(item)">
                        ...More</span>
                    <!-- <br> -->
                    <div class="card-text-topic" v-for="(topic, idx) in item.topics" :key="idx">
                        <div class="Newtopic">#</div>{{ topic }}
                    </div>
                </div>
                <div class="card-img" v-if="item.thumbnailImages && item.thumbnailImages.length"
                    @click="goToDetails(item)">
                    <!-- 单张图片 -->
                    <div v-if="item.thumbnailImages.length === 1" class="single-image">
                        <img v-lazy="item.thumbnailImages[0]" class="card-img-icon" />
                    </div>

                    <!-- 两张图片：左右平分 -->
                    <div v-else-if="item.thumbnailImages.length === 2" class="two-images">
                        <img v-lazy="item.thumbnailImages[0]" class="two-img-item" />
                        <img v-lazy="item.thumbnailImages[1]" class="two-img-item" />
                    </div>

                    <!-- 三张图片：左边一张大图，右边两张小图上下排列 -->
                    <div v-else-if="item.thumbnailImages.length === 3" class="three-images">
                        <div class="three-left">
                            <img v-lazy="item.thumbnailImages[0]" class="three-left-img" />
                        </div>
                        <div class="three-right">
                            <img v-lazy="item.thumbnailImages[1]" class="three-right-img" />
                            <img v-lazy="item.thumbnailImages[2]" class="three-right-img" />
                        </div>
                    </div>

                    <!-- 四张及以上图片：2x2网格，第四张显示剩余数量 -->
                    <div v-else class="four-plus-images">
                        <div class="grid-row">
                            <img v-lazy="item.thumbnailImages[0]" class="grid-img" />
                            <img v-lazy="item.thumbnailImages[1]" class="grid-img" />
                        </div>
                        <div class="grid-row">
                            <img v-lazy="item.thumbnailImages[2]" class="grid-img" />
                            <div v-if="item.thumbnailImages.length > 4" class="grid-img more-images-overlay">
                                <img v-lazy="item.thumbnailImages[3]" class="grid-img-bg" />
                                <div class="overlay-content">
                                    <span class="more-count">+{{ item.thumbnailImages.length - 4 }}</span>
                                </div>
                            </div>
                            <img v-else v-lazy="item.thumbnailImages[3]" class="grid-img" />
                        </div>
                    </div>
                </div>
                <div class="card-group" v-if="item.groupHeadUrl && item.groupName && item.groupCurrenPersonNum"
                    @click="goToDetails(item)">
                    <div class="group-info">
                        <div class="group-head">
                            <img v-lazy="item.groupHeadUrl" class="group-avatar" />
                            <div class="group-name">
                                <span>{{ item.groupName && item.groupName.length > 10 ? item.groupName.slice(0,
                                    10) + '...' : item.groupName }}</span>
                                <img src="@/assets/images/group-icon.png" class="group1" />
                            </div>
                        </div>
                        <div class="group-num">
                            <span>{{ t('homeView.message.member') }}({{ item.groupCurrenPersonNum }})</span>
                            <img src="@/assets/images/group-icon2.png" class="group2" />
                        </div>
                    </div>
                </div>
                <div class="card-menu">
                    <div v-for="menuItem in cardMenuItems" :key="menuItem.type" :class="[menuItem.class, 'menu-div']"
                        @click="goToDetails(item)">
                        <img :src="menuItem.icon" class="menu-icon" />
                        <span class="menu-text">{{ item[menuItem.countKey] }}</span>
                    </div>
                </div>
                <div class="line">
                </div>
            </div>
            
            <!-- 触底加载指示器 -->
            <div v-if="isLoadingMore" class="load-more-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">加载更多...</span>
            </div>
        </div>
    </div>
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
    width: 95%;
    gap: 10px;
    margin-top: 15px;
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

/* Card 样式 - 与 homeView 保持一致 */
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
    word-break: break-word;
    overflow-wrap: anywhere;
    box-sizing: border-box;
    max-width: 100%;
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
}

.grid-row:first-child .grid-img:last-child {
    border-radius: 0 8px 0 0;
}

.grid-row:last-child .grid-img:first-child {
    border-radius: 0 0 0 8px;
}

.grid-row:last-child .grid-img:last-child {
    border-radius: 0 0 8px 0;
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
    margin-left: 10px;
}

.group-avatar {
    width: 37px;
    height: 37px;
    border-radius: 10px;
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

.menu-div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    transition: opacity 0.3s ease;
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
    width: 100%;
    height: 5px;
    background-color: #F1F1F1;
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
</style>