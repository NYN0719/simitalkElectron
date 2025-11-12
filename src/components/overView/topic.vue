<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getTopicListNew } from '@/api/home'
import ScrollButtons from '@/components/common/ScrollButtons.vue'

const router = useRouter()

const searchQuery = ref('')
const topicList = ref([])
const loading = ref(false)
const isLoadingMore = ref(false)
const page = ref(1)
const pagesize = ref(10) // 单页数量，适当调大
const hasMore = ref(true)
let scrollTimer = null
const lastLoadTime = ref(0)

// 合并并去重（按 topicName 或 id）
const mergeTopics = (base = [], incoming = []) => {
    const map = new Map()
    const push = (item) => {
        const key = item?.topicName || item?.primaryId || item?._id
        if (!map.has(key)) map.set(key, item)
    }
    base.forEach(push)
    incoming.forEach(push)
    return Array.from(map.values())
}

const fetchTopics = async (customPage = page.value, isAppend = false) => {
    try {
        if (loading.value || isLoadingMore.value) return
        if (isAppend) {
            isLoadingMore.value = true
        } else {
            loading.value = true
        }
        const res = await getTopicListNew({
            page: customPage,
            size: 9999999
        })
        const data = res?.data?.content?.data || []
        // 仅保留有名称的话题
        const filtered = data
            .filter(t => t && t.topicName)
            .sort((a, b) => (b?.articleCount ?? 0) - (a?.articleCount ?? 0))
        if (isAppend) {
            topicList.value = mergeTopics(topicList.value, filtered)
                .sort((a, b) => (b?.articleCount ?? 0) - (a?.articleCount ?? 0))
        } else {
            topicList.value = filtered
        }
        // 判断是否还有更多
        hasMore.value = filtered.length === pagesize.value
    } catch (e) {
        if (!isAppend) topicList.value = []
        hasMore.value = false
    } finally {
        loading.value = false
        isLoadingMore.value = false
    }
}

const getDiscussionText = (topic) => {
    const count = (topic?.articleCount ?? topic?.discussCount ?? topic?.count ?? topic?.num ?? 0)
    return `讨论${count}`
}

const handleCancel = () => {
    router.back()
}

// 模糊匹配（包含匹配，忽略大小写和首尾空格）
const suggestList = computed(() => {
    const q = (searchQuery.value || '').trim().toLowerCase()
    if (!q) return []
    return topicList.value
        .filter(t => (t?.topicName || '').toLowerCase().includes(q))
        .slice(0, 10)
})

const handleSelectSuggest = (name) => {
    searchQuery.value = name
    router.push({ name: 'home', query: { topicName: name } })
}

const goHomeWithTopic = (name) => {
    router.push({ name: 'home' })
    localStorage.setItem('topicName', name)
}

// 滚动节流
const throttle = (func, delay) => {
    return (...args) => {
        if (scrollTimer) return
        scrollTimer = setTimeout(() => {
            func(...args)
            scrollTimer = null
        }, delay)
    }
}

// 触底加载下一页
const handleScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const windowHeight = window.innerHeight
    const docHeight = document.documentElement.scrollHeight

    if (!loading.value && !isLoadingMore.value && hasMore.value && (scrollTop + windowHeight >= docHeight - 120)) {
        if (Date.now() - lastLoadTime.value < 800) return
        lastLoadTime.value = Date.now()
        page.value = page.value + 1
        fetchTopics(page.value, true)
    }
}

const throttledHandleScroll = throttle(handleScroll, 16)

onMounted(async () => {
    // 默认请求两页
    page.value = 1
    await fetchTopics(1, false)
    if (hasMore.value) {
        await fetchTopics(2, true)
        page.value = 2
    }
    window.addEventListener('scroll', throttledHandleScroll)
})

onUnmounted(() => {
    window.removeEventListener('scroll', throttledHandleScroll)
})
</script>

