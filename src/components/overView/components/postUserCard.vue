<script setup>
import { defineProps, defineEmits } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AuthUserName from '@/components/common/AuthUserName.vue'

const { t } = useI18n()
const router = useRouter()

const props = defineProps({
    userHeadUrl: String,
    userNick: String,
    userName: String,
    userId: String,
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

const handleUserClick = () => {
    emit('userClick')
}

const handleFollow = () => {
    emit('follow')
}

const handleMenu = () => {
    emit('menu')
}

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
            <div class="follow-btn" :class="{ 'followed': follower }" @click.stop="handleFollow">
                <span class="follow-text" v-if="follower===false">
                    {{ t('homeView.message.follow') }}
                </span>
                <span class="follow-text" v-if="follower===true">已关注</span>
            </div>
            <div class="card-menu-icon" @click.stop="handleMenu">
                <img src="@/assets/images/card-menu.png" class="card-menu-img" />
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
</style>

