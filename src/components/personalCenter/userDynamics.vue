<script setup>
import { ref, defineProps, computed, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import postContent from "@/components/overView/components/postContent.vue";
import postActions from "@/components/overView/components/postActions.vue";
import { processTextWithLinks } from "@/utils";
import { postTimeFormat } from "@/utils/formatTime";

const { t } = useI18n();
const router = useRouter();

const props = defineProps({
  dynamicList: Array,
  userId: String,
});

const emit = defineEmits(['switchSort']);

// 图片预览相关
const showImagePreview = ref(false);
const previewImageUrl = ref('');
const previewImageList = ref([]);
const currentPreviewIndex = ref(0);

// 监听图片预览状态，控制 header-top-sticky、scroll-buttons 的显示和背景滚动
watch(showImagePreview, (newVal) => {
  const headerTop = document.querySelector('.header-top-sticky');
  const scrollButtons = document.querySelector('.scroll-buttons');
  
  if (headerTop) {
    if (newVal) {
      headerTop.style.display = 'none';
    } else {
      headerTop.style.display = '';
    }
  }
  
  if (scrollButtons) {
    if (newVal) {
      scrollButtons.style.display = 'none';
    } else {
      scrollButtons.style.display = '';
    }
  }
  
  // 控制背景内容滚动
  if (newVal) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});
const activeSort = ref("latest"); // latest, hot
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
  showSortMenu.value = false;
  
  // 重新加载数据
  page.value = 1;
  hasMore.value = true;
  emit('switchSort', sortField.value);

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

// 处理图片预览
const handleImagePreview = (imageUrl) => {
  previewImageUrl.value = imageUrl;
  
  // 查找包含这个图片的item
  const item = props.dynamicList.find(item => 
    (item.images && item.images.includes(imageUrl)) ||
    (item.thumbnailImages && item.thumbnailImages.includes(imageUrl))
  );
  
  if (item) {
    // 使用原图 images 进行预览，如果没有则使用缩略图
    previewImageList.value = item.images || item.thumbnailImages || [];
    currentPreviewIndex.value = previewImageList.value.findIndex(img => img === imageUrl);
  } else {
    // 如果找不到对应的item，使用传入的imageUrl作为单张图片预览
    previewImageList.value = [imageUrl];
    currentPreviewIndex.value = 0;
  }
  
  showImagePreview.value = true;
};

// 关闭图片预览
const closeImagePreview = () => {
  showImagePreview.value = false;
  previewImageUrl.value = '';
  previewImageList.value = [];
  currentPreviewIndex.value = 0;
};

// 切换图片
const switchImage = (direction) => {
  if (previewImageList.value.length <= 1) return;
  
  if (direction === 'next') {
    currentPreviewIndex.value = (currentPreviewIndex.value + 1) % previewImageList.value.length;
  } else {
    currentPreviewIndex.value = (currentPreviewIndex.value - 1 + previewImageList.value.length) % previewImageList.value.length;
  }
  previewImageUrl.value = previewImageList.value[currentPreviewIndex.value];
};

// 触摸手势处理
const touchStartX = ref(0);
const touchStartY = ref(0);
const isDragging = ref(false);

const handleTouchStart = (event) => {
  touchStartX.value = event.touches[0].clientX;
  touchStartY.value = event.touches[0].clientY;
  isDragging.value = false;
};

const handleTouchMove = (event) => {
  if (!isDragging.value) {
    const deltaX = Math.abs(event.touches[0].clientX - touchStartX.value);
    const deltaY = Math.abs(event.touches[0].clientY - touchStartY.value);
    if (deltaX > deltaY && deltaX > 10) {
      isDragging.value = true;
    }
  }
};

const handleTouchEnd = (event) => {
  if (isDragging.value) {
    const deltaX = event.changedTouches[0].clientX - touchStartX.value;
    const threshold = 50; // 滑动阈值
    
    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0) {
        switchImage('prev');
      } else {
        switchImage('next');
      }
    }
  }
  isDragging.value = false;
};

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
          <el-dropdown trigger="click"  :persistent="false">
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
          :images="item.images"
          :groupHeadUrl="item.groupHeadUrl"
          :groupName="item.groupName"
          :groupCurrenPersonNum="item.groupCurrenPersonNum"
          :processTextWithLinks="processTextWithLinks"
          @more="goToDetails(item)"
          @imagePreview="handleImagePreview"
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
      <div v-if="!loading && (!dynamicList || dynamicList.length === 0)" class="no-data">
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

/* 图片预览样式 */
.preview-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  touch-action: none;
  overflow: hidden;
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
