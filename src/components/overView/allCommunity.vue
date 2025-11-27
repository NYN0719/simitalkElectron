<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { getAllCommunityList, getTopicList, getCommunityListNew } from '@/api/home'
import { useAuthProvider } from '@/composables/useAuth'
import AuthUserName from '@/components/common/AuthUserName.vue'
import postCard from './components/postCard.vue'
import { replaceOssInList } from '@/utils/replaceOss'
import { processTextWithLinks } from '@/utils/index'
import useAction from '@/useHooks/useAction'
import confirmDialog from '@/components/common/confirmDialog.vue'
import shareDialog from '@/components/common/shareDialog.vue'
const {  
    handleActionPostMore,
    handleLikeAction, // 点赞
    handleFollowClick, // 关注
    handleActionShare, // 分享
    // 关注管理相关
    showConfirmDialog,
    handleConfirmUnfollow, // 取消关注二次确认需要
    handleCancelUnfollow,  // 取消关注二次确认需要
    // 分享弹窗相关
    showShareDialog,
    currentShareId
} = useAction()
const router = useRouter()
const { fetchAuthList } = useAuthProvider()

// 状态管理
const communityList = ref([])
const loading = ref(false)
const selectedCommunityId = ref(null)
const topicList = ref([])
const topicLoading = ref(false)
const communityDataList = ref([])
const postLoading = ref(false)
const hasMore = ref(true)
const isLoadingMore = ref(false)
const showSortMenu = ref(false)
const sortField = ref(1)
const selectedFilterId = ref(1)
const selectedTopicId = ref('all')
const pageCommunity = ref(1)
const sizeCommunity = ref(10)

// 配置数据
const filterItems = [
    { id: 1, name: '社区主页' },
    { id: 2, name: '社区概览' },
    { id: 3, name: '社区主' },
    { id: 4, name: '社区群组' },
    { id: 5, name: '社区大V' },
    { id: 6, name: '社区成员' }
]

// 点击筛选器
const handleFilterClick = (filterId) => {
    selectedFilterId.value = filterId
    if (!selectedCommunityId.value) return
    
    // 获取当前选中社区的信息
    const selectedCommunity = communityList.value.find(c => c.id == selectedCommunityId.value)
    const userId = selectedCommunity?.userId
    
    const routeMap = {
        2: { name: 'communityHome' },
        3: { name: 'communityAdmin' },
        4: { name: 'communityList', params: { type: 'group' } },
        5: { name: 'communityList', params: { type: 'vip' } },
        6: { name: 'communityList', params: { type: 'member' } }
    }
    
    const route = routeMap[filterId]
    if (route) {
        const query = { communityId: selectedCommunityId.value }
        
        // 如果跳转到 communityAdmin 且有 userId，则携带 userId
        if (filterId === 3 && userId) {
            query.userId = userId
        }
        
        router.push({
            ...route,
            query
        })
    } else {
        console.log('选中筛选器:', filterId)
    }
}

// 点击话题
const handleTopicClick = (topicId) => {
    selectedTopicId.value = topicId
    if (selectedCommunityId.value) {
        fetchcommunityDataList(selectedCommunityId.value, topicId, false)
    }
    // 滚动话题到可视区
    if (topicId !== 'all') {
        const selectedTopic = topicList.value.find(t => t.id === topicId)
        if (selectedTopic?.name) {
            scrollTopicToView(selectedTopic.name)
        }
    }
}

// 获取话题列表
const fetchTopicList = async (communityId) => {
    try {
        topicLoading.value = true
        const params = { communityId }
        params.limit = 9999
        if (sortField.value) params.sortField = sortField.value
        const response = await getTopicList(params)
        if (response?.data?.content?.data) {
            topicList.value = response.data.content.data
                .filter(topic => topic && topic.topicName).sort((a, b) => b.articleCount - a.articleCount)
                .map(topic => ({
                    id: topic.primaryId || topic._id,
                    name: topic.topicName
                }))
            
            // 话题列表加载完成后，尝试恢复选中状态
            await restoreTopicSelection()
        }
    } catch (error) {
        console.error('获取话题列表失败:', error)
    } finally {
        topicLoading.value = false
    }
}

// 恢复话题选中状态
const restoreTopicSelection = async () => {
    const topicNameObj = localStorage.getItem('topicNameObj')
    if (topicNameObj) {
        try {
            const topicData = JSON.parse(topicNameObj)
            if (topicData && topicData.topicName) {
                // 查找对应的话题ID
                const topic = topicList.value.find(t => t.name === topicData.topicName)
                if (topic) {
                    selectedTopicId.value = topic.id
                    // 等待DOM更新后滚动到可视区
                    await nextTick()
                    await nextTick() // 多次 nextTick 确保 DOM 完全渲染
                    scrollTopicToView(topicData.topicName)
                }
                localStorage.removeItem('topicNameObj')
            }
        } catch (error) {
            console.error('恢复话题选中状态失败:', error)
            localStorage.removeItem('topicNameObj')
        }
    }
}

