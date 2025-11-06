<script setup>
import { defineProps, defineEmits } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

defineProps({
    userHeadUrl: String,
    userNick: String,
    userName: String,
    authTypeInfo: Object,
    isFollowed: Boolean,
    blogsCount: Number,
    byLikeCount: Number,
    fansCount: Number
})

const emit = defineEmits(['follow', 'menu'])

const handleFollow = () => {
    emit('follow')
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
                <div class="mark" v-if="authTypeInfo" :style="{ borderColor: authTypeInfo.color }">
                    <img v-lazy="authTypeInfo.iconUrl" class="mark-img" />
                    <div class="name" :style="{ color: authTypeInfo.color }">
                        {{ userNick }}
                    </div>
                </div>
                <div class="name" v-else>
                    {{ userNick }}
                </div>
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
        <div class="action-section">
            <button 
                class="follow-btn" 
                :class="{ followed: isFollowed }"
                @click="handleFollow"
            >
                {{ isFollowed ? t('personalCenter.following') : t('personalCenter.follow') }}
            </button>
            <div class="menu-btn" @click="handleMenu">
                <img src="@/assets/images/card-menu.png" class="menu-icon" />
            </div>
        </div>
    </div>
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

.mark {
    display: flex;
    align-items: center;
    border: 1px solid #3D8AF5;
    border-radius: 30px;
    padding: 2px 8px;
    width: fit-content;
}

.mark-img {
    width: 18px;
    height: 18px;
    margin-right: 4px;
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
    background: #FFFFFF;
    color: #3D8AF5;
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

