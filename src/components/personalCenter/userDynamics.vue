<script setup>
import { ref, onMounted, onUnmounted, defineProps, computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import postContent from "@/components/overView/components/postContent.vue";
import postActions from "@/components/overView/components/postActions.vue";
import { getCommunityListNew } from "@/api/home";
import { processTextWithLinks } from "@/utils";
import { postTimeFormat } from "@/utils/formatTime";

const { t } = useI18n();
const router = useRouter();

const props = defineProps({
  userId: String,
});

const activeSort = ref("latest"); // latest, hot
const userPosts = ref([]);
const loading = ref(false);
const page = ref(1);
const pagesize = ref(10);
const hasMore = ref(true);
const isLoadingMore = ref(false);
let scrollTimer = null;
const lastLoadTime = ref(0);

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

// 切换排序
const switchSort = (sort) => {
  activeSort.value = sort;
  page.value = 1;
  hasMore.value = true;
  fetchUserPosts(false);
};

// 显示排序菜单
const handleSortClick = () => {
  showSortMenu.value = true;
};

// 选择排序方式
const handleSortChange = (value) => {
  sortField.value = value;
  showSortMenu.value = false;
  
  // 重新加载数据
  page.value = 1;
  hasMore.value = true;
  fetchUserPosts(false);
};

// 关闭排序菜单
const closeSortMenu = () => {
  showSortMenu.value = false;
};

// 获取当前排序文本
const currentSortLabel = computed(() => {
  const option = sortOptions.find(opt => opt.value === sortField.value);
  return option ? option.label : '最新';
});

// 获取用户动态列表
const fetchUserPosts = async (isAppend = false) => {
  if (loading.value) return;

  try {
    loading.value = true;
    if (isAppend) isLoadingMore.value = true;

    const params = {
      page: page.value,
      size: pagesize.value,
      sortField: sortField.value
    };

    // 如果传入了 userId，添加到参数中
    if (props.userId) {
      params.userId = props.userId;
    }

    const response = await getCommunityListNew(params);

    if (response?.data?.content?.data) {
      const data = response.data.content.data;
      console.log("data", data);
      
      // 尝试多种数据结构
      let articles = [];
      if (data.list && Array.isArray(data.list)) {
        // 如果直接有 list 字段
        articles = data.list;
      } else if (typeof data === 'object') {
        // 如果是对象，尝试获取数组
        const communityList = Object.values(data);
        if (communityList[3] && Array.isArray(communityList[3])) {
          articles = communityList[3];
        }
      }
      
      if (isAppend) {
        userPosts.value = [...userPosts.value, ...articles];
      } else {
        userPosts.value = articles;
      }
      
      hasMore.value = articles.length === pagesize.value;
    } else {
      if (!isAppend) {
        userPosts.value = [];
      }
      hasMore.value = false;
    }
  } catch (error) {
    console.error("获取用户动态失败:", error);
    if (!isAppend) {
      userPosts.value = [];
    }
    hasMore.value = false;
  } finally {
    loading.value = false;
    isLoadingMore.value = false;
  }
};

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

// 滚动事件处理
const handleScroll = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const windowHeight = window.innerHeight;
  const docHeight = document.documentElement.scrollHeight;

  if (
    !loading.value &&
    !isLoadingMore.value &&
    hasMore.value &&
    scrollTop + windowHeight >= docHeight - 100
  ) {
    if (Date.now() - lastLoadTime.value < 1500) {
      return;
    }
    lastLoadTime.value = Date.now();

    const nextPage = page.value + 1;
    page.value = nextPage;

    setTimeout(() => {
      fetchUserPosts(true);
    }, 100);
  }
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

// 处理用户点击
const handleUserClick = () => {
  // 在个人中心页面，点击用户卡片不做任何操作
  console.log("当前在个人中心页面");
};

onMounted(() => {
  fetchUserPosts(false);
  window.addEventListener("scroll", throttle(handleScroll, 16));
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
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
        v-for="(item, index) in userPosts"
        class="post-item"
        :key="index"
        @click="goToDetails(item)"
      >
        <div class="post-item-header">
          <div class="post-item-header-left">
            <template v-if="item.communityName">
              <img
                src="@/assets/images/community-mark.png"
                class="community-icon"
              />
              <span class="community-name">
                {{ item.communityName }}
              </span>
            </template>
            <span class="time">
              {{ postTimeFormat(item.createTime) }}
            </span>
          </div>
        <el-dropdown trigger="click">
            <span class="operation" @click.stop>
                <img src="@/assets/images/card-menu.png"  class="operation-icon" />
            </span>
            <template #dropdown>
            <el-dropdown-menu>
                <el-dropdown-item>举报</el-dropdown-item>
            </el-dropdown-menu>
            </template>
        </el-dropdown>
         
        </div>
        <postContent
          :contentPreview="item.contentPreview"
          :content="item.content"
          :topics="item.topics"
          :thumbnailImages="item.thumbnailImages"
          :groupHeadUrl="item.groupHeadUrl"
          :groupName="item.groupName"
          :groupCurrenPersonNum="item.groupCurrenPersonNum"
          :processTextWithLinks="processTextWithLinks"
          @more="goToDetails(item)"
        />
        <postActions
          :likeCount="item.likeCount"
          :commentCount="item.commentCount"
          :forwardCount="item.forwardCount"
          :browseCount="item.browseCount"
          @action="goToDetails(item)"
        />
      </div>

      <!-- 触底加载指示器 -->
      <div v-if="isLoadingMore" class="load-more-indicator">
        <div class="loading-spinner"></div>
        <span class="loading-text">{{ t("personalCenter.loadingMore") }}</span>
      </div>

      <!-- 暂无数据 -->
      <div v-if="!loading && userPosts.length === 0" class="no-data">
        {{ t("personalCenter.noData") }}
      </div>
    </div>
  </div>

  <!-- 底部排序菜单 -->
  <transition name="fade">
    <div v-if="showSortMenu" class="sort-menu-mask" @click="closeSortMenu">
      <transition name="slide-up">
        <div v-if="showSortMenu" class="sort-menu-content" @click.stop>
          <div
            v-for="option in sortOptions"
            :key="option.value"
            class="sort-menu-item"
            :class="{ 'sort-menu-item-active': sortField === option.value }"
            @click="handleSortChange(option.value)"
          >
            {{ option.label }}
          </div>
          <div class="sort-menu-item sort-menu-cancel" @click="closeSortMenu">
            取消
          </div>
        </div>
      </transition>
    </div>
  </transition>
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

.community-icon {
  width: 12px;
  height: 12px;
}

.community-name {
  color: #3d8af5;
  font-size: 14px;
  margin: 0 4px;
  vertical-align: middle;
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

/* 排序菜单样式 */
.sort-menu-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.sort-menu-content {
  width: 100%;
  background-color: #fff;
  border-radius: 20px 20px 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.sort-menu-item {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #333;
  cursor: pointer;
}

.sort-menu-item:active {
  background-color: #f5f5f5;
}

.sort-menu-item-active {
  color: #3D8AF5;
  font-weight: 500;
}

.sort-menu-cancel {
  color: #666;
  margin-top: 8px;
  border-top: 8px solid #f0f0f0;
}

/* 淡入淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 上滑动画 */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.3s ease-out;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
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
</style>
