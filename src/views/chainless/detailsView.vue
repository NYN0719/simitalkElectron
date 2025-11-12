<script setup>
import { ref, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { getCommunityInfoNew, getCommentList, getLikeUserList } from "@/api/home";
import { BASE_OSS_URL } from "@/config";
import { isMobile } from '@/utils/isMobile'
import AppDialog from "@/components/simiPublic/AppDialog.vue";
import { getDownloadLinks } from '@/utils/downloadManager'
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const detail = ref(null);
const loading = ref(false);
const comments = ref([]); // 评论列表
const activeTab = ref("comment"); // 新增，默认展示评论
const showToast = ref(false);
const toastMsg = ref("");
const likeUsers = ref([]); // 点赞用户列表

const showDialog = ref(false);
function handleShowDialog() {
  showDialog.value = true;
}

// 链接识别和处理 - 支持 http(s):// 和 www. 开头的链接
const linkRegex = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/g

// 处理文本中的链接
const processTextWithLinks = (text) => {
  if (!text || typeof text !== 'string') return ''
  
  try {
    // 移除所有可能导致问题的字符，包括Vue模板语法
    let cleanText = text
      .replace(/\{\{[^}]*\}\}/g, '') // 移除Vue插值语法
      .replace(/\{[^}]*\}/g, '') // 移除其他大括号内容
      .replace(/[<>]/g, '') // 移除尖括号
      .trim()
    
    if (!cleanText) return ''
    
    // 转义HTML特殊字符
    let processedText = cleanText
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
    
    // 处理链接
    return processedText.replace(linkRegex, (url) => {
      try {
        const cleanUrl = url.replace(/[.,;!?]+$/, '')
        const punctuation = url.slice(cleanUrl.length)
        
        const fullUrl = cleanUrl.startsWith('www.') ? `https://${cleanUrl}` : cleanUrl
        
        // 验证URL格式
        try {
          new URL(fullUrl)
        } catch {
          return url // 如果不是有效URL，返回原文本
        }
        
        const safeUrl = encodeURI(fullUrl)
        const safeDisplayUrl = cleanUrl
        
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-link">${safeDisplayUrl}</a>${punctuation}`
      } catch {
        return url
      }
    })
  } catch (error) {
    console.error('链接处理出错:', error)
    return text.replace(/[<>&"'{}]/g, '')
  }
}

// 图片预览相关
const showImagePreview = ref(false)
const previewImageUrl = ref('')
const previewImageList = ref([])
const currentPreviewIndex = ref(0)

const openImagePreview = (imageUrl, event) => {
    event.stopPropagation()
    previewImageUrl.value = imageUrl
    // 使用原图 images 进行预览
    previewImageList.value = detail.value?.images || []
    currentPreviewIndex.value = previewImageList.value.findIndex(img => img === imageUrl)
    showImagePreview.value = true
}

const closeImagePreview = () => {
    showImagePreview.value = false
    previewImageUrl.value = ''
    previewImageList.value = []
    currentPreviewIndex.value = 0
}

// 切换图片
const switchImage = (direction) => {
    if (previewImageList.value.length <= 1) return
    
    if (direction === 'next') {
        currentPreviewIndex.value = (currentPreviewIndex.value + 1) % previewImageList.value.length
    } else {
        currentPreviewIndex.value = (currentPreviewIndex.value - 1 + previewImageList.value.length) % previewImageList.value.length
    }
    previewImageUrl.value = previewImageList.value[currentPreviewIndex.value]
}

// 触摸手势处理
const touchStartX = ref(0)
const touchStartY = ref(0)
const isDragging = ref(false)

const handleTouchStart = (event) => {
    touchStartX.value = event.touches[0].clientX
    touchStartY.value = event.touches[0].clientY
    isDragging.value = false
}

const handleTouchMove = (event) => {
    if (!isDragging.value) {
        const deltaX = Math.abs(event.touches[0].clientX - touchStartX.value)
        const deltaY = Math.abs(event.touches[0].clientY - touchStartY.value)
        if (deltaX > deltaY && deltaX > 10) {
            isDragging.value = true
        }
    }
}

const handleTouchEnd = (event) => {
    if (isDragging.value) {
        const deltaX = event.changedTouches[0].clientX - touchStartX.value
        const threshold = 50 // 滑动阈值
        
        if (Math.abs(deltaX) > threshold) {
            if (deltaX > 0) {
                switchImage('prev')
            } else {
                switchImage('next')
            }
        }
    }
    isDragging.value = false
}

// 添加分享相关的变量和函数
const isLoading = ref(false)

// 设备类型检测
const detectDevice = () => {
    const ua = navigator.userAgent.toLowerCase()
    if (/iphone|ipad|ipod/.test(ua)) return "ios"
    if (/android/.test(ua)) return "android"
    return "other"
}

// 分享文章逻辑
const handleShare = () => { 
  window.open(`https://simitalk.top/appdownload?communityId=${detail.value?.articleId}`, '_blank')
  return
    if (isLoading.value || !detail.value) return
    isLoading.value = true
    
    const device = detectDevice()
    const isMobile = device === "ios" || device === "android"
    
    if (!isMobile) {
        // PC端跳转到下载页面，携带文章ID
        const articleId = detail.value.articleId || ''
        const downloadUrl = `https://simitalk.top/appdownload?communityId=${articleId}`
        isLoading.value = false
        window.open(downloadUrl, '_blank')
        return
    }
    
    // 构造App内的文章链接 - 使用communityId作为文章ID
    const communityId = detail.value.articleId
    let scheme
    
    if (device === "ios") {
        // iOS设备：直接尝试打开App
        const appScheme = `simi://community?communityId=${communityId}`
        
        // 直接使用window.location.href，这是iOS上最可靠的方法
        window.location.href = appScheme
        
        // 设置一个较短的超时，如果App没有安装，用户会看到错误提示
        // 然后我们跳转到下载页面，携带文章ID
        setTimeout(() => {
            isLoading.value = false
            const downloadUrl = `https://simitalk.top/appdownload?communityId=${communityId}`
            window.location.href = downloadUrl
        }, 2000)
        
        return
    }
    
    // Android设备：直接尝试打开App
    const appScheme = `simi://community?communityId=${communityId}`
    console.log('尝试打开Android App:', appScheme)
    
    // 直接使用window.location.href
    window.location.href = appScheme
    
    // 设置超时检测，如果App没有安装，跳转到下载页面并携带文章ID
    setTimeout(() => {
        isLoading.value = false
        const downloadUrl = `https://simitalk.top/appdownload?communityId=${communityId}`
        window.location.href = downloadUrl
    }, 2000)
}

onMounted(async () => {
  await fetchData();
  await getComments();
});
// 获取详情数据
const fetchData = async () => {
  loading.value = true;
  try {
    const articleId = route.params.id;
    const response = await getCommunityInfoNew(articleId);
   const articledetail = response.data?.content?.data;
    if (articledetail) {
      articledetail.userHeadUrl = articledetail.userHeadUrl ? articledetail.userHeadUrl.replace(articledetail.userHeadUrl.split('/n')[0], BASE_OSS_URL) : articledetail.userHeadUrl;
      articledetail.groupHeadUrl = articledetail.groupHeadUrl ? articledetail.groupHeadUrl.replace(articledetail.groupHeadUrl.split('/n')[0], BASE_OSS_URL) : articledetail.groupHeadUrl;
      
      // 处理 thumbnailImages，确保不为 null
      if (articledetail.thumbnailImages) {
        articledetail.thumbnailImages = Array.isArray(articledetail.thumbnailImages)
          ? articledetail.thumbnailImages.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img)
          : [articledetail.thumbnailImages].filter(Boolean).map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img);
      } else {
        articledetail.thumbnailImages = [];
      }
      
      detail.value = articledetail;
      
      // 处理 images，确保不为 null
      if (articledetail.images && Array.isArray(articledetail.images)) {
        articledetail.images = articledetail.images.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img);
      } else {
        articledetail.images = [];
      }
      console.log('detail.value', detail.value);
    }else{
      detail.value = {};
    }
  } catch (e) {
    console.error(e);
    loading.value = false;
  } finally {
    loading.value = false;
  }
};

