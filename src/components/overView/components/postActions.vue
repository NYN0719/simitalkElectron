<script setup>
import { defineProps, defineEmits, computed } from 'vue'

const props = defineProps({
    likeCount: Number,
    commentCount: Number,
    forwardCount: Number,
    browseCount: Number,
    shareCount: Number,
    like: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['action'])

// 卡片菜单数据数组 - 使用计算属性以响应isLiked变化
const cardMenuItems = computed(() => [
    {
        type: 'like',
        icon: props.like ? require('@/assets/images/like-icon.png') : require('@/assets/images/nolike-icon.png'),
        countKey: 'likeCount',
        class: 'like'
    },
    {
        type: 'comment',
        icon: require('@/assets/images/comment-icon.png'),
        countKey: 'commentCount',
        class: 'comment'
    },
    {
        type: 'forward',
        icon: require('@/assets/images/forward-icon.png'),
        countKey: 'forwardCount',
        class: 'forward'
    },
    {
        type: 'share',
        icon: require('@/assets/images/share-icon.png'),
        countKey: 'shareCount',
        class: 'share'
    },
    {
        type: 'hot',
        icon: require('@/assets/images/hot-icon.png'),
        countKey: 'browseCount',
        class: 'hot'
    }
])

const handleAction = (type) => {
    emit('action', type)
}

// 调试：打印计算属性的值
// console.log('cardMenuItems:', cardMenuItems.value)
</script>

<template>
    <div class="card-menu">
        <div 
            v-for="menuItem in cardMenuItems" 
            :key="menuItem.type" 
            :class="[menuItem.class, 'menu-div']"
            @click="handleAction(menuItem.type)"
        >
            <img :src="menuItem.icon" class="menu-icon" />
            <span class="menu-text">{{ 
                menuItem.countKey === 'likeCount' ? likeCount :
                menuItem.countKey === 'commentCount' ? commentCount :
                menuItem.countKey === 'shareCount' ? shareCount :
                menuItem.countKey === 'forwardCount' ? forwardCount :
                browseCount
            }}</span>
        </div>
    </div>
</template>

<style scoped>
.card-menu {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    padding: 10px 0px;
}

.menu-icon {
    width: 24px;
    height: 24px;
}

.menu-div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    transition: opacity 0.3s ease;
}

.menu-text {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}
</style>

