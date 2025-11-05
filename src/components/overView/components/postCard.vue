<script setup>
import { defineProps, defineEmits } from 'vue'
import postUserCard from './postUserCard.vue'
import postContent from './postContent.vue'
import postActions from './postActions.vue'

defineProps({
    item: Object,
    processTextWithLinks: Function
})

const emit = defineEmits(['userClick', 'details', 'action'])

const handleUserClick = () => {
    emit('userClick')
}

const handleDetails = () => {
    emit('details')
}

const handleAction = (type) => {
    emit('action', type)
}
</script>

<template>
    <div class="card">
        <postUserCard
            :userHeadUrl="item.userHeadUrl"
            :userNick="item.userNick"
            :userName="item.userName"
            :relativeTime="item.relativeTime"
            :authTypeInfo="item.authTypeInfo"
            @userClick="handleUserClick"
            @follow="handleUserClick"
            @menu="handleUserClick"
        />
        <postContent
            :contentPreview="item.contentPreview"
            :content="item.content"
            :topics="item.topics"
            :thumbnailImages="item.thumbnailImages"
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

