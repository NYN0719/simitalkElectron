<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  getCommunityGroupList,
  communityRecommend,
  getCommunityUserList,
} from "@/api/home";
import { useI18n } from "vue-i18n";
import { BASE_OSS_URL } from "@/config";
import { useAuthProvider } from "@/composables/useAuth";
import CommunityListItem from "@/components/overView/components/CommunityListItem.vue";
import ScrollButtons from "@/components/common/ScrollButtons.vue";
const { t } = useI18n();
import { replaceOssInList } from "@/utils/replaceOss";
import { getUrlParam } from "@/utils/getUrlParam";

// 认证信息提供者
const {
  authList,
  loading: authLoading,
  error: authError,
  fetchAuthList,
} = useAuthProvider();

const route = useRoute();
const router = useRouter();
const goDownload = () => {
  window.open("https://simitalk.top/appdownload", "_blank");
};

// 切换管理员折叠状态
const toggleAdminCollapse = () => {
  isAdminCollapsed.value = !isAdminCollapsed.value;
};
// 根据路由参数确定页面类型
const pageType = ref(route.params.type || "member");

// 群组数据存储
const groupList = ref([]);
// VIP数据存储
const vipList = ref([]);
// 成员数据存储
const memberList = ref([]);
const loading = ref(false);
// 分页相关状态
const currentPage = ref(1);
const hasNextPage = ref(false);
const isLoadingMore = ref(false);
// 群组分页状态
const groupCurrentPage = ref(1);
const groupHasNextPage = ref(false);
const isLoadingMoreGroups = ref(false);

// VIP分页状态
const vipCurrentPage = ref(1);
const vipHasNextPage = ref(false);
const isLoadingMoreVips = ref(false);

// 管理员折叠状态
const isAdminCollapsed = ref(false);

// 搜索相关状态
const searchKeyword = ref("");
const originalMemberList = ref([]);
let searchTimer = null;

// 高亮文本处理函数
const highlightText = (text, keyword) => {
  if (!keyword || !text) return text;
  const regex = new RegExp(`(${keyword})`, 'gi');
  return text.replace(regex, '<span class="search-highlight">$1</span>');
};

// 根据页面类型显示不同的标题
const pageTitle = computed(() => {
  switch (pageType.value) {
    case "member":
      return t("communityGroup.member");
    case "group":
      return t("communityGroup.title");
    case "vip":
      return t("communityGroup.vipTitle");
    default:
      return "社区成员";
  }
});

// 预处理成员列表，标记每个成员是否需要显示标题（性能优化）
const processedMemberList = computed(() => {
  let filteredList = memberList.value;
  
  // 如果有搜索关键词，进行过滤和高亮处理
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim();
    const keywordLower = keyword.toLowerCase();
    
    filteredList = memberList.value.filter(member => {
      const userNick = (member.userNick || '').toLowerCase();
      const cid = (member.cid || '').toString().toLowerCase();
      
      return userNick.includes(keywordLower) || 
             cid.includes(keywordLower);
    }).map(member => ({
      ...member,
      highlightedNick: highlightText(member.userNick || '', keyword),
      highlightedCid: highlightText((member.cid || '').toString(), keyword)
    }));
  }
  
  const result = [];
  let hasMasterTitle = false;
  let hasDeputyTitle = false;
  let hasMemberTitle = false;
  
  for (const member of filteredList) {
    const processedMember = { ...member };
    
    // 判断是否需要显示标题
    if (member.isMaster === 1 && !hasMasterTitle) {
      processedMember.showMasterTitle = true;
      hasMasterTitle = true;
    }
    
    if (member.isDeputyMaster === 1 && !hasDeputyTitle) {
      processedMember.showDeputyTitle = true;
      hasDeputyTitle = true;
    }
    
    if (member.isMaster === 0 && member.isDeputyMaster === 0 && !hasMemberTitle) {
      processedMember.showMemberTitle = true;
      hasMemberTitle = true;
    }
    
    result.push(processedMember);
  }
  
  return result;
});

// 预处理群组列表，支持搜索和高亮
const processedGroupList = computed(() => {
  let filteredList = groupList.value;
  
  // 如果有搜索关键词，进行过滤和高亮处理
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim();
    const keywordLower = keyword.toLowerCase();
    
    filteredList = groupList.value.filter(group => {
      const groupName = (group.groupName || '').toLowerCase();
      return groupName.includes(keywordLower);
    }).map(group => ({
      ...group,
      highlightedGroupName: highlightText(group.groupName || '', keyword)
    }));
  }
  
  return filteredList;
});

