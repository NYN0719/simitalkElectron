<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAllCommunityList, getTopicList } from '@/api/home'
import { BASE_OSS_URL } from '@/config'

const router = useRouter()

// 社区相关的状态和逻辑
const communityList = ref([])
const loading = ref(false)
const selectedCommunityId = ref(null) // 当前选中的社区ID
const topicList = ref([]) // 话题列表
const topicLoading = ref(false) // 话题加载状态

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
                name: 'homeView',
                query: {
                    communityId: selectedCommunityId.value
                }
            })
        } else {
            console.warn('未选中任何社区')
        }
    } else {
        // TODO: 根据其他筛选器类型加载不同内容
        console.log('选中筛选器:', filterId)
    }
}

// 点击话题
const handleTopicClick = (topicId) => {
    selectedTopicId.value = topicId
    // TODO: 根据话题筛选内容
    console.log('选中话题:', topicId)
}

// 替换 OSS 地址
const replaceOssUrl = (url) => {
    if (!url) return ''
    return url.replace(url.split('/n')[0], BASE_OSS_URL)
}

// 获取话题列表
const fetchTopicList = async (communityId) => {
    try {
        topicLoading.value = true
        const response = await getTopicList({ communityId })
        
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
            
            // 自动选择第一个社区并获取其话题
            if (communityList.value.length > 0) {
                const firstCommunityId = communityList.value[0].id
                selectedCommunityId.value = firstCommunityId
                fetchTopicList(firstCommunityId)
            }
        }
    } catch (error) {
        console.error('获取社区列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 点击社区项
const handleCommunityClick = (communityId) => {
    selectedCommunityId.value = communityId
    fetchTopicList(communityId)
}

onMounted(() => {
    fetchCommunityList()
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
                        {{ community.name }}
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
    </div>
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
    margin-top: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    z-index: 2;
}
.community-list{
    display: flex;
    gap: 30px;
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
    width: 80px;
    height: 80px;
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
    color: #3D8AF5;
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
</style>

