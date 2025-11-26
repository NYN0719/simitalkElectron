<script setup>
import { ref, defineProps, computed, watch, onMounted, onUnmounted } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import postContent from "@/components/overView/components/postContent.vue";
import postActions from "@/components/overView/components/postActions.vue";
import bottomMenu from "@/components/common/bottomMenu.vue";
import shareDialog from "@/components/common/shareDialog.vue";
import { processTextWithLinks } from "@/utils";
import { postTimeFormat } from "@/utils/formatTime";
import useAction from "@/useHooks/useAction";
const { t } = useI18n();
const router = useRouter();

const { 
    handleActionPostMore, 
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
} = useAction();

const props = defineProps({
  dynamicList: Array,
  userId: String,
});

const emit = defineEmits(['switchSort']);

const activeSort = ref("latest"); // latest, hot

// 判断某个动态是否属于当前用户
const isCurrentUserPost = (item) => {
    const currentUserId = getCurrentUserId()
    return currentUserId && item && currentUserId === String(item.userId)
}
const userPosts = ref([]);
const loading = ref(false);
const page = ref(1);
const hasMore = ref(true);
const isLoadingMore = ref(false);

// 排序菜单相关
const showSortMenu = ref(false);
const sortField = ref(1); // 1:最新, 2:点赞, 3:评论, 4:收藏, 5:观看时长, 6:浏览量

// 排序选项列表
const sortOptions = [
  { label: '最新', value: 1 },
  { label: '点赞', value: 2 },
  { label: '评论', value: 3 },
  { label: '浏览量', value: 6 },
  { label: '观看时长', value: 5 }
];

// 帖子菜单相关
const showPostMenu = ref(false);
const currentPost = ref(null);

// 帖子菜单选项列表
const postMenuOptions = [
  { label: '举报', value: 'report' }
];

// 切换排序
const switchSort = (sort) => {
  activeSort.value = sort;
  page.value = 1;
  hasMore.value = true;
  emit('switchSort', sort);

};

// 显示排序菜单
const handleSortClick = () => {
  showSortMenu.value = true;
};

// 选择排序方式
const handleSortChange = (value) => {
  sortField.value = value;
  
  // 重新加载数据
  page.value = 1;
  hasMore.value = true;
  emit('switchSort', sortField.value);
};

// 获取当前排序文本
const currentSortLabel = computed(() => {
  const option = sortOptions.find(opt => opt.value === sortField.value);
  return option ? option.label : '最新';
});



// 节流函数
const throttle = (func, delay) => {
  return (...args) => {
    if (scrollTimer) return;
    scrollTimer = setTimeout(() => {
      func.apply(this, args);
      scrollTimer = null;
    }, delay);
  };
};



// 跳转到帖子详情
const goToDetails = (item) => {
  window.scrollTo({
    top: 0,
    behavior: "instant",
  });
  console.log(item);
  router.push({ name: "articledetail", params: { id: item.articleId } });
};

// 跳转到社区主页
const goToCommunity = (item) => {
  const communityId = item.communityId;
  
  if (communityId) {
    router.push({ 
      name: "communityHome", 
      query: { 
        communityId: communityId 
      } 
    });
  } else {
    console.warn('未找到communityId，无法跳转到社区主页');
  }
};

// 处理帖子操作（点赞、评论、分享等）
const handleAction = async (item, actionType) => {
  switch (actionType) {
    case 'like':
      await handleLikeAction(item)
      break
    case 'comment':
      // 跳转到详情页的评论区
      goToDetails(item)
      break
    case 'share':
      // 处理分享逻辑
      await handleActionShare(item)
      break
    case 'forward':
      // 处理转发逻辑
      handleActionForward(item)
      break
    default:
      // 未知操作
  }
};

// 帖子菜单
const handlePostMore = (item) => {
  // 使用 useAction 中的举报功能，传入fallback回调
  handleActionReport({
    userId: item.userId,
    userNick: item.userNick,
    userName: item.userName,
    articleId: item.articleId,
    communityId: item.communityId,
    communityName: item.communityName
  }, () => {
    // 非PC模式下的fallback逻辑
    currentPost.value = item;
    handleActionPostMore(item.articleId, () => {
      showPostMenu.value = true;
    });
  });
};

// 处理帖子菜单选择
const handlePostMenuSelect = (value) => {
  console.log('选择了:', value, '帖子:', currentPost.value);
  if (value === 'report') {
    // TODO: 处理举报逻辑
    console.log('举报帖子:', currentPost.value.articleId);
  }
};

// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
  if (showReportMenu.value) {
    closeReportMenu()
  }
}

// 添加全局点击监听
onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

</script>