// 获取社区群组列表
const fetchGroupList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMoreGroups.value = true;
    } else {
      loading.value = true;
      groupCurrentPage.value = 1;
      groupList.value = [];
    }

    // 从 URL 获取 communityId
    const communityId = getUrlParam("communityId");

    const params = {
      id: communityId,
      pageNum: groupCurrentPage.value,
      pageSize: 20,
    };
    const response = await getCommunityGroupList(params);

    if (
      response.data &&
      response.data.resultCode === "200" &&
      response.data.content?.data?.list
    ) {
      let arrList = response.data.content?.data?.list;
      groupList.value = replaceOssInList(arrList, ["groupHeadUrl"]);
      if (isLoadMore) {
        groupList.value = [...groupList.value, ...arrList];
      } else {
        groupList.value = arrList;
      }

      // 更新分页状态
      const pageInfo = response.data.content.data;
      groupHasNextPage.value = pageInfo.hasNextPage;
    }
  } catch (error) {
    console.error("获取社区群组列表失败:", error);
  } finally {
    loading.value = false;
    isLoadingMoreGroups.value = false;
  }
};

// 获取社区大V列表
const fetchVipList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMoreVips.value = true;
    } else {
      loading.value = true;
      vipCurrentPage.value = 1;
      vipList.value = [];
    }

    // 从 URL 获取 communityId
    const communityId =  getUrlParam("communityId");

    const params = {
      id: communityId,
      pageNum: vipCurrentPage.value,
      pageSize: 20,
    };
    const response = await communityRecommend(params);

    if (
      response.data &&
      response.data.resultCode == "200" &&
      response.data.content?.data?.list
    ) {
      let arrList = response.data.content?.data?.list || [];
      // 处理 OSS 图片链接
      arrList = replaceOssInList(arrList, ["groupHeadUrl"]);

      if (isLoadMore) {
        // 加载更多时追加数据
        vipList.value = [...vipList.value, ...arrList];
      } else {
        // 首次加载时直接赋值
        vipList.value = arrList;
      }
      
      // 更新分页状态
      const pageInfo = response.data.content.data;
      vipHasNextPage.value = pageInfo.hasNextPage || false;
    } else {
      // 如果没有数据，设置 hasNextPage 为 false
      vipHasNextPage.value = false;
    }
  } catch (error) {
    console.error("获取社区大V列表失败:", error);
    vipHasNextPage.value = false;
  } finally {
    loading.value = false;
    isLoadingMoreVips.value = false;
  }
};

// 获取社区成员列表
const fetchMemberList = async (isLoadMore = false) => {
  try {
    if (isLoadMore) {
      isLoadingMore.value = true;
    } else {
      loading.value = true;
      currentPage.value = 1;
      memberList.value = [];
    }

    // 从 URL 获取 communityId
    const communityId = getUrlParam('communityId');

    const params = {
      id: communityId,
      pageNum: currentPage.value,
      pageSize: 20,
    };
    const response = await getCommunityUserList(params);

    if (
      response.data &&
      response.data.resultCode === "200" &&
      response.data.content?.data?.list
    ) {
       let arrList = response.data.content?.data?.list;
       arrList = replaceOssInList(arrList, ["userHeadUrl"]);
      
      // 获取统计数据
      const contentData = response.data.content;
      const masterNum = contentData.masterNum || 0;
      const normalUserNum = contentData.normalUserNum || 0;
      
      // 将统计数据添加到每个成员对象中（用于显示）
      arrList = arrList.map(member => ({
        ...member,
        masterNum,
        normalUserNum
      }));
      
      if (isLoadMore) {
        memberList.value = [...memberList.value, ...arrList];
      } else {
        memberList.value = arrList;
      }

      // 更新分页状态
      const pageInfo = response.data.content.data;
      hasNextPage.value = pageInfo.hasNextPage;
    }
  } catch (error) {
    console.error("获取社区成员列表失败:", error);
  } finally {
    loading.value = false;
    isLoadingMore.value = false;
  }
};

// 滚动加载更多
const handleScroll = () => {
  const scrollTop =
    document.documentElement.scrollTop || document.body.scrollTop;
  const scrollHeight =
    document.documentElement.scrollHeight || document.body.scrollHeight;
  const clientHeight =
    document.documentElement.clientHeight || window.innerHeight;

  // 当滚动到距离底部100px时开始加载
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    if (
      pageType.value === "member" &&
      !isLoadingMore.value &&
      hasNextPage.value
    ) {
      currentPage.value += 1;
      fetchMemberList(true);
    } else if (
      pageType.value === "group" &&
      !isLoadingMoreGroups.value &&
      groupHasNextPage.value
    ) {
      groupCurrentPage.value += 1;
      fetchGroupList(true);
    } else if (
      pageType.value === "vip" &&
      !isLoadingMoreVips.value &&
      vipHasNextPage.value
    ) {
      vipCurrentPage.value += 1;
      fetchVipList(true);
    }
  }
};