// 获取社区列表
const fetchCommunityList = async () => {
    try {
        loading.value = true
        const response = await getAllCommunityList()
        if (response?.data?.content?.data?.list) {
            let list = response.data.content.data.list || []
            communityList.value = replaceOssInList(list, ["headUrl"])
            if (communityList.value.length > 0) {
                // 尝试恢复上次选中的社区
                const savedCommunityId = localStorage.getItem('selectedCommunityId')
                const communityExists = savedCommunityId && communityList.value.some(c => c.id == savedCommunityId)
                const targetCommunityId = communityExists ? savedCommunityId : communityList.value[0].id
                selectedCommunityId.value = targetCommunityId
                fetchTopicList(targetCommunityId)
                localStorage.setItem('selectedCommunityId', targetCommunityId)
                fetchcommunityDataList(targetCommunityId, selectedTopicId.value, false)
            }
        }
    } catch (error) {
        console.error('获取社区列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 获取帖子列表
const fetchcommunityDataList = async (communityId, topicId = null, isAppend = false) => {
    try {
        if (isAppend) {
            isLoadingMore.value = true
        } else {
            postLoading.value = true
            pageCommunity.value = 1
            communityDataList.value = []
        }

        const params = {
            page: pageCommunity.value,
            size: sizeCommunity.value,
            sortField: 1,
            communityId
        }

        if (topicId && topicId !== 'all') {
            const selectedTopic = topicList.value.find(t => t.id === topicId)
            if (selectedTopic?.name) params.topics = [selectedTopic.name]
        }

        const response = await getCommunityListNew(params)
        if (response?.data?.content?.data) {
            let dataList = response.data.content.data.list || []
            dataList = replaceOssInList(dataList, ["images", "userHeadUrl", 'thumbnailImages'])
            
            if (dataList.length > 0) {
                communityDataList.value = [...communityDataList.value, ...dataList]
                hasMore.value = dataList.length === sizeCommunity.value
            } else {
                hasMore.value = false
            }
        } else {
            hasMore.value = false
        }
    } catch (error) {
        console.error('获取帖子列表失败:', error)
        hasMore.value = false
    } finally {
        postLoading.value = false
        isLoadingMore.value = false
    }
}

// 触底加载
const handleScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const windowHeight = window.innerHeight
    const docHeight = document.documentElement.scrollHeight

    if (!isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) {
        pageCommunity.value++
        fetchcommunityDataList(selectedCommunityId.value, selectedTopicId.value, true)
    }
}

// 点击社区项
const handleCommunityClick = (communityId) => {
    selectedCommunityId.value = communityId
    // 保存选中的社区ID
    localStorage.setItem('selectedCommunityId', communityId)
    pageCommunity.value = 1
    fetchTopicList(communityId)
    fetchcommunityDataList(communityId, selectedTopicId.value, false)
}

const goToDetails = (item) => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    router.push({ name: 'articledetail', params: { id: item.articleId } })
}

// 处理关注按钮（使用useAction中的统一逻辑）
const handleFollow = handleFollowClick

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
    case 'hot':
      // 处理热度逻辑
      break
    default:
      // 未知操作
  }
}

const handleMenu = (item) => {
    handleActionPostMore(item.articleId,()=>{
        console.log('更多操作');
    })
}

// 排序
const handleSortClick = () => showSortMenu.value = true

const handleSortChange = (type) => {
    sortField.value = type === 'hot' ? 1 : 2
    showSortMenu.value = false
    if (selectedCommunityId.value) {
        fetchTopicList(selectedCommunityId.value)
    }
}

// 跳转个人中心
const goToPersonalCenter = (item) => {
    const userId = item.userId || item.userName
    if (!userId) {
        console.warn('用户ID不存在')
        return
    }
    router.push({
        name: 'communityAdmin',
        query: {
            userId,
            communityId: item.communityId
        }
    })
}
const sortOptions = [
    { label: '最热', value: 'hot' },
    { label: '最新', value: 'new' }
]
// 话题更多
const goTopicPage = ()=>{
    router.push({
        name: 'topic',
        query: {
            communityId: selectedCommunityId.value,
            from:'allCommunity'
        }
    })
}

// 话题列表容器的ref
const topicListRef = ref(null)

// 滚动话题到可视区
const scrollTopicToView = (topicName) => {
    if (!topicName || !topicListRef.value) return

    // 使用多次nextTick确保DOM完全渲染
    nextTick(() => {
        nextTick(() => {
            // 找到对应的话题元素
            const topicItems = topicListRef.value?.querySelectorAll('.topic-item')
            if (!topicItems || topicItems.length === 0) return

            const targetTopic = Array.from(topicItems).find((item) => {
                return item.textContent.trim() === topicName
            })

            if (targetTopic && topicListRef.value) {
                targetTopic.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest'
                })
            }
        })
    })
}
// 跳转更多社区
const goPageMoreCommunity = () =>{
    router.push('/moreCommunity')
}