<template>
  <div class="user-dynamics">
    <div class="dynamics-header">
      <div class="header-title">{{ t("personalCenter.dynamic") }}</div>
      <div class="sort-tabs">
        <div
          class="sort-tab"
          :class="{ active: true }"
          @click="handleSortClick"
        >
          {{ currentSortLabel }}
          <img
            src="@/assets/images/new-sort.png"
            class="sort-icon"
          />
        </div>
      </div>
    </div>

    <div class="posts-list">
      <div
        v-for="(item, index) in dynamicList"
        class="post-item"
        :key="index"
        :ref="`postItem${index}`"
      >
        <div class="post-item-header">
          <div class="post-item-header-left">
            <template v-if="item.communityName">
              <img
                src="@/assets/images/community-mark.png"
                class="community-icon"
              />
              <span class="community-name" @click.stop="goToCommunity(item)">
                {{ item.communityName }}
              </span>
            </template>
            <span class="time">
              {{ postTimeFormat(item.createTime) }}
            </span>
          </div>
          <span class="operation" @click.stop="handlePostMore(item)" style="position: relative;">
              <img src="@/assets/images/card-menu.png"  class="operation-icon" />
              <!-- 举报菜单 -->
              <div v-if="showReportMenu && currentReportItem && currentReportItem.articleId === item.articleId" class="report-menu" @click.stop>
                <div class="report-item" @click.stop="executeReport('inappropriate_content')">
                  {{ isCurrentUserPost(item) ? '删除' : '举报' }}
                </div>
              </div>
          </span>
        </div>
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
          @more="goToDetails(item)"
          @click="goToDetails(item)"
        />
        <postActions
          :likeCount="item.likeCount"
          :commentCount="item.commentCount"
          :forwardCount="item.forwardCount"
          :browseCount="item.browseCount"
          :like="item.like"
          :shareCount="item.shareCount"
          @action="(type) => handleAction(item, type)"
        />
      </div>

      <!-- 触底加载指示器 -->
      <div v-if="isLoadingMore" class="load-more-indicator">
        <div class="loading-spinner"></div>
        <span class="loading-text">{{ t("personalCenter.loadingMore") }}</span>
      </div>

      <!-- 暂无数据 -->
      <div v-if="!loading && (!dynamicList || dynamicList.length === 0)" class="no-data">
        {{ t("personalCenter.noData") }}
      </div>
    </div>
  </div>

  <!-- 底部排序菜单 -->
  <bottomMenu
    v-model:visible="showSortMenu"
    :menuOptions="sortOptions"
    :activeValue="sortField"
    @select="handleSortChange"
  />

  <!-- 帖子操作菜单 -->
  <bottomMenu
    v-model:visible="showPostMenu"
    :menuOptions="postMenuOptions"
    @select="handlePostMenuSelect"
  />
  
  <!-- 分享弹窗 -->
  <shareDialog 
    v-model:visible="showShareDialog"
    :article-id="currentShareId"
  />
</template>

<style scoped>
.user-dynamics {
  display: flex;
  flex-direction: column;
  width: 100%;
  background-color: #f1f1f1;
}

.dynamics-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  position: sticky;
  top: 44px;
  background: #f1f1f1;
  z-index: 99;
}

.header-title {
  color: #1a1a1a;
  font-family: "PingFang SC";
  font-size: 16px;
  font-style: normal;
  font-weight: 600;
}

.sort-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sort-tab {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #6e6e6e;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  cursor: pointer;
  transition: color 0.3s;
}

.sort-tab.active {
  color: #1a1a1a;
  font-weight: 500;
}

.sort-icon {
  width: 16px;
  height: 16px;
}

.posts-list {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.post-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  margin-bottom: 6px;
  background-color: #ffffff;
}

.post-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px;
  line-height: 1.2;
}
.post-item-header-left{
  display: flex;
  align-items: center;
}

.community-icon {
  width: 12px;
  height: 12px;
}

.community-name {
  color: #3d8af5;
  font-size: 14px;
  margin: 0 4px;
  vertical-align: middle;
  cursor: pointer;
  transition: opacity 0.2s;
}

.community-name:hover {
  opacity: 0.8;
}

.time {
  color: #333333;
  font-size: 14px;
  margin-left: 6px;
}

.load-more-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  gap: 10px;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #3d8af5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

.loading-text {
  color: #666;
  font-size: 14px;
}

.no-data {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 16px;
  color: #999;
  font-size: 14px;
}
.operation {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  cursor: pointer;
}
.operation-icon {
  width: 24px;
  height: 24px;
}

/* 为排序图标添加点击效果 */
.sort-icon {
  cursor: pointer;
  transition: opacity 0.2s;
}

.sort-tab {
  cursor: pointer;
}

.sort-tab:active {
  opacity: 0.6;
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