// 返回上一页
const goBack = () => {
  router.go(-1);
};

// 搜索相关方法
const onSearchInput = () => {
  // 防抖处理，避免频繁搜索
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  
  searchTimer = setTimeout(() => {
    // 搜索逻辑已在 processedMemberList 和 processedGroupList 计算属性中处理
  }, 300);
};

const onSearchEnter = () => {
  // 回车时立即搜索
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
};

const clearSearch = () => {
  searchKeyword.value = '';
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
};

// 监听路由变化
onMounted(async () => {
  if (route.params.type) {
    pageType.value = route.params.type;
  }

  // 获取认证信息
  await fetchAuthList();

  // 根据类型请求对应接口
  if (pageType.value === "group") {
    fetchGroupList();
  } else if (pageType.value === "vip") {
    fetchVipList();
  } else if (pageType.value === "member") {
    fetchMemberList();
  }

  // 为所有类型添加滚动监听
  window.addEventListener("scroll", handleScroll);
});

// 组件卸载时清理滚动监听和搜索定时器
onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});

// 监听路由参数变化，当 communityId 改变时重新获取数据
watch(
  () => route.query.communityId,
  async (newCommunityId, oldCommunityId) => {
    if (newCommunityId && newCommunityId !== oldCommunityId) {
      // 根据类型重新请求对应接口
      if (pageType.value === "group") {
        await fetchGroupList();
      } else if (pageType.value === "vip") {
        await fetchVipList();
      } else if (pageType.value === "member") {
        await fetchMemberList();
      }
    }
  }
);
</script>

<template>
  <div class="box">
    <div class="content">
      <div class="back-title">
        <img src="@/assets/images/back.png" class="back-img" @click="goBack" />
        <div class="title">
          {{ pageTitle }}
        </div>
      </div>
      <div class="search" v-if="pageType === 'member' || pageType === 'group'">
        <div class="search-container">
          <div class="search-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 21L16.514 16.506L21 21ZM19 10.5C19 15.194 15.194 19 10.5 19C5.806 19 2 15.194 2 10.5C2 5.806 5.806 2 10.5 2C15.194 2 19 5.806 19 10.5Z" stroke="#999" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <input 
            type="text" 
            :placeholder="pageType === 'group' ? '搜索群名称' : '搜索用户昵称或ID'" 
            v-model="searchKeyword"
            @input="onSearchInput"
            @keyup.enter="onSearchEnter"
            class="search-input"
          >
          <div 
            v-if="searchKeyword" 
            class="clear-icon" 
            @click="clearSearch"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#999" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
      <div class="list">
        <!-- 群组类型显示 -->
        <template v-if="pageType === 'group'">
          <!-- 搜索结果为空提示 -->
          <div 
            v-if="searchKeyword.trim() && processedGroupList.length === 0 && !loading" 
            class="search-empty"
          >
            <div class="search-empty-icon">🔍</div>
            <div class="search-empty-text">未找到相关群组</div>
            <div class="search-empty-tip">请尝试其他关键词</div>
          </div>
          
          <CommunityListItem
            v-for="group in processedGroupList"
            :key="group.id"
            :item="group"
            type="group"
            @click-item="goDownload"
            @click-action="goDownload"
          />
        </template>

        <!-- VIP类型显示 -->
        <CommunityListItem
          v-else-if="pageType === 'vip'"
          v-for="vip in vipList"
          :key="vip.id"
          :item="vip"
          type="vip"
          @click-item="goDownload"
          @click-action="goDownload"
        />

        <!-- 成员类型显示 -->
        <template v-else-if="pageType === 'member'">
          <!-- 搜索结果为空提示 -->
          <div 
            v-if="searchKeyword.trim() && processedMemberList.length === 0 && !loading" 
            class="search-empty"
          >
            <div class="search-empty-icon">🔍</div>
            <div class="search-empty-text">未找到相关用户</div>
            <div class="search-empty-tip">请尝试其他关键词</div>
          </div>
          
          <CommunityListItem
            v-for="member in processedMemberList"
            :key="member.id"
            :item="member"
            :isAdminCollapsed="isAdminCollapsed"
            :onToggleAdminCollapse="toggleAdminCollapse"
            type="member"
            @click-item="goDownload"
            @click-action="goDownload"
          />
        </template>

        <!-- 加载状态显示 -->
        <div
          v-if="
            loading &&
            (pageType === 'group' ||
              pageType === 'vip' ||
              pageType === 'member')
          "
          class="loading-item"
        >
          {{ t("communityGroup.loading") }}
        </div>

        <!-- 无数据时显示 -->
        <div
          v-if="!loading && pageType === 'group' && groupList.length === 0"
          class="empty-item"
        >
          {{ t("communityGroup.empty") }}
        </div>
        <div
          v-if="!loading && pageType === 'vip' && vipList.length === 0"
          class="empty-item"
        >
          {{ t("communityGroup.noVipdata") }}
        </div>
        <div
          v-if="!loading && pageType === 'member' && memberList.length === 0"
          class="empty-item"
        >
          {{ t("communityGroup.noMemberdata") }}
        </div>

        <!-- 加载更多提示 -->
        <div
          v-if="pageType === 'member' && isLoadingMore"
          class="loading-more-item"
        >
          {{ t("communityGroup.loadingMore") }}
        </div>
        <div
          v-if="pageType === 'group' && isLoadingMoreGroups"
          class="loading-more-item"
        >
          {{ t("communityGroup.loadingMore") }}
        </div>
        <div
          v-if="pageType === 'vip' && isLoadingMoreVips"
          class="loading-more-item"
        >
          {{ t("communityGroup.loadingMore") }}
        </div>

        <!-- 没有更多数据提示 -->
        <!-- <div
          v-if="
            pageType === 'member' &&
            !loading &&
            !hasNextPage &&
            memberList.length > 0
          "
          class="no-more-item"
        >
          {{ t("communityGroup.nodata") }}
        </div> -->
        <!-- <div
          v-if="
            pageType === 'group' &&
            !loading &&
            !groupHasNextPage &&
            groupList.length > 0
          "
          class="no-more-item"
        >
          {{ t("communityGroup.nodata") }}
        </div> -->
        <!-- <div
          v-if="
            pageType === 'vip' &&
            !loading &&
            !vipHasNextPage &&
            vipList.length > 0
          "
          class="no-more-item"
        >
          {{ t("communityGroup.nodata") }}
        </div> -->
      </div>
    </div>

    <!-- 滚动按钮 -->
    <ScrollButtons />
  </div>