/**
* 获取评论列表
*/
const getComments = async () => {
  if (!detail.value?.articleId) return;
  try {
    const response = await getCommentList(detail.value.articleId);
    const list = response.data?.content?.data?.list || [];
    comments.value = list.map((item) => ({
      userHeadUrl: item.userHeadUrl ? item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL) : item.userHeadUrl,
      createTime: formatTime(item.createTime),
      userNick: item.userNick,
      content: item.content,
      likeCount: item.likeCount,
    }));
  } catch (e) {
    console.error("获取评论失败", e);
    comments.value = [];
  }
};

/**
* 获取点赞用户列表
*/
const getLikeUsers = async () => {
  if (!detail.value?.articleId) return;
  try {
    const response = await getLikeUserList(detail.value.articleId);
    const list = response.data?.content?.data?.list || [];
    likeUsers.value = list.map((item) => ({
      userHeaderUrl: item.userHeaderUrl ? item.userHeaderUrl.replace(item.userHeaderUrl.split('/n')[0], BASE_OSS_URL) : item.userHeaderUrl,
      likeTime: item.likeTime,
      userNick: item.userNick,
    }));
  } catch (e) {
    console.error("获取点赞用户失败", e);
    likeUsers.value = [];
  }
};

// 监听activeTab切换到like时拉取点赞用户
watch(activeTab, (val) => {
  if (val === "like") {
    getLikeUsers();
  }
});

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

