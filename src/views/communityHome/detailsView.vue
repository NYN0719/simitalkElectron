<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { getCommunityInfoNew, getCommentList, getLikeUserList, comment, postActions as postActionsAPI } from "@/api/home";
import AppDialog from "@/components/simiPublic/AppDialog.vue";
import { replaceOssInList,replaceOssInObject } from "@/utils/replaceOss";
import { formatTime } from "@/utils/formatTime";
import {processTextWithLinks} from "@/utils/index";
// 导入评论点赞图标
import commentLikeIcon from '@/assets/images/comment-like.png';
import commentLikedIcon from '@/assets/images/comment-liked.png';
import postActions from '@/components/overView/components/postActions.vue';
import useAction from '@/useHooks/useAction';
import confirmDialog from '@/components/common/confirmDialog.vue';
import shareDialog from '@/components/common/shareDialog.vue';
import ContextMenu from '@/components/common/ContextMenu.vue';
import { getSource } from '@/utils/entrance';
import { SOURCE } from '@/constants';
import { useContextMenu, textSelectableStyle } from '@/utils/contextMenu';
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
const likeUsersHasMore = ref(true);
const isLoadingLikeUsers = ref(false);

const showDialog = ref(false);

// 内容引用
const contentRef = ref(null);
const cardTextRef = ref(null);

// 使用右键菜单工具
const {
  showContextMenu,
  contextMenuPosition,
  handleContextMenu,
  copySelectedText,
  handleClickOutside: contextMenuClickOutside
} = useContextMenu({
  getFullTextContent: () => {
    // 获取帖子内容，不包括话题标签
    if (contentRef.value) {
      return contentRef.value.innerText || contentRef.value.textContent || '';
    }
    return '';
  }
});

// 获取当前渠道
const source = getSource();

// 使用统一的关注管理和点赞管理
const { 
    showConfirmDialog,
    handleFollowClick,
    handleConfirmUnfollow,
    handleCancelUnfollow,
    handleLikeAction,
    handleActionShare, // 分享
    // 分享弹窗相关
    showShareDialog,
    currentShareId,
    // 举报功能相关
    showReportMenu,
    currentReportItem,
    handleActionReport,
    executeReport,
    closeReportMenu,
    getCurrentUserId,
    // 转发功能相关
    handleActionForward
} = useAction()

// 评论输入框相关
const commentText = ref('')

// 判断是否是当前用户自己的帖子
const isCurrentUser = computed(() => {
    const currentUserId = getCurrentUserId()
    return currentUserId && detail.value && currentUserId === String(detail.value.userId)
})

// 提交评论
const submitComment = async () => {
  if (!commentText.value.trim()) return
  
  try {
    // 调用评论API
    const response = await comment(
      detail.value.articleId,  // articleId
      'article',               // commentType: article
      commentText.value.trim() // commentContent
    )
    
    if (response.data && response.data.resultCode === '200') {
      console.log('评论提交成功')
      
      // 使用API返回的新评论数据立即更新列表
      if (response.data.content?.data) {
        const newComment = response.data.content.data
        // 处理头像URL
        const processedComment = replaceOssInObject(newComment, ['userHeadUrl'])
        // 添加到评论列表顶部
        comments.value.unshift(processedComment)
      }
      
      // 提交成功后清空输入框
      commentText.value = ''
      
      // 确保切换到评论tab
      activeTab.value = 'comment'
      
    } else {
      console.error('评论提交失败:', response.data?.resultMsg || '未知错误')
    }
    
  } catch (error) {
    console.error('提交评论失败:', error)
  }
}

// 处理评论点赞
const handleCommentLike = async (comment, index) => {
  try {
    const operationType = comment.like ? 'canceLike' : 'like'
    const response = await postActionsAPI(operationType, comment.commentId, 'comment')
    
    if (response.data && response.data.resultCode === '200') {
      // 更新本地评论状态
      comments.value[index].like = !comments.value[index].like
      comments.value[index].likeCount += comments.value[index].like ? 1 : -1
      
      console.log(`评论${operationType}成功`)
    } else {
      console.error(`评论${operationType}失败:`, response.data?.resultMsg || '未知错误')
    }
  } catch (error) {
    console.error('评论点赞操作失败:', error)
  }
}