</template>

<style scoped>
.box {
  width: 100%;
  min-height: 100vh;
  background: #f6f6f6;
}
.content {
  max-width: 768px;
  background: #fff;
  margin: 0 auto;
  min-height: 100vh;
  padding-bottom: 20px;
}
.back-title {
  width: 100%;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  position: sticky;
  top: 0;
  background: #ffffff;
  z-index: 100;
  padding: 10px 2.5%;
  box-sizing: border-box;
}
.back {
  cursor: pointer;
}

.back-img {
  width: 14px;
  height: 14px;
  margin-right: 5px;
  cursor: pointer;
}
.title {
  color: #000;
  font-family: "PingFang SC";
  font-size: 18px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
  letter-spacing: 0.96px;
}
.list {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  margin: 0 auto;
  /* margin-top: 20px; */

}

.loading-item,
.empty-item,
.loading-more-item,
.no-more-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 20px;
  color: #999;
  font-family: "PingFang SC";
  font-size: 14px;
}

.loading-more-item {
  color: #3d8af5;
}

.no-more-item {
  color: #ccc;
}

/* 搜索框样式 */
.search {
  padding: 0 2.5%;
  margin-bottom: 10px;
}

.search-container {
  position: relative;
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 10px;
  padding: 8px 16px;
  margin-top: 10px;
}

.search-icon {
  display: flex;
  align-items: center;
  margin-right: 8px;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 14px;
  color: #333;
  font-family: "PingFang SC";
}

.search-input::placeholder {
  color: #999;
  font-size: 14px;
}

.clear-icon {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 2px;
  margin-left: 8px;
  flex-shrink: 0;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.clear-icon:hover {
  opacity: 1;
}

/* 搜索结果为空样式 */
.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #999;
  font-family: "PingFang SC";
}

.search-empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.search-empty-text {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
  color: #666;
}

.search-empty-tip {
  font-size: 14px;
  color: #999;
}

/* 搜索高亮样式 */
.search-highlight {
  color: #3d8af5;
  font-weight: 500;
}
</style>
