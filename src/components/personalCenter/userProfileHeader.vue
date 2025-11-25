<script setup>
import { defineProps, defineEmits, ref, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AuthUserName from '@/components/common/AuthUserName.vue'
import useAction from '@/useHooks/useAction'
import confirmDialog from '@/components/common/confirmDialog.vue'

const { t } = useI18n()

const props = defineProps({
    userHeadUrl: String,
    userNick: String,
    userName: String,
    userId: [String, Number], // 添加 userId prop
    authTypeInfo: Object,
    isFollowed: Boolean,
    blogsCount: Number,
    byLikeCount: Number,
    fansCount: Number
})

const emit = defineEmits(['menu', 'followSuccess'])

// 使用统一的关注管理
const { 
    showConfirmDialog,
    handleFollowClick,
    handleConfirmUnfollow,
    handleCancelUnfollow,
    getCurrentUserId
} = useAction()

// 本地关注状态
const localFollowed = ref(props.isFollowed)

// 监听props变化
watch(() => props.isFollowed, (val) => localFollowed.value = val)

// 判断是否是当前用户自己的个人资料
const isCurrentUser = computed(() => {
    const currentUserId = getCurrentUserId()
    return currentUserId && currentUserId === String(props.userId)
})

// 处理关注按钮点击
const handleFollow = () => {
    const item = { 
        userId: props.userId || props.userName, 
        follower: localFollowed.value,
        // userProfileHeader通常在个人中心页面，没有articleId，会弹窗提示登录
        articleId: null,
        communityId: null,
        // 添加更新回调
        updateState: (newState) => {
            localFollowed.value = newState
            emit('followSuccess', newState)
        }
    }
    handleFollowClick(item)
}

const handleMenu = () => {
    emit('menu')
}
</script>

<template>
    <div class="profile-header">
        <div class="avatar-section">
            <img v-lazy="userHeadUrl" class="avatar" />
        </div>
        <div class="info-section">
            <div class="name-row">
                <AuthUserName 
                    :userNick="props.userNick" 
                    :userId="props.userId || props.userName" 
                />
            </div>
            <div class="username">ID: {{ userName }}</div>
            <div class="statistics">
                <div class="stat-item">
                    <div class="stat-number">{{ blogsCount }}</div>
                    <div class="stat-label">{{ t('personalCenter.dynamic') }}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-number">{{ byLikeCount }}</div>
                    <div class="stat-label">{{ t('personalCenter.likes') }}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-number">{{ fansCount }}</div>
                    <div class="stat-label">{{ t('personalCenter.fans') }}</div>
                </div>
            </div>
        </div>
        <div v-if="!isCurrentUser" class="action-section">
            <button 
                class="follow-btn" 
                :class="{ followed: localFollowed }"
                @click="handleFollow"
            >
                {{ localFollowed ? t('personalCenter.following') : t('personalCenter.follow') }}
            </button>
            <div class="menu-btn" @click="handleMenu">
                <img src="@/assets/images/card-menu.png" class="menu-icon" />
            </div>
        </div>
    </div>

    <!-- 取消关注确认弹窗 -->
    <confirmDialog
        v-model:visible="showConfirmDialog"
        message="确定要取消关注吗？"
        confirm-text="确定"
        cancel-text="取消"
        @confirm="handleConfirmUnfollow"
        @cancel="handleCancelUnfollow"
    />
</template>

<style scoped>
.profile-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    width: 100%;
    gap: 12px;
}

.avatar-section {
    flex-shrink: 0;
}

.avatar {
    width: 80px;
    height: 80px;
    border-radius: 16px;
    object-fit: cover;
}

.info-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    min-width: 0;
}

.name-row {
    display: flex;
    align-items: center;
}


.name {
    color: #1A1A1A;
    font-family: "Helvetica Neue";
    font-size: 18px;
    font-style: normal;
    font-weight: 700;
}

.username {
    color: #6E6E6E;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
}

.action-section {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}

.follow-btn {
    display: flex;
    padding: 8px 20px;
    justify-content: center;
    align-items: center;
    border-radius: 19px;
    border: 1px solid #3D8AF5;
    background: #3D8AF5;
    color: #FFF;
    font-family: "PingFang SC";
    font-size: 15px;
    font-style: normal;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s;
}

.follow-btn.followed {
    background: #EBEBEB;
    color: #9E9E9E;
    border: 1px solid #EBEBEB;
}

.menu-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
}

.menu-icon {
    width: 24px;
    height: 24px;
}
.statistics {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 40px;
    width: 100%;
}

.stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}

.stat-number {
    color: #1A1A1A;
    text-align: center;
    font-size: 16px;
    font-weight: 600;
}

.stat-label {
    color: #191919;
    text-align: center;
    font-size: 16px;
}
</style>

