<script setup>
import { defineProps, defineEmits } from 'vue'
import postUserCard from './postUserCard.vue'
import postContent from './postContent.vue'
import postActions from './postActions.vue'
import useAction from '@/useHooks/useAction'

const props = defineProps({
    item: Object,
    processTextWithLinks: Function
})

const emit = defineEmits(['userClick', 'details', 'action', 'follow', 'menu', 'imagePreview'])

// 使用 useAction 获取转发功能
const { handleActionForward } = useAction()

const handleUserClick = () => {
    emit('userClick', props.item)
}

const handleFollow = () => {
    // 关注按钮点击事件，不触发 userClick
    emit('follow', props.item)
}

const handleMenu = () => {
    // 菜单按钮点击事件，不触发 userClick
    emit('menu', props.item)
}

const handleDetails = () => {
    emit('details')
}

const handleAction = (type) => {
    if (type === 'forward') {
        // 处理转发逻辑
        handleActionForward(props.item)
    } else {
        // 其他操作继续向上传递
        emit('action', type)
    }
}
</script>

<template>
    <div class="card">
        <postUserCard
            :userHeadUrl="item.userHeadUrl"
            :userNick="item.userNick"
            :userName="item.userName"
            :userId="item.userId"
            :articleId="item.articleId"
            :relativeTime="item.relativeTime"
            :authTypeInfo="item.authTypeInfo"
            :communityName="item.communityName"
            :communityId="item.communityId"
            :follower="item.follower" 
            @userClick="handleUserClick"
            @follow="handleFollow"
            @menu="handleMenu"
        />
        <postContent
            :contentPreview="item.contentPreview"
            :content="item.content"
            :topics="item.topics"
            :thumbnailImages="item.thumbnailImages"
            :images="item.images"
            :groupHeadUrl="item.groupHeadUrl"
            :groupName="item.groupName"
            :groupCurrenPersonNum="item.groupCurrenPersonNum"
            :processTextWithLinks="processTextWithLinks"
            @click="handleDetails"
            @more="handleDetails"
        />
        <postActions
            :likeCount="item.likeCount"
            :commentCount="item.commentCount"
            :forwardCount="item.forwardCount"
            :browseCount="item.browseCount"
            :shareCount="item.shareCount"
            :like="item.like"
            @action="handleAction"
        />
        <div class="line"></div>
    </div>
</template>

<style scoped>
.card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 100%;
    margin: 0 auto;
}

.line {
    width: 100%;
    height: 5px;
    background-color: #F1F1F1;
}
</style>

