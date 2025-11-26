<script setup>
import { ref, onMounted, onUnmounted, computed } from "vue";
import { useRouter } from "vue-router";
import { getTopicListNew } from "@/api/home";
import ScrollButtons from "@/components/common/ScrollButtons.vue";
import {Search, CloseBold} from "@element-plus/icons-vue";
import { getUrlParam } from '@/utils/getUrlParam'


const router = useRouter();
const searchQuery = ref("");
// 获取话题列表
const topicList = ref([]); 
const fetchTopics = async () => {
  console.log(getUrlParam('communityId'))
  try {
    const res = await getTopicListNew({
      page: 1,
      limit: 9999999,
      communityId:getUrlParam('communityId')
    });
    let arrList = res?.data?.content?.data || [];
    topicList.value  = arrList
    .sort((a, b) => b.articleCount - a.articleCount)
  } catch (e) {
    console.log(e);
    topicList.value = [];
  } finally {
  }
};

const getDiscussionText = (topic) => {
  const count =
    topic?.articleCount ??
    topic?.discussCount ??
    topic?.count ??
    topic?.num ??
    0;
  return `讨论${count}`;
};

// 模糊匹配（包含匹配，忽略大小写和首尾空格）
const suggestList = computed(() => {
  const q = (searchQuery.value || "").trim().toLowerCase();
  if (!q) return [];
  return topicList.value
    .filter((t) => (t?.topicName || "").toLowerCase().includes(q))
    .slice(0, 10);
});
const goHomeWithTopic = (item) => {
  if(isCreateTopic.value){
    const releaseFormData = JSON.parse(localStorage.getItem("releaseFormData"));
    releaseFormData.selectedTopic = {
      topicName: item,
      topicId: 0,
      primaryId:0
    }
    localStorage.setItem("releaseFormData", JSON.stringify(releaseFormData));
  }else{
    // 保存选中的话题信息，用于返回后恢复选中状态
    const topicData = {
      topicName: item.topicName,
      primaryId: item.primaryId || item._id
    }
    localStorage.setItem("topicNameObj", JSON.stringify(topicData));
  }
  getUrlRoute();
};
// 获取来源
function getUrlRoute(){
  if(getUrlParam('from') == 'release'){
      router.push({ name: "releaseArticle" });
  }else {
      router.push({ name: "home" });
  }
}
onMounted(async () => {
  await fetchTopics();
});
// 左侧话题title
const topicTitle = ref(["话题"]);
const goBack = () => {
  router.go(-1);
}
// 判断是否是创建话题 如果是从发布页面进入话题可以创建话题
const isCreateTopic = computed(()=>{
  return getUrlParam('from') == 'release'
})
</script>

<template>
  <div class="box">
    <!-- <headerNav title="话题列表" /> -->
    <div class="content">
      <div class="search">
        <img src="@/assets/images/back.png" class="back-img" @click="goBack">
        <el-input
          v-model="searchQuery"
          clearable
          :clear-icon="CloseBold"
          placeholder="搜索话题名称"
          :prefix-icon="Search"
          style="height: 40px"
        />
      </div>
      <!-- 搜索结果 -->
      <div v-if="searchQuery.trim()" class="suggest-panel">
        <div
          v-for="(item, i) in suggestList"
          :key="i"
          class="suggest-item"
          @click="goHomeWithTopic(item.topicName)"
        >
          {{ item.topicName }}
        </div>
        <div v-if="suggestList.length === 0 && !isCreateTopic" class="empty">未找到相关话题</div>
        <div class="create-topic" v-if="isCreateTopic && suggestList.length === 0"  @click="goHomeWithTopic(searchQuery)">
          <div class="createTopicName" >
           {{ searchQuery }}
          </div>
          <div class="createTopicBtn" >
            新话题
          </div>
        </div>
      </div>
      <!-- 全部话题列表 -->
      <div class="topic-wrapper" v-else>
        <div class="topic-left">
          <div
            class="left-title"
            v-for="(item, index) in topicTitle"
            :key="item"
            :class="{ active: index == 0 }"
          >
            {{ item }}
          </div>
        </div>
        <div class="topic-right">
          <div
            v-for="(topic, idx) in topicList"
            :key="idx"
            class="topic-item"
            @click="goHomeWithTopic(topic)"
          >
            <div class="topic-name">{{ topic.topicName }}</div>
            <div class="topic-count">{{ getDiscussionText(topic) }}</div>
          </div>
          <div v-if="topicList.length === 0" class="empty">暂无话题</div>
        </div>
      </div>
      <ScrollButtons />
    </div>
  </div>
</template>

<style scoped>
.box {
  width: 100%;
  height: 100vh;
  background: #fff;
  overflow: hidden;
}
.content {
  display: flex;
  flex-direction: column;
  max-width: 768px;
  margin: 0 auto;
  background-color: #fff;
  position: relative;
  z-index: 1;
  overflow-x: hidden;
}
.back-img {
    width: 16px;
    height: 16px;
    margin-right: 10px;
    cursor: pointer;
}
.search {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  height: 60px;
  position: fixed;
  /* top: 44px; */
  top: 0;
  left: 0;
  background: #fff;
  padding: 0 2%;
}

/* 模糊匹配结果样式 */
.suggest-panel {
  width: 100%;
  background: #fff;
  margin-top: 60px;
}
.suggest-item {
  padding: 14px 16px;
  font-size: 16px;
  color: #1a1a1a;
  cursor: pointer;
}
.suggest-item + .suggest-item {
  border-top: 1px solid #f5f5f5;
}
.active {
  background: #fff;
  border-right: #3d8af5 3px solid;
}
.topic-wrapper {
  width: 100%;
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  border-top: 1px solid #ededed;
  margin-top: 60px;
}
.topic-list {
  width: 95%;
  display: flex;
}
.topic-left {
  width: fit-content;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  background: #ededed;
  width: 100px;
}
.left-title {
  color: #1a1a1a;
  font-family: "PingFang SC";
  font-size: 18px;
  font-weight: 600;
  width: 100%;
  padding: 16px 0;
  text-align: center;
  cursor: pointer;
  transition: background-color 0.2s;
  /* padding: 18px 6px; */
}

.left-title:hover {
  background-color: #f5f5f5;
}

.topic-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  height: calc(100vh - 60px);
  overflow-y: scroll;
}
.topic-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 8px;
  cursor: pointer;
  transition: background-color 0.2s;
  border-radius: 4px;
}

.topic-item:hover {
  background-color: #f5f5f5;
}
.topic-name {
  color: #1a1a1a;
  font-family: "PingFang SC";
  font-size: 18px;
  font-weight: 600;
}
.topic-count {
  color: #b5b5b5;
  font-size: 14px;
}
.empty {
  color: #b5b5b5;
  padding: 24px 0;
  text-align: center;
  height: 90vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 加载更多样式 */
.load-more-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px 0;
}
.loading-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #3d8af5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.create-topic{
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  cursor: pointer;
}
.createTopicName{
  border: solid 1px #000;
  border-radius: 24px;
  padding: 8px;
  color: #000;
  font-size: 14px;
}
.createTopicBtn{
  color: #3d8af5;
  font-size: 14px;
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
</style>
