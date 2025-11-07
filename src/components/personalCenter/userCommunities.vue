<script setup>
import { ref, onMounted, defineProps } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getMyCommunity } from '@/api/home'
import { BASE_OSS_URL } from '@/config'

const { t } = useI18n()
const router = useRouter()

const props = defineProps({
    userId: String
})

// 社区列表数据
const communities = ref([])
const loading = ref(false)

// 替换 OSS 地址
const replaceOssUrl = (url) => {
    if (!url) return ''
    return url.replace(url.split('/n')[0], BASE_OSS_URL)
}

// 获取用户创建的社区列表
const fetchCommunities = async () => {
    try {
        loading.value = true
        // 使用 props.userId，如果没有则默认为 1
        const userIdParam = props.userId || 1
        const response = await getMyCommunity(userIdParam)
        
        if (response?.data?.resultCode === '200' && response?.data?.content?.data?.list) {
            const list = response.data.content.data.list
            // 映射数据为组件需要的格式
            communities.value = list.map(item => ({
                id: item.id,
                name: item.name,
                avatar: replaceOssUrl(item.headUrl),
                introduction: item.introduction,
                currentNum: item.currentNum
            }))
            console.log('获取到的社区列表:', communities.value)
        } else {
            communities.value = []
        }
    } catch (error) {
        console.error('获取用户社区列表失败:', error)
        communities.value = []
    } finally {
        loading.value = false
    }
}

onMounted(() => {
    fetchCommunities()
})

const goToCommunity = (community) => {
    console.log('goToCommunity', community)
    // 跳转到社区页面，传递社区ID
    router.push({
        name: 'homeView',
        query: {
            communityId: community.id
        }
    })
}
</script>

<template>
    <div class="user-communities" v-if="!loading && communities.length > 0">
        <div class="section-header">
            <div class="section-title">{{ t('personalCenter.createdCommunity') }}</div>
        </div>
        <div class="communities-list">
            <div 
                v-for="community in communities" 
                :key="community.id"
                class="community-item"
                @click="goToCommunity(community)"
            >
                <img v-lazy="community.avatar" class="community-avatar" />
                <div class="community-info">
                    <div class="community-name" :title="community.name">{{ community.name }}</div>
                </div>
            </div>
        </div>
    </div>
    <div class="loading-state" v-else-if="loading">
        <div class="loading-spinner"></div>
        <span class="loading-text">加载中...</span>
    </div>
</template>

<style scoped>
.user-communities {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 16px;
    background-color: #FFFFFF;
}

.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}

.section-title {
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 600;
}

.communities-list {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 12px;
}

.community-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 12px;
    cursor: pointer;
    transition: background 0.3s;
}


.community-avatar {
    width: 60px;
    height: 60px;
    border-radius: 12px;
    object-fit: cover;
    flex-shrink: 0;
}

.community-info {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    min-width: 0;
}

.community-name {
    color: #1A1A1A;
    font-size: 14px;
    font-style: normal;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 60px;
}

.loading-state {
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
</style>

