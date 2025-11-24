<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { getCommunityInfoNew, getCommentList, getLikeUserList } from '@/api/home'
import { useI18n } from "vue-i18n"
import { Swiper, SwiperSlide } from 'swiper/vue'
import 'swiper/css'
import 'swiper/css/pagination'
import { Pagination } from 'swiper/modules'
import { BASE_OSS_URL } from '@/config'

const { t } = useI18n()

const props = defineProps({
  linkUrl: { type: String, default: '' }
})

const detail = ref(null)
const loading = ref(false)
const comments = ref([])
const likeUsers = ref([])
const activeTab = ref('comment')

// OSS 加速域名
function replaceOssHost(url) {
  try {
    const u = new URL(url)
    return `${BASE_OSS_URL}${u.pathname}${u.search}${u.hash}`
  } catch {
    return url
  }
}
function prefetchImage(url) {
  try { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = url } catch {}
}

// 组件挂载时获取帖子详情
onMounted(() => {
  if (props.linkUrl) {
    fetchCommunityDetail(props.linkUrl)
  }
})
// 解析linkUrl中的id并获取帖子详情
async function fetchCommunityDetail(linkUrl) {
  try {
    console.log('开始解析linkUrl:', linkUrl)
    
    // 解析linkUrl中的id
    let articleId = null
    
    // 如果linkUrl直接是数字ID，直接使用
    if (/^\d+$/.test(linkUrl)) {
      articleId = linkUrl
      console.log('linkUrl直接是数字ID:', articleId)
    }
    // 尝试从URL中提取id参数
    else if (linkUrl.includes('id=')) {
      console.log('URL包含id参数，开始解析...')
      const match = linkUrl.match(/[?&]id=([^&#]*)/)
      if (match) {
        articleId = match[1]
        console.log('从linkUrl中解析到的文章ID:', articleId)
      }
    }
    // 如果URL中没有id参数，尝试从路径中提取
    else if (linkUrl.includes('/articledetail/')) {
      console.log('尝试从路径中提取ID...')
      const match = linkUrl.match(/\/articledetail\/([^\/\?#]+)/)
      if (match) {
        articleId = match[1]
        console.log('从linkUrl路径中解析到的文章ID:', articleId)
      }
    }
    // 如果还是没找到，尝试使用URLSearchParams
    else {
      console.log('尝试使用URLSearchParams解析...')
      try {
        const url = new URL(linkUrl)
        articleId = url.searchParams.get('id')
        if (articleId) {
          console.log('使用URLSearchParams解析到的文章ID:', articleId)
        }
      } catch (urlError) {
        console.log('URLSearchParams解析失败:', urlError)
      }
    }
    
    if (articleId) {
      console.log('最终获取到的文章ID:', articleId)
      // 调用getCommunityInfoNew获取帖子详情
      const response = await getCommunityInfoNew(articleId)
      console.log('获取到的帖子详情:', response)
      
      if (response.data?.content?.data) {
        const item = response.data.content.data
        // 使用与detailsView.vue相同的key结构存储帖子详情
        const images = Array.isArray(item.images)
          ? item.images
          : [item.images].filter(Boolean)
        const replacedImages = images.map((u) => replaceOssHost(u))
        detail.value = {
          userHeadUrl: item.userHeadUrl,
          userNick: item.userNick,
          relativeTime: item.relativeTime,
          content: item.content,
          topics: item.topics,
          images: replacedImages,
          likeCount: item.likeCount,
          commentCount: item.commentCount,
          forwardCount: item.forwardCount,
          browseCount: item.browseCount,
          articleId: item.articleId,
          userName: item.userName,
        }
        console.log('帖子详情数据:', detail.value)

        // 强制用新域名重新发起请求 & 预取
        const tmp = detail.value.images
        detail.value.images = []
        await nextTick()
        detail.value.images = tmp
        tmp.forEach((u) => prefetchImage(u))
        
        // 获取到帖子详情后，自动获取评论和点赞信息
        await getComments(articleId)
        await getLikeUsers(articleId)
      } else {
        console.log('未获取到帖子详情数据')
      }
    } else {
      console.log('无法从linkUrl中解析到文章ID')
    }
  } catch (error) {
    console.error('获取帖子详情失败:', error)
  }
}


// 获取评论列表
const getComments = async (articleId) => {
  if (!articleId) return;
  try {
    const response = await getCommentList(articleId);
    const list = response.data?.content?.data?.list || [];
    comments.value = list.map((item) => ({
      userNick: item.userNick,
      userHeadUrl: item.userHeadUrl,
      content: item.content,
      likeCount: item.likeCount,
      createTime: formatTime(item.createTime),
    }));
    console.log('获取到的评论列表:', comments.value)
  } catch (e) {
    console.error("获取评论失败", e);
    comments.value = [];
  }
};

// 获取点赞用户列表
const getLikeUsers = async (articleId) => {
  if (!articleId) return;
  try {
    const response = await getLikeUserList(articleId);
    const list = response.data?.content?.data?.list || [];
    likeUsers.value = list.map((item) => ({
      userHeaderUrl: item.userHeaderUrl,
      likeTime: item.likeTime,
      userNick: item.userNick,
    }));
    console.log('获取到的点赞用户列表:', likeUsers.value)
  } catch (e) {
    console.error("获取点赞用户失败", e);
    likeUsers.value = [];
  }
};

// 时间戳格式化函数
function formatTime(ts) {
  if (!ts) return "";
  const date = new Date(ts);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${h}:${min}`;
}

// 添加缺失的函数
function handleShowToast(msg) {
  console.log('Toast:', msg)
}

function handleShowDialog() {
  console.log('Show dialog')
}
</script>



<template> 
 <div class="share-article" v-if="detail">
        <div class="card-header">
          <div class="personal-info" @click="handleShowToast(t('homeView.message.downAppTips'))">
            <img v-lazy="detail.userHeadUrl" class="avatar-img" />
            <div class="name-time">
              <span class="name">{{ detail.userNick }}</span>
              <span class="card-time">ID:{{ detail.userName }}</span>
            </div>
          </div>
          <div class="follow-info" @click="handleShowDialog">
            <!-- <div class="follow-btn">
              <span class="follow-text">{{ t("homeView.message.follow") }}</span>
            </div> -->
            <div class="card-menu-icon">
              <img src="@/assets/images/card-menu.png" class="card-menu-img" />
            </div>
          </div>
        </div>
        <div class="card-text">
          <div class="card-text-content">{{ detail.content }}</div>
          <!-- <br> -->
          <div class="card-text-topic" v-for="(topic, idx) in detail.topics" :key="idx">
            #{{ topic }}
          </div>
        </div>
        <div class="card-img" v-if="detail.images && detail.images.length">
          <Swiper :slides-per-view="1" :loop="detail.images.length > 1" :modules="[Pagination]"
            :pagination="{ clickable: true }" class="card-swiper">
            <SwiperSlide v-for="(img, imgIndex) in detail.images" :key="imgIndex">
              <img :src="img" class="card-img-icon" />
            </SwiperSlide>
          </Swiper>
        </div>
        <div class="card-menu">
          <div class="like menu-div">
            <img src="@/assets/images/nolike-icon.png" class="menu-icon" />
            <span class="menu-text">{{ detail.likeCount }}</span>
          </div>
          <div class="comment menu-div">
            <img src="@/assets/images/comment-icon.png" class="menu-icon" />
            <span class="menu-text">{{ detail.commentCount }}</span>
          </div>
          <div class="forward menu-div" @click.stop="handleShowDialog">
            <img src="@/assets/images/forward-icon.png" class="menu-icon" />
            <span class="menu-text">{{ detail.forwardCount }}</span>
          </div>
          <div class="hot menu-div">
            <img src="@/assets/images/hot-icon.png" class="menu-icon" />
            <span class="menu-text">{{ detail.browseCount }}</span>
          </div>
        </div>
        <div class="line2"></div>
        <!-- 评论/点赞Tab切换 -->
        <div class="comments-likes">
          <div class="comment-Details" @click="activeTab = 'comment'">
            <span class="comment-text" :class="{ underline: activeTab === 'comment' }">{{
              t("detailsView.comment") }}</span>
          </div>
          <div class="like-Details" @click="activeTab = 'like'">
            <span class="like-text" :class="{ underline: activeTab === 'like' }">{{ t("detailsView.like")
            }}</span>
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
              <img src="@/assets/images/comment-like.png" class="comment-like" />
              <p class="like-num">{{ comment.likeCount }}</p>
            </div>
            <div class="comment-line"></div>
          </div>
        </div>
        <!-- 点赞内容 -->
        <div class="more-like" v-if="activeTab === 'like'">
          <div v-if="likeUsers.length === 0" style="color: #999; padding: 16px 0">
          </div>
          <div class="likepeople-info" v-for="(user, idx) in likeUsers" :key="idx">
            <div class="avatar">
              <img :src="user.userHeaderUrl" class="like-avatar" />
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
</template>

<style scoped>
.share-article {
  width: 100%;
  margin: 0 auto;
  margin-top: 20px;
}
/* 文章样式 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 95%;
  margin-top: 10px;
  margin: 0 auto;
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
  font-feature-settings: "liga" off, "clig" off;
  font-family: "Helvetica Neue";
  font-size: 14px;
  font-style: normal;
  font-weight: 700;
}

.card-time {
  color: #6e6e6e;
  font-feature-settings: "liga" off, "clig" off;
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
  border: 1px solid #3d8af5;
  background: #3d8af5;
  padding: 3px 10px;
  justify-content: center;
  align-items: center;
}

.follow-text {
  color: #fff;
  font-feature-settings: "liga" off, "clig" off;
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
.card-text-content {
  color: #1a1a1a;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  line-height: 22px; /* 137.5% */
  width: 95%;
  margin: 0 auto;
  word-break: break-word;          /* 或者 break-all，不含空格的字符串也可断行 */
  overflow-wrap: anywhere;         /* 更激进的断行，现代浏览器支持更好 */
  box-sizing: border-box;          /* 避免未来加内边距时的视觉超宽 */
  max-width: 100%;                 /* 进一步限制 */
}

.card-text-topic {
  color: #3d8af5;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 15px;
  font-style: normal;
  font-weight: 400;
  margin-top: 5px;
}

.card-img {
  display: flex;
  margin-top: 20px;
  width: 100%;
  margin: 0 auto;
  align-items: center;
  justify-content: center;
}

.card-img-icon {
  width: 100%;
  /* height: auto; */
  max-height: 551px;
  object-fit: cover;
  /* border-radius: 8px; */
}

.card-menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 90%;
  margin: 0 auto;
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
  font-feature-settings: "liga" off, "clig" off;
  font-family: Inter;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}

.line2 {
  width: 100%;
  height: 5px;
  background-color: #f1f1f1;
  margin: 0 auto;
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
  width: 100%;
  margin: 0 auto;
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
  width: 90%;
  margin: 0 auto;
  margin-top: 10px;
  gap: 10px;
  margin-bottom: 100px;
}
.comment-item {
  width: 100%;
  margin: 0 auto;
}
.people-info {
  display: flex;
  gap: 10px;
}
.comment-avatar-img {
  border-radius: 14px;
  width: 40px;
  height: 40px;
}
.comment-name-time {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}
.comment-name {
  color: #000;
  font-family: Roboto;
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
  line-height: normal;
}
.comment-time {
  color: #999;
  font-family: Roboto;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
}

.comment-content {
  display: flex;
  color: var(--Grays-Black, var(--Grays-Black, #000));
  font-family: "SF Pro Text";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2; /* 138.462% */
  word-wrap: break-word;
  word-break: break-all;
  white-space: pre-wrap;
  width: 80%;
  margin: 0 auto;
}
.comment-like-icon {
  display: flex;
  align-items: center;
  /* justify-content: flex-start; */
  gap: 5px;
  margin-left: 45px;
  margin-top: 5px;
  justify-content: baseline;
}
.like-num {
  color: #838993;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "SF Pro";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2; /* 157.143% */
}
.comment-like {
  width: 13px;
  height: 12px;
}
.comment-line {
  border: 1px solid #e5e5e5;
  height: 1px;
  width: 95%;
  margin-top: 10px;
  margin-bottom: 10px;
}

.comment-text.underline,
.like-text.underline {
  border-bottom: none;
  color: #3d8af5;
  text-decoration: underline;
  text-decoration-color: #3d8af5;
  text-decoration-thickness: 4px;
  text-underline-offset: 15px; /* 下划线距离文字的距离 */
}
.more-like {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 5px;
  width: 90%;
  margin: 0 auto;
  margin-top: 10px;
  margin-bottom: 100px;
  gap: 15px;
  height: auto;
}
.likepeople-info {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}
.like-avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
}
.like-name-time {
  display: flex;
  flex-direction: column;
}
.like-name {
  color: #000;
  font-family: Roboto;
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
  line-height: 1.2;
}
.like-time {
  color: #999;
  font-family: Roboto;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
}
.card-swiper {
  width: 100%;
  /* height: 551px; */
}

:deep(.swiper-pagination-bullet) {
  background: #3d8af5;
  opacity: 0.5;
}
:deep(.swiper-pagination-bullet-active) {
  background: #3d8af5;
  opacity: 1;
}
.swiper-slide {
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-group{
    display: flex;
    align-items: center;
    justify-content: flex-start;
    background-color: #F1F1F1;
    width: 105%;
    margin-top: 8px;
}
.group-info{
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #F1F1F1;
    margin-left: 10px;
    width: 95%;
    padding: 5px 0px;
}
.group-head{
    display: flex;
    align-items: center;
    justify-content: flex-start;
}
.group-name{
    display: flex;
    align-items: center;
}
.group-avatar{
    width: 37px;
    height: 37px;
    border-radius: 10px;
}
.group-name{
    margin-left: 10px;
}
.group-num{
    display: flex;
    align-items: center;
    margin-right: 10px;
    gap: 10px;
}
.group1{
    width: 20px;
    height: 20px;
    margin-left: 10px;
}
.group2{
    width: 7px;
    height: 14px;
}
</style>