// 处理关注按钮点击
const handleFollow = () => {
    if (detail.value) {
        const item = { 
            userId: detail.value.userId || detail.value.userName, 
            follower: detail.value.follower,
            // 详情页有articleId，游客模式下会弹窗提示登录
            articleId: detail.value.articleId,
            communityId: detail.value.communityId,
            // 添加更新回调
            updateState: (newState) => {
                detail.value.follower = newState
            }
        }
        handleFollowClick(item)
    }
}

// 处理帖子操作（点赞、评论、分享等）
const handleAction = async (actionType) => {
  switch (actionType) {
    case 'like':
      if (detail.value) {
        await handleLikeAction(detail.value)
        console.log('点赞/取消点赞操作完成，300ms后刷新点赞列表')
        // 点赞/取消点赞操作完成后延迟300ms刷新点赞列表
        setTimeout(async () => {
          await refreshLikeUsers()
        }, 300)
      }
      break
    case 'comment':
      // 切换到评论tab
      activeTab.value = 'comment'
      break
    case 'share':
      // 处理分享逻辑
      if (detail.value) {
        await handleActionShare(detail.value)
      }
      break
    case 'forward':
      // 处理转发逻辑
      if (detail.value) {
        handleActionForward(detail.value)
      }
      break
    default:
      // 未知操作
  }
}

// 保持向后兼容
const handleShare = () => handleAction('share')

// 刷新点赞用户列表的函数
const refreshLikeUsers = async () => {
  if (activeTab.value === 'like') {
    // 重置点赞列表状态
    likeUsers.value = []
    likeUsersHasMore.value = true
    // 重新获取点赞用户列表
    await getLikeUsers()
  } 
}

// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
  if (showReportMenu.value) {
    closeReportMenu()
  }
  // 使用工具函数处理右键菜单关闭
  contextMenuClickOutside()
}

onMounted(async () => {
  // 进入详情页时关闭举报菜单
  closeReportMenu();
  
  await fetchData();
  await getComments();
  // 添加全局点击监听
  document.addEventListener('click', handleClickOutside)
});

onUnmounted(() => {
  // 移除全局点击监听
  document.removeEventListener('click', handleClickOutside)
})

// 获取详情数据
const fetchData = async () => {
  loading.value = true;
  try {
    const articleId = route.params.id;
    const response = await getCommunityInfoNew(articleId);
    let articledetail = response.data?.content?.data;
    detail.value=replaceOssInObject(articledetail,['userHeadUrl','groupHeadUrl','thumbnailImages','images'])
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
    let list = response.data?.content?.data?.list || [];
    comments.value = replaceOssInList(list,['userHeadUrl'])
  } catch (e) {
    console.error("获取评论失败", e);
    comments.value = [];
  }
};

/**
* 获取点赞用户列表
*/
const getLikeUsers = async (isLoadMore = false) => {
  if (!detail.value?.articleId || isLoadingLikeUsers.value) return;
  
  try {
    const response = await getLikeUserList(detail.value.articleId);
    let list = response.data?.content?.data?.list || [];
    likeUsers.value = replaceOssInList(list,['userHeaderUrl'])
  } catch (e) {
    console.error("获取点赞用户失败", e);
    if (!isLoadMore) {
      likeUsers.value = [];
    }
  } finally {
    isLoadingLikeUsers.value = false;
  }
};

// 监听activeTab切换到like时拉取点赞用户
watch(activeTab, (val) => {
  if (val === "like") {
    getLikeUsers();
  }
});


function goBack() {
  router.push({ name: "home" });
}

function handleShowToast(msg) {
  toastMsg.value = msg;
  showToast.value = true;
}


const goDownload = (articleId) => {
    const downloadUrl = `https://simitalk.top/appdownload?communityId=${articleId}`
    // window.location.href = downloadUrl
    window.open(downloadUrl, '_blank')
}