<template>
<div class="box">
    <div class="content">
    <div class="search">
            <input 
                type="text" 
                placeholder="搜索话题名称"
                class="search-input"
                v-model="searchQuery"
            />
            <div class="cancel" @click="handleCancel">
                取消
            </div>
        </div>
        <!-- 模糊匹配结果 -->
        <div v-if="suggestList.length > 0" class="suggest-panel">
            <div 
                v-for="(item, i) in suggestList" 
                :key="i"
                class="suggest-item"
                @click="handleSelectSuggest(item.topicName)"
            >
                {{ item.topicName }}
            </div>
        </div>
        <div class="topic-wrapper" v-if="suggestList.length === 0">
            <div class="topic-left">
                <div class="left-title active">话题</div>
            </div>
            <div class="topic-right">
                <div 
                    v-for="(topic, idx) in topicList" 
                    :key="topic.primaryId || topic._id || idx"
                    class="topic-item"
                    @click="goHomeWithTopic(topic.topicName)"
                >
                    <div class="topic-name">{{ topic.topicName }}</div>
                    <div class="topic-count">{{ getDiscussionText(topic) }}</div>
                </div>
                <div v-if="isLoadingMore" class="load-more-indicator">
                    <div class="loading-spinner"></div>
                    <span class="loading-text">加载更多...</span>
                </div>
                <div v-if="!loading && topicList.length === 0" class="empty">暂无话题</div>
            </div>
        </div>
        <ScrollButtons />
    </div>
</div>
</template>

<style scoped>
.box {
    width: 100%;
    height: 100vh;
    overflow: auto;
    background: #F6F6F6;
}
.content{
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 768px;
    height: 100%;
    margin: 0 auto;
    background-color: #fff;
    padding-top: 10px;
    position: relative;
    z-index: 1;
}
.search{
    display: flex;
    align-items: center;
    justify-content: flex-start;
    width: 95%;
}
.search-input{
    width: 90%;
    padding: 5px 12px 5px 36px;

    color: #737373;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    letter-spacing: 0.23px;

    border-radius: 8px;
    border: 1px solid #B5B5B5;
    background: #FFF;
    background-image: url('@/assets/images/search.png');
    background-repeat: no-repeat;
    background-size: 18px 18px;
    background-position: 10px center;
}
.cancel{
    width: 10%;
    text-align: center;
    font-size: 16px;
    font-weight: 500;
    color: #1A1A1A;
    cursor: pointer;
}

/* 模糊匹配结果样式 */
.suggest-panel{
    width: 100%;
    background: #fff;
   
}
.suggest-item{
    padding: 14px 16px;
    font-size: 16px;
    color: #1A1A1A;
    cursor: pointer;
}
.suggest-item + .suggest-item{
    border-top: 1px solid #F5F5F5;
}
.suggest-item:active{
    background: #F7F7F7;
}
.topic-wrapper{
    width: 100%;
    display: flex;
    align-items: stretch;
    justify-content: flex-start;
    gap: 12px;
    margin-top: 20px;
    border-top: 1px solid #EDEDED;
    height: 100%;
}
.topic-list{
    width: 95%;
    display: flex;
}
.topic-left{
    width: fit-content;
    padding: 0px 12px;
    flex-shrink: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    position: relative;
    /* topic-left 本身保持原样颜色，由伪元素控制下方区域的背景色 */
}
/* 仅在标题下方绘制灰色背景 */
.topic-left::after{
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    /* 顶部距离与标题高度保持一致，适配当前标题 padding 与字号 */
    top: 56px;
    bottom: 0;
    background: #EDEDED;
  
}
.left-title{
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 18px;
    font-weight: 600;
    position: relative;
    padding: 18px 6px;
}
.left-title.active::before{
    content: '';
    position: absolute;
    right: -10px;
    top: 12px;
    width: 2px;
    height: 30px;
    background: #3D8AF5;
    border-radius: 2px;
}
.topic-right{
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.topic-item{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 8px;
  
}
.topic-name{
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 18px;
    font-weight: 600;
}
.topic-count{
    color: #B5B5B5;
    font-size: 14px;
}
.empty{
    color: #B5B5B5;
    padding: 24px 0;
    text-align: center;
}

/* 加载更多样式 */
.load-more-indicator{
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 16px 0;
}
.loading-spinner{
    width: 18px;
    height: 18px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #3d8af5;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.loading-text{
    color: #666;
    font-size: 14px;
}
</style>