function goBack() {
  router.push({ name: "home" });
}

function handleShowToast(msg) {
  toastMsg.value = msg;
  showToast.value = true;
}

function handleForward() {
  // 构造当前详情页链接
  const url = window.location.origin + "/articledetail/" + detail.value.articleId;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => {
      handleShowToast(t("homeView.message.shareTips"));
    });
  } else {
    // 兼容旧浏览器
    const input = document.createElement("input");
    input.value = url;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
    handleShowToast(t("homeView.message.shareTips"));
  }
}

const goDownload = (articleId) => {
    const downloadUrl = `https://simitalk.top/appdownload?communityId=${articleId}`
    // window.location.href = downloadUrl
    window.open(downloadUrl, '_blank')
}
</script>

<template>
  <div class="box">
    <div class="header" @click="goBack">
      <img src="@/assets/images/back.png" class="back-img" />
    </div>
    <div class="content" v-if="detail">
      <div class="card-header">
        <div
          class="personal-info"
          @click="handleShowToast(t('homeView.message.downAppTips'))"
        >
          <img v-lazy="detail.userHeadUrl" class="avatar-img" />
          <div class="name-time">
            <span class="name">{{ detail.userNick }}</span>
            <span class="card-time">ID:{{ detail.userName }}</span>
          </div>
        </div>
        <div class="follow-info" @click="goDownload(detail.articleId)">
          <div class="follow-btn">
            <span class="follow-text">{{ t("homeView.message.follow") }}</span>
          </div>
        </div>
      </div>
      <div class="card-mark">
                    <div class="mark-time">
                      <div class="mark-time">
                        <img src="@/assets/images/communityMark.png" class="communityMark" />
                        <div class="card-community">无链社区</div>
                      </div>
                      <div class="card-time">{{ formatTime(detail.createTime) }}</div>
                    </div>
                    <div class="card-right"  @click="goDownload(detail.articleId)">
                      <div class="card-menu-icon">
                        <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                      </div>
                    </div>
        </div>
      <div class="card-text">
        <div class="card-text-content" v-html="detail?.content ? processTextWithLinks(detail.content) : ''"></div>
        <!-- <br> -->
        <div
          class="card-text-topic"
          v-for="(topic, idx) in detail.topics"
          :key="idx"
        >
        <div class="Newtopic">#</div>{{ topic }}
        </div>
      </div>
      <div class="card-img" v-if="detail.images && detail.images.length">
            <!-- 单张图片 -->
            <div v-if="detail.images.length === 1" class="single-image">
                <img :src="detail.images[0]" class="card-img-icon" @click="openImagePreview(detail.images[0], $event)" />
            </div>

            <!-- 两张图片：左右平分 -->
            <div v-else-if="detail.images.length === 2" class="two-images">
                <img :src="detail.images[0]" class="two-img-item" @click="openImagePreview(detail.images[0], $event)" />
                <img :src="detail.images[1]" class="two-img-item" @click="openImagePreview(detail.images[1], $event)" />
            </div>

            <!-- 三张图片：左边一张大图，右边两张小图上下排列 -->
            <div v-else-if="detail.images.length === 3" class="three-images">
                <div class="three-left">
                    <img :src="detail.images[0]" class="three-left-img" @click="openImagePreview(detail.images[0], $event)" />
                </div>
                <div class="three-right">
                    <img :src="detail.images[1]" class="three-right-img" @click="openImagePreview(detail.images[1], $event)" />
                    <img :src="detail.images[2]" class="three-right-img" @click="openImagePreview(detail.images[2], $event)" />
                </div>
            </div>

            <!-- 四张图片：2x2网格 -->
            <div v-else-if="detail.images.length === 4" class="four-images">
                <div class="grid-row">
                    <img :src="detail.images[0]" class="grid-img" @click="openImagePreview(detail.images[0], $event)" />
                    <img :src="detail.images[1]" class="grid-img" @click="openImagePreview(detail.images[1], $event)" />
                </div>
                <div class="grid-row">
                    <img :src="detail.images[2]" class="grid-img" @click="openImagePreview(detail.images[2], $event)" />
                    <img :src="detail.images[3]" class="grid-img" @click="openImagePreview(detail.images[3], $event)" />
                </div>
            </div>

            <!-- 大于4张图片：上中下，每个部分都2张图 -->
            <div v-else class="more-than-four-images">
                <div class="image-row">
                    <img :src="detail.images[0]" class="row-img" @click="openImagePreview(detail.images[0], $event)" />
                    <img :src="detail.images[1]" class="row-img" @click="openImagePreview(detail.images[1], $event)" />
                </div>
                <div class="image-row">
                    <img :src="detail.images[2]" class="row-img" @click="openImagePreview(detail.images[2], $event)" />
                    <img :src="detail.images[3]" class="row-img" @click="openImagePreview(detail.images[3], $event)" />
                </div>
                <div class="image-row">
                    <img :src="detail.images[4]" class="row-img" @click="openImagePreview(detail.images[4], $event)" />
                    <div v-if="detail.images.length > 6" class="row-img more-images-overlay" @click="openImagePreview(detail.images[5], $event)">
                        <img :src="detail.images[5]" class="row-img-bg" />
                        <div class="overlay-content">
                            <span class="more-count">+{{ detail.images.length - 6 }}</span>
                        </div>
                    </div>
                    <img v-else-if="detail.images.length > 5" :src="detail.images[5]" class="row-img" @click="openImagePreview(detail.images[5], $event)" />
                </div>
            </div>
        </div>
              <!-- 群组信息 -->
      <div class="card-group" v-if="detail.groupHeadUrl && detail.groupName && detail.groupCurrenPersonNum"
          @click="goDownload" :class="{ 'loading': isLoading }">
          <div class="group-info">
              <div class="group-head">
                  <img :src="detail.groupHeadUrl" class="group-avatar" />
                  <div class="group-name">
                      <span>{{ detail.groupName && detail.groupName.length > 10 ? detail.groupName.slice(0, 10) + '...' : detail.groupName }}</span>
                      <img src="@/assets/images/group-icon.png" class="group1" />
                  </div>
              </div>
              <div class="group-num">
                  <span>{{ t('homeView.message.member') }}({{ detail.groupCurrenPersonNum }})</span>
                  <img src="@/assets/images/group-icon2.png" class="group2" />
              </div>
          </div>
      </div>
      <div class="card-menu">
        <div class="like menu-div" @click="handleShare" :class="{ 'loading': isLoading }">
          <img src="@/assets/images/nolike-icon.png" class="menu-icon" />
          <span class="menu-text">{{ detail.likeCount }}</span>
        </div>
        <div class="comment menu-div" @click="handleShare" :class="{ 'loading': isLoading }">
          <img src="@/assets/images/comment-icon.png" class="menu-icon" />
          <span class="menu-text">{{ detail.commentCount }}</span>
        </div>
        <div class="forward menu-div" @click="handleShare" :class="{ 'loading': isLoading }">
          <img src="@/assets/images/forward-icon.png" class="menu-icon" />
          <span class="menu-text">{{ detail.forwardCount }}</span>
        </div>
        <div class="hot menu-div" @click="handleShare" :class="{ 'loading': isLoading }">
          <img src="@/assets/images/hot-icon.png" class="menu-icon" />
          <span class="menu-text">{{ detail.browseCount }}</span>
        </div>
      </div>
      <div class="line"></div>
      <!-- 评论/点赞Tab切换 -->
      <div class="comments-likes">
        <div class="comment-Details" @click="activeTab = 'comment'">
          <span
            class="comment-text"
            :class="{ underline: activeTab === 'comment' }"
            >{{ t("detailsView.comment") }}</span
          >
        </div>
        <div class="like-Details" @click="activeTab = 'like'">
          <span
            class="like-text"
            :class="{ underline: activeTab === 'like' }"
            >{{ t("detailsView.like") }}</span
          >
        </div>
      </div>
      <!-- 评论内容 -->
      <div class="more-comments" v-if="activeTab === 'comment'">
        <template v-if="comments.length">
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
        </template>
        <div v-else class="empty-state" style="margin-left: 0;">
          <div class="empty-icon">
            <img src="@/assets/images/comment-icon.png" alt="no comments" />
          </div>
          <div class="empty-text">{{ $t('detailsView.noComments') }}</div>
        </div>
      </div>
      <!-- 点赞内容 -->
      <div class="more-like" v-if="activeTab === 'like'">
        <template v-if="likeUsers.length">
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
        </template>
        <div v-else class="empty-state">
          <div class="empty-icon">
            <img src="@/assets/images/nolike-icon.png" alt="no likes" />
          </div>
          <div class="empty-text">{{ $t('detailsView.noLikes') }}</div>
        </div>
      </div>
    </div>
  </div>
  
  <!-- 图片预览弹窗 -->
  <transition name="fade">
      <div v-if="showImagePreview" class="preview-mask" @click.self="closeImagePreview">
          <div class="preview-container" 
               @touchstart="handleTouchStart"
               @touchmove="handleTouchMove"
               @touchend="handleTouchEnd">
              <img :src="previewImageUrl" class="preview-img" @click.stop />
              
              <!-- 左右切换按钮 -->
              <button v-if="previewImageList.length > 1" 
                      class="preview-nav preview-prev" 
                      @click="switchImage('prev')"
                      @touchstart.stop>
                  ‹
              </button>
              <button v-if="previewImageList.length > 1" 
                      class="preview-nav preview-next" 
                      @click="switchImage('next')"
                      @touchstart.stop>
                  ›
              </button>
              
              <!-- 图片指示器 -->
              <div v-if="previewImageList.length > 1" class="preview-indicators">
                  <span v-for="(img, index) in previewImageList" 
                        :key="index"
                        :class="['indicator', { active: index === currentPreviewIndex }]"
                        @click="currentPreviewIndex = index; previewImageUrl = img">
                  </span>
              </div>
              
              <!-- 关闭按钮 -->
              <button class="preview-close" @click="closeImagePreview">×</button>
          </div>
      </div>
  </transition>
  
  <AppDialog
    v-model="showDialog"
    :title="$t('AppDialog.title')"
    :desc="$t('AppDialog.desc')"
    :btnText="$t('AppDialog.btnText')"
  />