// 处理菜单点击
const handleMenuClick = () => {
  // 使用 useAction 中的举报功能，传入fallback回调
  handleActionReport({
    userId: detail.value?.userId,
    userNick: detail.value?.userNick,
    userName: detail.value?.userName,
    articleId: detail.value?.articleId,
    communityId: detail.value?.communityId,
    communityName: detail.value?.communityName
  }, () => {
    // 非PC模式下的fallback逻辑
    goDownload(detail.value?.articleId)
  })
}


// 跳转到社区主页
const goToCommunity = () => {
  if (detail.value?.communityId) {
    router.push({ 
      name: "communityHome", 
      query: { 
        communityId: detail.value.communityId 
      } 
    });
  }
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
        <div v-if="!isCurrentUser" class="follow-info">
          <div class="follow-btn" :class="{ 'followed': detail.follower }" @click="handleFollow">
            <span class="follow-text" v-if="detail.follower === false">{{ t("homeView.message.follow") }}</span>
            <span class="follow-text" v-if="detail.follower === true">已关注</span>
          </div>
          <!-- <img src="@/assets/images/go-chat.png" class="go-chat-img"> 需要判断是否好友展示--> 
           <!-- <img src="@/assets/images/add-friend.png"  class="go-chat-img">需要判断是否好友才展示-->
        </div>
      </div>
      <div class="card-mark">
          <div class="mark-time">
            <div class="mark-time">
              <img src="@/assets/images/communityMark.png" class="communityMark" />
              <div class="card-community" @click.stop="goToCommunity">{{detail.communityName}}</div>
            </div>
            <div class="card-time">{{ formatTime(detail.createTime, 'MM-DD') }}</div>
          </div>
          <div class="card-right" @click.stop="handleMenuClick" style="position: relative;">
            <div class="card-menu-icon">
              <img src="@/assets/images/card-menu.png" class="card-menu-img" />
            </div>
            <!-- 举报菜单 -->
            <div v-if="showReportMenu && currentReportItem && currentReportItem.articleId === detail.articleId" class="report-menu" @click.stop>
              <div class="report-item" @click.stop="executeReport('inappropriate_content')">
                {{ isCurrentUser ? '删除' : '举报' }}
              </div>
            </div>
          </div>
        </div>
      <div class="card-text" ref="cardTextRef">
        <div 
          class="card-text-content" 
          v-html="detail?.content ? processTextWithLinks(detail.content) : ''"
          @contextmenu="handleContextMenu"
          ref="contentRef"
          :style="textSelectableStyle"
        ></div>
        <!-- <br> -->
        <div
          class="card-text-topic"
          v-for="(topic, idx) in detail.topics"
          :key="idx"
          @contextmenu="handleContextMenu"
          :style="textSelectableStyle"
        >
        <div class="Newtopic">#</div>{{ topic }}
        </div>
      </div>
      
      <!-- 右键菜单 -->
      <ContextMenu 
        :show="showContextMenu" 
        :position="contextMenuPosition"
        @copy="copySelectedText"
      />
      <div class="card-img" v-if="detail.images && detail.images.length">
        <div
          class="image-grid"
          :class="{
            'count-1': detail.images.length === 1,
            'count-2': detail.images.length === 2,
            'count-3': detail.images.length === 3,
            'count-4': detail.images.length === 4,
            'count-auto': detail.images.length > 4
          }"
        >
          <el-image
            v-for="(src, idx) in detail.images"
            :key="idx"
            :src="src"
            :preview-src-list="detail.images"
            :initial-index="idx"
            :preview-teleported="true"
            fit="cover"
            class="image-item image"
          />
        </div>
      </div>
              <!-- 群组信息 -->
      <div class="card-group" v-if="detail.groupHeadUrl && detail.groupName && detail.groupCurrenPersonNum"
          @click="goDownload">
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
      <postActions
        :likeCount="detail.likeCount"
        :commentCount="detail.commentCount"
        :forwardCount="detail.forwardCount"
        :browseCount="detail.browseCount"
        :shareCount="detail.shareCount"
        :like="detail.like"
        @action="handleAction"
      />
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
                  <span>{{ formatTime(comment.createTime, 'MM-DD HH:mm') }}</span>
                </div>
              </div>
            </div>
            <div class="comment-content">
              {{ comment.content }}
            </div>
            <div class="comment-like-icon" @click="handleCommentLike(comment, idx)">
              <img 
                :src="comment.like ? commentLikedIcon : commentLikeIcon" 
                class="comment-like" 
              />
              <p class="like-num" :class="{ 'liked': comment.like }">{{ comment.likeCount }}</p>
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
        
        <!-- 加载更多指示器 -->
        <div v-if="isLoadingLikeUsers && likeUsers.length > 0" class="loading-more">
          <div class="loading-spinner"></div>
          <span class="loading-text">加载更多...</span>
        </div>
        
        <!-- 没有更多数据提示 -->
        <div v-else-if="!likeUsersHasMore && likeUsers.length > 0" class="no-more-data">
          没有更多了
        </div>
        
        <div v-else-if="!isLoadingLikeUsers && likeUsers.length === 0" class="empty-state">
          <div class="empty-icon">
            <img src="@/assets/images/nolike-icon.png" alt="no likes" />
          </div>
          <div class="empty-text">{{ $t('detailsView.noLikes') }}</div>
        </div>
      </div>
    </div>
  </div>

  <!-- 评论输入框 - 只在PC登录版显示 -->
  <div v-if="source === SOURCE.INTERNATIONAL_SIMITALK_ELECTRON" class="comment-input-container">
    <div class="comment-input-wrapper">
      <input 
        v-model="commentText"
        type="text" 
        class="comment-input"
        placeholder="友善评论 文明发言"
        @keyup.enter="submitComment"
      />
      <button 
        class="comment-submit-btn"
        :class="{ 'active': commentText.trim() }"
        @click="submitComment"
        :disabled="!commentText.trim()"
      >
        发送
      </button>
    </div>
  </div>
  
  <AppDialog
    v-model="showDialog"
    :title="$t('AppDialog.title')"
    :desc="$t('AppDialog.desc')"
    :btnText="$t('AppDialog.btnText')"
  />

  <!-- 取消关注确认弹窗 -->
  <confirmDialog
    v-model:visible="showConfirmDialog"
    message="确定要取消关注吗？"
    confirm-text="确定"
    cancel-text="取消"
    @confirm="handleConfirmUnfollow"
    @cancel="handleCancelUnfollow"
  />
  
  <!-- 分享弹窗 -->
  <shareDialog 
    v-model:visible="showShareDialog"
    :article-id="currentShareId"
  />