onMounted(() => {
    fetchCommunityList()
    fetchAuthList()
    window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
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
                    :class="{ 'active': selectedCommunityId == community.id }"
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
            <div class="more-community" @click="goPageMoreCommunity">更多</div>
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
            <div class="topic-all">社区话题</div>
            <div class="topic-img" @click="handleSortClick">
                <img src="@/assets/images/new-sort.png" class="topic-img">
            </div>
        </div>

        <div class="community-topic">
            <div class="topic-list" ref="topicListRef">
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
            <div class="more-topic" @click="goTopicPage()">更多</div>
        </div>

        <div class="community-card">
            <div v-if="postLoading" class="loading-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">加载中...</span>
            </div>
            <div v-else-if="communityDataList.length > 0" class="post-list">
                <postCard 
                    v-for="(item, index) in communityDataList" 
                    :key="index"
                    :item="item"
                    :processTextWithLinks="processTextWithLinks"
                    @userClick="goToPersonalCenter"
                    @follow="handleFollow"
                    @menu="handleMenu"
                    @details="() => goToDetails(item)"
                    @action="(actionType) => handleAction(item, actionType)"
                />
                <!-- 触底加载指示器 -->
                <div v-if="isLoadingMore" class="load-more-indicator">
                    <div class="loading-spinner"></div>
                    <span class="loading-text">加载更多...</span>
                </div>
                <div v-else-if="!hasMore" class="no-more-text">
                    没有更多了
                </div>
            </div>
            <div v-else class="empty-state">暂无帖子</div>
        </div>
    </div>

    <!-- 排序菜单 -->
    <bottomMenu
        v-model:visible="showSortMenu"
        :menuOptions="sortOptions"
        :activeValue="sortField"
        @select="handleSortChange"
    />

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
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    z-index: 2;
}

.community-list {
    display: flex;
    gap: 10px;
    flex: 1;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    scroll-behavior: smooth;
}

.community-list::-webkit-scrollbar {
    display: none;
}

.community-item {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 5px;
    flex-shrink: 0;
    cursor: pointer;
    padding: 5px;
    transition: all 0.3s;
}

.community-item-img-wrapper {
    width: 60px;
    height: 60px;
    position: relative;
    border-radius: 10px;
    overflow: hidden;
}

.community-item-img {
    width: 100%;
    height: 100%;
    border-radius: 10px;
    transition: all 0.3s;
}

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
}

.community-item-text {
    color: #000;
    font-size: 16px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 80px;
}

.more-community {
    flex-shrink: 0;
    color: #3D8AF5;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
}

.community-fillter {
    display: flex;
    gap: 20px;
    overflow-x: auto;
    scrollbar-width: none;
    width: 100%;
    padding: 10px;
}

.community-fillter::-webkit-scrollbar {
    display: none;
}

.community-fillter-item {
    flex-shrink: 0;
    color: #3D8AF5;
    font-size: 18px;
    cursor: pointer;
    padding: 5px 15px;
    border-radius: 20px;
    border: 1px solid #3D8AF5;
    background: transparent;
    transition: all 0.3s;
}

.community-fillter-item.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.topic-fillter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
}

.topic-img {
    width: 20px;
    height: 20px;
    cursor: pointer;
}

.topic-all {
    color: #1A1A1A;
    font-size: 16px;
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
    gap: 10px;
    flex: 1;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-behavior: smooth;
}

.topic-list::-webkit-scrollbar {
    display: none;
}

.all-topic, .topic-item {
    color: #1A1A1A;
    font-size: 16px;
    font-weight: 500;
    border-radius: 40px;
    background: #F5F5F5;
    padding: 8px 16px;
    flex-shrink: 0;
    cursor: pointer;
    transition: all 0.3s;
}

.all-topic.active, .topic-item.active {
    background: #3D8AF5;
    color: #FFFFFF;
}

.more-topic {
    color: #3D8AF5;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
}

.community-card {
    width: 100%;
}

.loading-indicator, .load-more-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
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

.no-more-text {
    text-align: center;
    padding: 20px;
    color: #999;
    font-size: 14px;
}

.empty-state {
    text-align: center;
    padding: 60px 20px;
    color: #999;
    font-size: 16px;
}

.sort-menu-mask {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    align-items: flex-end;
}

.sort-menu-content {
    width: 100%;
    background-color: #fff;
    border-radius: 20px 20px 0 0;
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
}

.fade-enter-active, .fade-leave-active {
    transition: opacity 0.3s;
}

.fade-enter-from, .fade-leave-to {
    opacity: 0;
}

.slide-up-enter-active, .slide-up-leave-active {
    transition: transform 0.3s ease-out;
}

.slide-up-enter-from, .slide-up-leave-to {
    transform: translateY(100%);
}
</style>
