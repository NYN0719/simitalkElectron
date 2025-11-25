<script setup>
import { defineProps, defineEmits, onMounted, onUnmounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AuthUserName from '@/components/common/AuthUserName.vue'
import useAction from '@/useHooks/useAction'

const { t } = useI18n()
const router = useRouter()

// 使用 useAction 中的举报功能
const { 
    showReportMenu,
    currentReportItem,
    handleActionReport,
    executeReport,
    closeReportMenu,
    getCurrentUserId
} = useAction()

const props = defineProps({
    userHeadUrl: String,
    userNick: String,
    userName: String,
    userId: String,
    articleId: String,
    relativeTime: String,
    authTypeInfo: Object,
    communityName: String,
    communityId: [String, Number],
    follower: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['userClick', 'follow', 'menu'])

// 判断是否是当前用户自己的帖子
const isCurrentUser = computed(() => {
    const currentUserId = getCurrentUserId()
    return currentUserId && currentUserId === props.userId
})

const handleUserClick = () => {
    emit('userClick')
}

const handleFollow = () => {
    emit('follow')
}

const handleMenu = () => {
    // 使用 useAction 中的举报功能，传入fallback回调
    handleActionReport({
        userId: props.userId,
        userNick: props.userNick,
        userName: props.userName,
        articleId: props.articleId,
        communityId: props.communityId,
        communityName: props.communityName
    }, () => {
        // 非PC模式下的fallback逻辑
        emit('menu')
    })
}

// 处理举报点击
const handleReport = () => {
    executeReport('inappropriate_content') // 可以传入具体的举报类型
}

// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
    if (showReportMenu.value) {
        closeReportMenu()
    }
}

// 添加全局点击监听
onMounted(() => {
    document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside)
})

// 跳转到子社区页面
const goToCommunity = (event) => {
    event.stopPropagation() // 阻止事件冒泡，避免触发 handleUserClick
    if (props.communityId) {
        router.push({
            name: 'communityHome',
            query: {
                communityId: props.communityId
            }
        })
    }
}
</script>

<template>
    <div class="card-header" @click="handleUserClick">
        <div class="personal-info" >
            <img v-lazy="userHeadUrl" class="avatar-img" />
            <div class="name-time">
                <AuthUserName 
                    :userNick="userNick" 
                    :userId="userId || userName"
                    size="small"
                />
                <div class="card-time">ID:{{ userName }}</div>
                <div class="card-time">{{ relativeTime }}</div>
                <div class="card-community" v-if="communityName" @click.stop="goToCommunity">
                    <img src="@/assets/images/community-icon.png" class="community-img">
                    {{ communityName }}
                </div>
            </div>
        </div>
        <div class="follow-info">
            <div v-if="!isCurrentUser" class="follow-btn" :class="{ 'followed': follower }" @click.stop="handleFollow">
                <span class="follow-text" v-if="follower===false">
                    {{ t('homeView.message.follow') }}
                </span>
                <span class="follow-text" v-if="follower===true">已关注</span>
            </div>
            <div class="card-menu-icon" @click.stop="handleMenu">
                <img src="@/assets/images/card-menu.png" class="card-menu-img" />
            </div>
        </div>
        <!-- 举报菜单 -->
        <div v-if="showReportMenu && currentReportItem && currentReportItem.articleId === articleId" class="report-menu" @click.stop>
            <div class="report-item" @click.stop="handleReport">
                {{ isCurrentUser ? '删除' : '举报' }}
            </div>
        </div>
    </div>
</template>

<style scoped>
.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
    margin-top: 10px;
    cursor: pointer;
    position: relative; /* 为举报菜单提供定位基准 */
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
    display: flex;
    align-items: center;
    gap: 3px;
}
.card-community{
    color: #3D8AF5;
    font-family: "Helvetica Neue";
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    display: flex;
    align-items: center;
    gap: 3px;
    cursor: pointer;
}
.community-img{
    width: 12px;
    height: 12px;
   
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
    transition: all 0.3s ease;
}

/* 已关注状态的样式 */
.follow-btn.followed {
   
    border: 1px solid #EBEBEB;
    background: #EBEBEB;
}

.follow-btn.followed .follow-text {
   color: #9E9E9E;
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

/* 举报菜单样式 */
.report-menu {
    position: absolute;
    top: 100%;
    right: 0;
    background: white;
    border: 1px solid #E5E5E5;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    z-index: 1000;
    min-width: 70px;
}

.report-item {
    padding: 12px 12px;
    cursor: pointer;
    font-size: 14px;
    color: #333;
    transition: background-color 0.2s;
}

.report-item:hover {
    background-color: #F5F5F5;
}

.report-item:first-child {
    border-radius: 8px 8px 0 0;
}

.report-item:last-child {
    border-radius: 0 0 8px 8px;
    text-align: center;
}
</style>