</template>

<style scoped>
.box {
  width: 100%;
  height: 100%;
  overflow: auto;
  max-width: 768px;
  margin: 0 auto;
  padding-bottom: 80px; /* 为底部评论输入框留出空间 */
}

.header {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  /* margin-top: 44px; */
  height: 44px;
  width: 95%;
  margin-left: 10px;
  /* margin-bottom: 15px; */
  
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
/* 已关注状态的样式 */
.follow-btn.followed {
   
    border: 1px solid #EBEBEB;
    background: #EBEBEB;
}

.follow-btn.followed .follow-text {
   color: #9E9E9E;
}
.follow-text {
  color: #fff;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Inter;
  font-size: 15px;
  font-style: normal;
  font-weight: 500;
}
.go-chat-img{
  width: 28px;
  height: 24px;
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
  cursor: pointer;
  transition: opacity 0.2s;
}

.card-community:hover {
  opacity: 0.8;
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
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.line {
  width: 105%;
  height: 10px;
  background-color: #f1f1f1;
}

.comments-likes {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 20px;
  width: 105%;
  border-bottom: solid 1px rgba(0, 0, 0, 0.1);
  position: relative; /* 确保不是 sticky */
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
  width: 84%;
  margin: 0 auto;
}
.comment-like-icon {
  display: flex;
  align-items: center;
  /* justify-content: flex-start; */
  gap: 5px;
  justify-content: baseline;
  width: 84%;
  margin: 0 auto;
  cursor: pointer;
  transition: opacity 0.2s;
}

.comment-like-icon:hover {
  opacity: 0.8;
}

.like-num {
  color: #838993;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "SF Pro";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2; /* 157.143% */
  transition: color 0.2s;
}

.like-num.liked {
  color: #3d8af5;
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

/* 加载更多样式 */
.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  color: #666;
  font-size: 14px;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #3D8AF5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.no-more-data {
  text-align: center;
  padding: 20px;
  color: #999;
  font-size: 14px;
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

/* 统一的网格布局容器 */
.image-grid {
  display: grid;
  gap: 2px;
  width: 100%;
}

.image-grid .image {
  width: 100%;
  height: 100%;
  min-height: 200px;
  object-fit: cover;
}

/* 1 张：占满并圆角（高度不强制，随图自适应但不低于 200px） */
.image-grid.count-1 {
  grid-template-columns: 1fr;
}
.image-grid.count-1 .image {
  border-radius: 8px;
  height: auto;
}

/* 2 张：左右平分，每张至少 200px 高 */
.image-grid.count-2 {
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: 200px;
}
.image-grid.count-2 .image-item:nth-child(1) {
  border-radius: 8px 0 0 8px;
  overflow: hidden;
}
.image-grid.count-2 .image-item:nth-child(2) {
  border-radius: 0 8px 8px 0;
  overflow: hidden;
}

/* 3 张：左 1 大，右 2 小上下（总高约 400px） */
.image-grid.count-3 {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  height: 400px;
}
.image-grid.count-3 .image-item:nth-child(1) {
  grid-row: 1 / span 2;
  grid-column: 1 / 2;
  border-radius: 8px 0 0 8px;
  overflow: hidden;
}
.image-grid.count-3 .image-item:nth-child(2) {
  grid-row: 1 / 2;
  grid-column: 2 / 3;
  border-radius: 0 8px 0 0;
  overflow: hidden;
}
.image-grid.count-3 .image-item:nth-child(3) {
  grid-row: 2 / 3;
  grid-column: 2 / 3;
  border-radius: 0 0 8px 0;
  overflow: hidden;
}

/* 4 张：2x2（总高约 400px） */
.image-grid.count-4 {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  height: 400px;
}
.image-grid.count-4 .image-item:nth-child(1) {
  border-radius: 8px 0 0 0;
  overflow: hidden;
}
.image-grid.count-4 .image-item:nth-child(2) {
  border-radius: 0 8px 0 0;
  overflow: hidden;
}
.image-grid.count-4 .image-item:nth-child(3) {
  border-radius: 0 0 0 8px;
  overflow: hidden;
}
.image-grid.count-4 .image-item:nth-child(4) {
  border-radius: 0 0 8px 0;
  overflow: hidden;
}

/* 6+ 张：3 行 2 列（每行 200px），第 6 张为 +更多 遮罩 */
.image-grid.count-auto {
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: 200px;
}
.image-grid.count-auto .image-item:nth-child(1) {
  border-radius: 8px 0 0 0;
  overflow: hidden;
}
.image-grid.count-auto .image-item:nth-child(2) {
  border-radius: 0 8px 0 0;
  overflow: hidden;
}
.image-grid.count-auto .image-item { overflow: hidden; }

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}

/* 评论输入框样式 */
.comment-input-container {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #ffffff;
  border-top: 1px solid #e5e5e5;
  padding: 12px 16px;
  z-index: 1000;
  max-width: 768px;
  margin: 0 auto;
}

.comment-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.comment-input {
  flex: 1;
  height: 36px;
  padding: 8px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 18px;
  font-size: 14px;
  outline: none;
  background: #f8f9fa;
}

.comment-input:focus {
  border-color: #3d8af5;
  background: #ffffff;
}

.comment-submit-btn {
  height: 36px;
  padding: 0 16px;
  border: none;
  border-radius: 18px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  background: #e5e5e5;
  color: #999999;
}

.comment-submit-btn.active {
  background: #3d8af5;
  color: #ffffff;
}

.comment-submit-btn:disabled {
  cursor: not-allowed;
}

.comment-submit-btn.active:hover {
  background: #2c7ae0;
}

/* 举报菜单样式 */
.report-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  border: 1px solid #E5E5E5;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  min-width: 70px;
}

.report-item {
  padding: 12px 12px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
  transition: background-color 0.2s;
}

.report-item:hover {
  background-color: #F5F5F5;
}

.report-item:first-child {
  border-radius: 8px 8px 0 0;
}

.report-item:last-child {
  border-radius: 0 0 8px 8px;
  text-align: center;
}

</style>