</template>

<style scoped>
.box {
  width: 100%;
  height: 100%;
  overflow: auto;
  max-width: 768px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  /* margin-top: 44px; */
  height: 44px;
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
  width: 60px;
  height: 60px;
  border-radius: 10px;
}

.name {
  color: #000;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "Helvetica Neue";
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
}

.card-time {
  color: #6e6e6e;
  font-feature-settings: "liga" off, "clig" off;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  margin: 1px 0px;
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
  padding: 5px 10px;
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
.card-mark{
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 12px;
}
.mark-time{
    display: flex;
    align-items: center;
    margin-right: 5px;
}
.card-community{
  color: #3D8AF5;
  font-feature-settings: 'liga' off, 'clig' off;
  
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
}
.communityMark{
    width: 12px;
    height: 12px;
    margin-right: 2px;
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
  word-break: break-word;          /* 或者 break-all，不含空格的字符串也可断行 */
  overflow-wrap: anywhere;         /* 更激进的断行，现代浏览器支持更好 */
  box-sizing: border-box;          /* 避免未来加内边距时的视觉超宽 */
  max-width: 100%;                 /* 进一步限制 */
}

.text-link {
  color: #3D8AF5;
  text-decoration: underline;
  cursor: pointer;
  word-break: break-all;
  font-size: inherit;
  font-family: inherit;
}

.card-text-topic {
  color: #3d8af5;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 15px;
  font-style: normal;
  font-weight: 400;
  margin-top: 5px;
  border-radius: 47px;
    border: 1px solid rgba(61, 138, 245, 0.30);
    width: fit-content;
  padding: 6px;
    display: flex;
    align-items: center;
    margin-right: 8px;

}
.Newtopic{
    color: #fff;
    background-color: #3D8AF5;
    border-radius: 50%;
    width: fit-content;
    padding: 2px 6px;
    margin-right: 2px;
}
.card-img {
  display: flex;
  margin-top: 20px;
  width: 105%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-img-icon {
  width: 100%;
  height: auto;
  /* max-height: 551px; */
  object-fit: cover;
  /* border-radius: 8px; */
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
  font-feature-settings: "liga" off, "clig" off;
  font-family: Inter;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}

.line {
  width: 105%;
  height: 10px;
  background-color: #f1f1f1;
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
.comment-item {
  width: 100%;
  margin: 0 auto;
}
.people-info {
  display: flex;
  gap: 5px;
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
  color: #6e6e6e;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "Helvetica Neue";
  font-size: 12px;
  font-style: normal;
  font-weight: 400;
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
  width: 88%;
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
  width: 95%;
  margin-top: 15px;
  margin-bottom: 100px;
  gap: 15px;
  height: auto;
}
.likepeople-info {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 5px;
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

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  width: 100%;
}

.empty-icon {
  margin-bottom: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.empty-icon img {
  width: 40px;
  height: 40px;
  opacity: 0.5;
}

.empty-text {
  font-size: 14px;
  color: #999;
}


/* 群组信息样式 */
.card-group {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  background-color: #F1F1F1;
  width: 100%;
  margin-top: 8px;
  border-radius: 8px;
}

.group-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #F1F1F1;
  margin-left: 10px;
  width: 95%;
  padding: 5px 0px;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.group-name {
  display: flex;
  align-items: center;
  margin-left: 10px;
}

.group-avatar {
  width: 37px;
  height: 37px;
  border-radius: 10px;
}

.group-num {
  display: flex;
  align-items: center;
  margin-right: 10px;
  gap: 10px;
}

.group1 {
  width: 20px;
  height: 20px;
  margin-left: 10px;
}

.group2 {
  width: 7px;
  height: 14px;
}

/* 图片布局样式 */
.card-img {
  display: flex;
  margin-top: 20px;
  width: 100%;
  cursor: pointer;
}

/* 单张图片样式 */
.single-image {
  width: 100%;
}

.card-img-icon {
  width: 100%;
  object-fit: cover;
  border-radius: 8px;
  height: 100%;
}

/* 两张图片样式：左右平分 */
.two-images {
  display: flex;
  gap: 2px;
  width: 100%;
}

.two-img-item {
  width: 50%;
  object-fit: cover;
}

.two-img-item:first-child {
  border-radius: 8px 0 0 8px;
}

.two-img-item:last-child {
  border-radius: 0 8px 8px 0;
}

/* 三张图片样式：左边大图，右边两张小图 */
.three-images {
  display: flex;
  gap: 2px;
  width: 100%;
  height: 400px;
}

.three-left {
  width: 50%;
  height: 100%;
}

.three-left-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px 0 0 8px;
}

.three-right {
  width: 50%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.three-right-img:first-child {
  width: 100%;
  height: calc(50% - 1px);
  object-fit: cover;
  border-radius: 0 8px 0 0;
}

.three-right-img:last-child {
  width: 100%;
  height: calc(50% - 1px);
  object-fit: cover;
  border-radius: 0 0 8px 0;
}

/* 四张图片样式：2x2网格 */
.four-images {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
}

/* 大于4张图片样式：上中下布局 */
.more-than-four-images {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
}

.image-row, .grid-row {
  display: flex;
  gap: 2px;
  height: calc(33.33% - 2px);
}

.row-img, .grid-img {
  width: 50%;
  object-fit: cover;
  height: 200px;
}

/* 网格和行图片的圆角 */
.image-row:first-child .row-img:first-child,
.grid-row:first-child .grid-img:first-child {
  border-radius: 8px 0 0 0;
}

.image-row:first-child .row-img:last-child,
.grid-row:first-child .grid-img:last-child {
  border-radius: 0 8px 0 0;
}

.image-row:last-child .row-img:first-child,
.grid-row:last-child .grid-img:first-child {
  border-radius: 0 0 0 8px;
}

.image-row:last-child .row-img:last-child,
.grid-row:last-child .grid-img:last-child {
  border-radius: 0 0 8px 0;
}

.more-images-overlay {
  position: relative;
  overflow: hidden;
}

.row-img-bg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.overlay-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0 0 8px 0;
}

.more-count {
  color: #fff;
  font-size: 24px;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

/* 图片预览样式 */
.preview-mask {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    touch-action: none; /* 禁止触摸操作 */
    overflow: hidden; /* 禁止滚动 */


}

.preview-container {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.preview-img {
    max-width: 92vw;
    max-height: 86vh;
    object-fit: contain;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35);
    transition: transform 0.3s ease;
}

.preview-close {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    font-size: 22px;
    line-height: 36px;
    text-align: center;
    cursor: pointer;
    z-index: 10001;
}

/* 左右切换按钮 */
.preview-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    background: rgba(255, 255, 255, 0.15);
    border: none;
    color: white;
    font-size: 28px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10001;
    transition: background 0.3s ease;
    line-height: 1;
}

.preview-nav:hover {
    background: rgba(255, 255, 255, 0.25);
}

.preview-prev {
    left: 20px;
}

.preview-next {
    right: 20px;
}

/* 图片指示器 */
.preview-indicators {
    position: absolute;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 10001;
}

.indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
    cursor: pointer;
    transition: background 0.3s ease;
}

.indicator.active {
    background: white;
}

.indicator:hover {
    background: rgba(255, 255, 255, 0.7);
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>
