<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import BaseToast from '@/components/BaseToast.vue'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

const route = useRoute()
const router = useRouter()
const detail = ref(null)
const loading = ref(false)
const error = ref(null)
const currentImageIndex = ref({})   // 当前图片索引
const touchStartX = ref({})         // 触摸/鼠标开始位置
const isDragging = ref({})          // 是否正在拖动
const comments = ref([]) // 评论列表
const activeTab = ref('comment') // 新增，默认展示评论
const showToast = ref(false)
const toastMsg = ref('')
const likeUsers = ref([]) // 点赞用户列表



onMounted(async () => {
    await fetchData()
    await getComments()
})

const fetchData = async () => {
    loading.value = true
    error.value = null
    try {
        const articleId = route.params.id
        const response = await axios.post('/api/webApi/communityInfo', { articleId })
        // 假设接口返回的数据结构为 response.data.content.data
        const item = response.data?.content?.data
        if (item) {
            detail.value = {
                userHeadUrl: item.userHeadUrl,
                userNick: item.userNick,
                relativeTime: item.relativeTime,
                content: item.content,
                topics: item.topics,
                images: Array.isArray(item.images) ? item.images : [item.images].filter(Boolean),
                likeCount: item.likeCount,
                commentCount: item.commentCount,
                forwardCount: item.forwardCount,
                browseCount: item.browseCount,
                articleId: item.articleId,
                userName: item.userName,
            }
        } else {
            error.value = '未获取到详情数据'
        }
    } catch (e) {
        error.value = '获取详情失败'
        console.error(e)
    } finally {
        loading.value = false
    }
}

const getComments = async () => {
    if (!detail.value?.articleId) return
    try {
        const response = await axios.post('/api/webApi/commentList', {
            articleId: detail.value.articleId
        })
        const list = response.data?.content?.data?.list || []
        comments.value = list.map(item => ({
            userNick: item.userNick,
            userHeadUrl: item.userHeadUrl,
            content: item.content,
            likeCount: item.likeCount,
            createTime: formatTime(item.createTime)
        }))
    } catch (e) {
        console.error('获取评论失败', e)
        comments.value = []
    }
}

const getLikeUsers = async () => {
    if (!detail.value?.articleId) return
    try {
        const response = await axios.post('/api/webApi/getLikeUserList', null, {
            params: { articleId: detail.value.articleId }
        })
        const list = response.data?.content?.data?.list || []
        likeUsers.value = list.map(item => ({
            userHeaderUrl: item.userHeaderUrl,
            likeTime: item.likeTime,
            userNick: item.userNick
        }))
    } catch (e) {
        console.error('获取点赞用户失败', e)
        likeUsers.value = []
    }
}

// 监听activeTab切换到like时拉取点赞用户
watch(activeTab, (val) => {
    if (val === 'like') {
        getLikeUsers()
    }
})

// 时间戳格式化函数
function formatTime(ts) {
    if (!ts) return ''
    const date = new Date(ts)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const min = String(date.getMinutes()).padStart(2, '0')
    return `${y}-${m}-${d} ${h}:${min}`
}

// 处理触摸/鼠标开始事件
const handleStart = (event, index = 0) => {
    isDragging.value[index] = true
    touchStartX.value[index] = event.type === 'touchstart' ? event.touches[0].clientX : event.clientX
}

// 处理触摸/鼠标结束事件
const handleEnd = (event, index = 0) => {
    if (!isDragging.value[index]) return
    isDragging.value[index] = false
    const endX = event.type === 'touchend' ? event.changedTouches[0].clientX : event.clientX
    const diff = touchStartX.value[index] - endX
    if (Math.abs(diff) > 50) {
        if (diff > 0) {
            changeImage(index, 'next')
        } else {
            changeImage(index, 'prev')
        }
    }
}

// 处理鼠标移动事件
const handleMove = (event, index = 0) => {
    if (!isDragging.value[index]) return
    const currentX = event.clientX
    const diff = touchStartX.value[index] - currentX
    if (Math.abs(diff) > 50) {
        if (diff > 0) {
            changeImage(index, 'next')
        } else {
            changeImage(index, 'prev')
        }
        touchStartX.value[index] = currentX
    }
}

// 处理鼠标离开事件
const handleLeave = (index = 0) => {
    isDragging.value[index] = false
}

// 切换图片的方法
const changeImage = (index = 0, direction) => {
    if (!currentImageIndex.value[index]) {
        currentImageIndex.value[index] = 0
    }
    const totalImages = detail.value?.images?.length || 0
    if (totalImages === 0) return
    if (direction === 'next') {
        currentImageIndex.value[index] = (currentImageIndex.value[index] + 1) % totalImages
    } else {
        currentImageIndex.value[index] = (currentImageIndex.value[index] - 1 + totalImages) % totalImages
    }
}

function goBack() {
    router.push({ name: 'homeView' })
}

