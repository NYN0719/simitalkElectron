<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, useRoute } from 'vue-router'
import UserProfileHeader from '@/components/personalCenter/userProfileHeader.vue'
import UserCommunities from '@/components/personalCenter/userCommunities.vue'
import UserDynamics from '@/components/personalCenter/userDynamics.vue'
import { getUserCenter } from '@/api/personalCenter'
const router = useRouter()
const route = useRoute()
const { t } = useI18n()

// 从路由参数获取用户ID
const userId = ref(route.params.id  || '')
console.log('userId', route.query)
// 模拟用户数据 - 实际应该从API获取
const userInfo = ref({
    userHeadUrl: '',
    userNick: '',
    userName: '',
    userSign: '',
    blogsCount: 0,
    byLikeCount: 0,
    fansCount: 0,
    isFollowed: false,
    authTypeInfo: null
})

// 返回上一页
const goBack = () => {
    router.back()
}

// 关注/取消关注
const handleFollow = () => {
    userInfo.value.isFollowed = !userInfo.value.isFollowed
    // TODO: 调用API更新关注状态
}

// 打开菜单
const handleMenu = () => {
    // TODO: 显示更多操作菜单
    console.log('打开菜单')
}
const getUserInfo = async () => {
    const response = await getUserCenter({
        userId: userId.value,
    })
    if(response.data.resultCode == 200) {
        userInfo.value = response.data.content
    }
    console.log('response', response.data.content)
}
// 组件挂载时获取用户数据
onMounted(() => {
    getUserInfo()
    // TODO: 根据userId获取用户详细信息
    console.log('获取用户信息:', userId.value)
})
</script>

<template>
    <div class="personal-center">
        <!-- 头部导航 -->
        <div class="header">
            <div class="back-btn" @click="goBack">
                <img src="@/assets/images/back.png" class="back-icon" />
            </div>
            <div class="title">{{ t('personalCenter.title') }}</div>
            <div class="placeholder"></div>
        </div>

        <!-- 用户信息卡片 -->
        <div class="user-card">
            <UserProfileHeader
                :userHeadUrl="userInfo.userHeadUrl"
                :userNick="userInfo.userNick"
                :userName="userInfo.userName"
                :authTypeInfo="userInfo.authTypeInfo"
                :isFollowed="userInfo.isAttention"
                :blogsCount="userInfo.blogsCount"
                :byLikeCount="userInfo.byLikeCount"
                :fansCount="userInfo.fansCount"
                @follow="handleFollow"
                @menu="handleMenu"
            />

            <!-- 用户简介 -->
            <div class="user-bio" >
                {{ userInfo.userSign?userInfo.userSign:t('personalCenter.noSign') }}
            </div>
        </div>

        <!-- Ta创建的社区 -->
        <UserCommunities :userId="userId" />

        <!-- 动态列表 -->
        <UserDynamics :userId="userId" />
    </div>
</template>

<style scoped>
.personal-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    min-height: 100vh;
    background-color: #FFFFFF;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    height: 56px;
    padding: 0 16px;
    background-color: #FFFFFF;
    border-bottom: 1px solid #F1F1F1;
    position: sticky;
    top: 0;
    z-index: 100;
}

.back-btn {
    width: 40px;
    height: 40px;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
}

.back-icon {
    width: 24px;
    height: 24px;
}

.title {
    color: #1A1A1A;
    text-align: center;
    font-family: "PingFang SC";
    font-size: 18px;
    font-style: normal;
    font-weight: 600;
}

.placeholder {
    width: 40px;
}

.user-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    padding: 20px 16px;
    background-color: #FFFFFF;
}

.user-bio {
    width: 100%;
    color: #1A1A1A;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-top: 12px;
}
</style>

