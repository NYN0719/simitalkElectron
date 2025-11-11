<script setup>
import { ref, defineProps } from "vue";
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
});

const emit = defineEmits(['switchSort']);
const activeSort = ref("latest"); // latest, hot
const userPosts = ref([]);
const loading = ref(false);
const page = ref(1);
const hasMore = ref(true);
const isLoadingMore = ref(false);

// 切换排序
const switchSort = (sort) => {
  activeSort.value = sort;
  page.value = 1;
  hasMore.value = true;
  emit('switchSort', sort);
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

</script>

<template>
  <div class="user-dynamics">
    <div class="dynamics-header">
      <div class="header-title">{{ t("personalCenter.dynamic") }}</div>
      <div class="sort-tabs">
        <div
          class="sort-tab"
          :class="{ active: activeSort === 'latest' }"
          @click="switchSort('latest')"
        >
          {{ t("personalCenter.latestSort") }}
          <img
            v-if="activeSort === 'latest'"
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
</style>