function handleShowToast(msg) {
    toastMsg.value = msg
    showToast.value = true
}

function handleForward() {
    // 构造当前详情页链接
    const url = window.location.origin + '/details/' + detail.value.articleId
    if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
            handleShowToast(t('homeView.message.shareTips'))
        })
    } else {
        // 兼容旧浏览器
        const input = document.createElement('input')
        input.value = url
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        handleShowToast(t('homeView.message.shareTips'))
    }
}

</script>

<template>
    <div class="box">
        <div class="header" @click="goBack">
            <img src="../assets/images/back.png" class="back-img" />
        </div>
        <div class="content" v-if="detail">
            <div class="card-header">
                <div class="personal-info" @click="handleShowToast(t('homeView.message.downAppTips'))">
                    <img :src="detail.userHeadUrl" class="avatar-img" />
                    <div class="name-time">
                        <span class="name">{{ detail.userNick }}</span>
                        <span class="card-time">ID:{{ detail.userName }}</span>
                    </div>
                </div>
                <div class="follow-info" @click="handleShowToast(t('homeView.message.downAppTips'))">
                    <div class="follow-btn">
                        <span class="follow-text">{{t('homeView.message.follow')}}</span>
                    </div>
                    <div class="card-menu-icon">
                        <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                    </div>
                </div>
            </div>
            <div class="card-text">
                <div class="card-text-content">{{ detail.content }}</div>
                <!-- <br> -->
                <div class="card-text-topic" v-for="(topic, idx) in detail.topics" :key="idx">#{{ topic }}</div>
            </div>
            <div class="card-img" v-if="detail.images && detail.images.length">
                <div class="image-container" @touchstart="(e) => handleStart(e, 0)" @touchend="(e) => handleEnd(e, 0)"
                    @mousedown="(e) => handleStart(e, 0)" @mouseup="(e) => handleEnd(e, 0)"
                    @mousemove="(e) => handleMove(e, 0)" @mouseleave="() => handleLeave(0)">
                    <img :src="detail.images[currentImageIndex[0] || 0]" class="card-img-icon" />
                    <!-- 图片指示器 -->
                    <div class="image-indicators" v-if="detail.images.length > 1">
                        <span v-for="(_, imgIndex) in detail.images" :key="imgIndex"
                            :class="{ active: (currentImageIndex[0] || 0) === imgIndex }"></span>
                    </div>
                </div>
            </div>
            <div class="card-menu">
                <div class="like menu-div">
                    <img src="../assets/images/nolike-icon.png" class="menu-icon" />
                    <span class="menu-text">{{ detail.likeCount }}</span>
                </div>
                <div class="comment menu-div">
                    <img src="../assets/images/comment-icon.png" class="menu-icon" />
                    <span class="menu-text">{{ detail.commentCount }}</span>
                </div>
                <div class="forward menu-div" @click.stop="handleForward">
                    <img src="../assets/images/forward-icon.png" class="menu-icon" />
                    <span class="menu-text">{{ detail.forwardCount }}</span>
                </div>
                <div class="hot menu-div">
                    <img src="../assets/images/hot-icon.png" class="menu-icon" />
                    <span class="menu-text">{{ detail.browseCount }}</span>
                </div>
            </div>
            <div class="line">
            </div>
            <!-- 评论/点赞Tab切换 -->
            <div class="comments-likes">
                <div class="comment-Details" @click="activeTab = 'comment'">
                    <span class="comment-text" :class="{ underline: activeTab === 'comment' }">{{t('detailsView.comment')}}</span>
                </div>
                <div class="like-Details" @click="activeTab = 'like'">
                    <span class="like-text" :class="{ underline: activeTab === 'like' }">{{t('detailsView.like')}}</span>
                </div>
            </div>
            <!-- 评论内容 -->
            <div class="more-comments" v-if="activeTab === 'comment' && comments.length">
                <div v-for="(comment, idx) in comments" :key="idx" class="comment-item">
                    <div class="people-info">
                        <div class="comment-avatar">
                            <img :src="comment.userHeadUrl" class="comment-avatar-img" />
                        </div>
                        <div class="comment-name-time">
                            <div class="comment-name">
                                <span>{{ comment.userNick }}</span>
                            </div>
                            <div class="comment-time">
                                <span>{{ comment.createTime }}</span>
                            </div>
                        </div>
                    </div>
                    <div class="comment-content">
                        {{ comment.content }}
                    </div>
                    <div class="comment-like-icon">
                        <img src="../assets/images/comment-like.png" class="comment-like" />
                        <p class="like-num">{{ comment.likeCount }}</p>
                    </div>
                    <div class="comment-line"></div>
                </div>
            </div>
            <!-- 点赞内容 -->
            <div class="more-like" v-if="activeTab === 'like'">
                <div v-if="likeUsers.length === 0" style="color:#999;padding:16px 0;"></div>
                <div class="likepeople-info" v-for="(user, idx) in likeUsers" :key="idx">
                    <div class="avatar">
                        <img :src="user.userHeaderUrl" class="like-avatar">
                    </div>
                    <div class="like-name-time">
                        <div class="like-name">
                            <span>{{ user.userNick }}</span>
                        </div>
                        <div class="like-time">
                            <span>{{ user.likeTime }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <BaseToast v-model="showToast" :message="toastMsg" />
</template>

<style scoped>
.box {
    width: 100%;
    height: 100%;
    overflow: auto;
}

.header {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    margin-top: 15px;
    width: 95%;
    margin-left: 10px;
    margin-bottom: 15px;
}

.back-img {
    width: 16px;
    height: 16px;

}

.content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 95%;
    margin: 0 auto;
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 10px;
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
    width: 37px;
    height: 37px;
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
    padding: 3px 10px;
    justify-content: center;
    align-items: center;
}

