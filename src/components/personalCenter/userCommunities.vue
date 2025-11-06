<script setup>
import { ref, onMounted, defineProps } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

defineProps({
    userId: String
})

// 模拟社区数据
const communities = ref([
    {
        id: '1',
        name: 'SimiTalk官方群',
        avatar: 'https://via.placeholder.com/60'
    },
    {
        id: '2',
        name: '111111',
        avatar: 'https://via.placeholder.com/60'
    },
     {
        id: '3',
        name: '222222',
        avatar: 'https://via.placeholder.com/60'
    }
])

const loading = ref(false)

onMounted(() => {
    // TODO: 从API获取用户创建的社区列表
    console.log('获取用户创建的社区')
})

const goToCommunity = (community) => {
    console.log('goToCommunity', community)
    // TODO: 跳转到社区页面
}
</script>

<template>
    <div class="user-communities" v-if="communities.length > 0">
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

</style>