.follow-text {
    color: #FFF;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 500;
}

.card-menu-img {
    width: 24px;
    height: 24px;
}

.card-text {
    /* display: flex; */
    justify-content: flex-start;
    align-items: flex-start;
    flex-wrap: wrap;
    width: 100%;
    margin-top: 10px;
}
.card-text-content{
    color: #1A1A1A;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px; /* 137.5% */
}

.card-text-topic {
    color: #3D8AF5;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    margin-top: 5px;
}

.card-img {
    display: flex;
    margin-top: 20px;
    width: 105%;
}

.card-img-icon {
    width: 452px;
    height: 551px;
}

.card-menu {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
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

.line {
    width: 105%;
    height: 10px;
    background-color: #F1F1F1;
    ;
}

.image-indicators {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 10;
    background: rgba(0, 0, 0, 0.3);
    padding: 4px 8px;
    border-radius: 12px;
}

.image-indicators span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.5);
    transition: all 0.3s ease;
}

.image-indicators span.active {
    background: white;
    transform: scale(1.2);
}

.image-container {
    position: relative;
    width: 100%;
    height: 551px;
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
    cursor: grab;
    display: flex;
    justify-content: center;
}

.image-container:active {
    cursor: grabbing;
}

.image-indicators span.active {
    background: white;
    transform: scale(1.2);
}

.comments-likes {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 20px;
    width: 105%;
    border-bottom: solid 1px rgba(0, 0, 0, 0.1);
}

.comment-Details {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 16px 0px 16px 0px;
    margin-left: 15px;
}

.like-Details {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 16px 0px 16px 0px;
    margin-left: 15px;
}

.more-comments {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    width: 100%;
    margin-top: 15px;
    margin-left: 15px;
    gap: 10px;
    margin-bottom: 100px;
}
.comment-item{
    width: 100%;
    margin: 0 auto;
}
.people-info{
    display: flex;
    gap: 5px;
}
.comment-avatar-img{
    border-radius: 14px;
    width: 40px;
    height: 40px;
}
.comment-name-time{
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
}
.comment-name{
    color: #000;
    font-family: Roboto;
    font-size: 16px;
    font-style: normal;
    font-weight: 700;
    line-height: normal;
}
.comment-time{
    color: #999;
    font-family: Roboto;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}

.comment-content{
    display: flex;
    margin-left: 45px;
    margin-top: 10px;
    color: var(--Grays-Black, var(--Grays-Black, #000));
    font-family: "SF Pro Text";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2; /* 138.462% */
}
.comment-like-icon{
    display: flex;
    align-items: center;
    /* justify-content: flex-start; */
    gap: 5px;
    margin-left: 45px;
    margin-top: 5px;
    justify-content: baseline;
}
.like-num{
    color: #838993;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2; /* 157.143% */
}
.comment-like{
    width: 13px;
    height: 12px;
}
.comment-line{
    border: 1px solid #e5e5e5;
    height: 1px;
    width: 95%;
    margin-top: 10px;
    margin-bottom: 10px;
}

.comment-text.underline,
.like-text.underline {
    border-bottom: none;
    color: #3D8AF5;
    text-decoration: underline;
    text-decoration-color: #3D8AF5;
    text-decoration-thickness: 4px;
    text-underline-offset: 15px; /* 下划线距离文字的距离 */
}
.more-like{
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 5px;
    width: 95%;
    margin-top: 15px;
    margin-bottom: 100px;
    gap: 15px;
    height: auto;
}
.likepeople-info{
    display:flex;
    align-items: center;
    justify-content: flex-start;
    gap: 5px;
}
.like-avatar{ 
    width: 40px;
    height: 40px;
    border-radius:14px;
}
.like-name-time{
    display: flex;
    flex-direction: column;
}
.like-name{
    color: #000;
    font-family: Roboto;
    font-size: 16px;
    font-style: normal;
    font-weight: 700;
    line-height: 1.2;
}
.like-time{
    color: #999;
    font-family: Roboto;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}
</style>