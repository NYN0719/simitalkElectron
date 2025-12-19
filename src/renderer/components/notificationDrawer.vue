<script setup>
import { computed, defineProps, defineEmits ,ref ,watch } from "vue";
import { ElTabs, ElTabPane } from "element-plus";
import { useAsyncData } from "@/api";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "close"]);
const visible = computed(() => props.modelValue);
const activeTab = ref("all");
const tabList = [
  { label: "全部", value: "all" },
  { label: "互动通知", value: "3" },
  { label: "社区通知", value: "2" },
];
const notices = ref([]);
const filteredNotices = computed(() => {
  return notices.value;
});
const closeDrawer = () => {
  emit("update:modelValue", false);
  emit("close");
};

// 处理背景点击事件
const handleBackdropClick = (event) => {
  // 如果点击的是背景遮罩，则关闭抽屉
  if (event.target.classList.contains("notice-backdrop")) {
    closeDrawer();
  }
};


// 判断时间分组
const getTimeGroup = (msgTime) => {
  const now = new Date();
  const msgDate = new Date(msgTime);
  
  // 重置时间到当天0点，用于比较日期
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDateStart = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());
  
  // 计算时间差（天数）
  const diffTime = todayStart - msgDateStart;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return '今天';
  } else if (diffDays < 7) {
    return '本周';
  } else {
    return '更早';
  }
};

// 格式化时间显示
const formatNoticeTime = (msgTime) => {
  const now = new Date();
  const msgDate = new Date(msgTime);
  const diffMs = now - msgDate;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMins < 1) {
    return '刚刚';
  } else if (diffMins < 60) {
    return `${diffMins}分钟前`;
  } else if (diffHours < 24) {
    return `${diffHours}小时前`;
  } else if (diffDays < 7) {
    return `${diffDays}天前`;
  } else {
    // 超过7天显示具体日期
    const month = msgDate.getMonth() + 1;
    const day = msgDate.getDate();
    return `${month}月${day}日`;
  }
};

const getNoticeListByType = async (type="all") => {
  const params = {page:1, size:99999};
  if(type !== 'all'){
    params.type = type;
  }
  const res = await useAsyncData("getSubscribeNoticeList", params);
  if(res.resultCode == '200'){
    console.log("获取通知列表", res?.content?.data.list);
    const rawList = res?.content?.data.list || [];
    
    // 按时间分组
    const groupedData = {
      '今天': [],
      '本周': [],
      '更早': []
    };
    
    rawList.forEach(item => {
      const group = getTimeGroup(item.msgTime);
      const processedItem = {
        ...item,
        desc: getNoticeContent(item),
        time: formatNoticeTime(item.msgTime)
      };
      groupedData[group].push(processedItem);
    });
    
    // 转换为数组格式，只包含有数据的分组
    const result = [];
    ['今天', '本周', '更早'].forEach(title => {
      if (groupedData[title].length > 0) {
        result.push({
          title,
          items: groupedData[title]
        });
      }
    });
    
    notices.value = result;
  }
};

const readNoticeById = async (item) => {
  const params = {id: item.id};
  const data = await useAsyncData("subscribeNoticeRead", params);
  item.isRead = 1;
};

const handleClickNotice = (item) => {
  // 标记为已读
  if (!item.isRead) {
    readNoticeById(item);
  }
};

// noticeScene场景: 1好友申请 2聊天 3群聊绑定成功 4群聊绑定失败 5评论 6回评 7点赞 8被关注 9社区解散 10被社区踢 11帖子被删 12大V 13被设置管理员 14群聊绑定申请 15被冻结 16后台推送 17被禁止申请好友 18封号
const getNoticeContent = item => {
  let content = '';
  const userName = item.otherHeadNick || item.otherUserName || '';
  const communityName = item.communityName || '';
  const articleContent = item.articleContent || '';
  const commentContent = item.commentContent || '';
  
  switch(item.noticeScene){
    case 1: // 好友申请
      content = `【${userName}】请求添加您为好友`;
      break;
    case 2: // 聊天
      content = item.noticeInfo || '您有新的聊天消息';
      break;
    case 3: // 群聊绑定成功
      content = `您向【${communityName}】申请的群聊绑定已通过`;
      break;
    case 4: // 群聊绑定失败
      content = `您向【${communityName}】申请的群聊绑定已被拒绝`;
      break;
    case 5: // 评论
      content = `【${userName}】评论了您的帖子`;
      break;
    case 6: // 回评
      content = `【${userName}】回复了您的评论`;
      break;
    case 7: // 点赞
      content = `【${userName}】点赞了您的帖子`;
      break;
    case 8: // 被关注
      content = `【${userName}】关注了您`;
      break;
    case 9: // 社区解散
      content = `社区【${communityName}】已解散`;
      break;
    case 10: // 被社区踢
      content = `您已被移出社区【${communityName}】`;
      break;
    case 11: // 帖子被删
      content = `您的帖子已被删除`;
      break;
    case 12: // 大V
      content = `恭喜您成为大V用户`;
      break;
    case 13: // 被设置管理员
      content = `您已被设置为社区【${communityName}】的管理员`;
      break;
    case 14: // 群聊绑定申请
      content = `【${userName}】申请将群聊绑定到社区【${communityName}】`;
      break;
    case 15: // 被冻结
      content = `您的账号已被冻结`;
      break;
    case 16: // 后台推送
      content = item.noticeInfo || item.extraInfo || '系统通知';
      break;
    case 17: // 被禁止申请好友
      content = `您已被禁止申请好友`;
      break;
    case 18: // 封号
      content = `您的账号已被封禁`;
      break;
    default:
      content = item.noticeInfo || item.extraInfo || '';
  }
  
  return content;
};
watch(visible, (newVal) => {
  if (newVal) {
    activeTab.value = "all";
    getNoticeListByType(activeTab.value);
  }
},{
  immediate: true
});

watch(activeTab, (newVal) => {
  getNoticeListByType(newVal);
});

</script>

<template>
  <teleport to="body">
    <transition name="notice-drawer">
      <!-- 背景遮罩层（透明但能响应点击） -->
      <div v-if="visible" class="notice-backdrop" @click="handleBackdropClick">
        <!-- 实际的通知面板 -->
        <div class="notice-panel" @click.stop>
          <header class="notice-header">
            <el-tabs v-model="activeTab" class="tabs" >
              <el-tab-pane
                v-for="tab in tabList"
                :key="tab.value"
                :label="tab.label"
                :name="tab.value"
              />
            </el-tabs>
          </header>
          <div class="notice-body">
            <template v-for="section in notices" :key="section.title">
              <div class="section-title">{{ section.title }}</div>
              <div
                class="notice-item-wrapper"
                v-for="(item, idx) in section.items"
                :key="`${section.title}-${idx}`"
              >
                <div class="notice-item" @click="handleClickNotice(item)">
                  <div class="notice-main">
                    <div class="icon-col">
                      <span class="dot" :style="{ visibility: item.isRead === 0 ? 'visible' : 'hidden' }"></span>
                      <div class="avatar">
                        <img v-if="item.otherHeadUrl" :src="item.otherHeadUrl" class="avatar-img" alt="">
                        <span v-else>{{ item.otherUserNick?.charAt(0) || '通' }}</span>
                      </div>
                    </div>
                    <div class="content-col">
                      <div class="desc">{{ item.desc }}</div>
                      <div class="meta">
                        <span class="time">{{ item.time }}</span>
                      </div>
                    </div>
                    <div class="thumb" v-if="item.articlePicList && item.articlePicList.length > 0">
                      <img :src="item.articlePicList[0]" class="thumb-img" alt="">
                    </div>
                  </div>
                  <!-- 评论和点赞的内容预览区域 -->
                  <div class="notice-preview" v-if="[5, 6, 7].includes(item.noticeScene) && item.articleContent">
                    <div class="preview-content">
                      <span class="preview-at">@{{ item.otherUserNick || item.otherUserName }}</span>
                      <p class="preview-text">{{ item.articleContent }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped lang="less">
.notice-drawer-enter-active,
.notice-drawer-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}
.notice-drawer-enter-from,
.notice-drawer-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

// 背景遮罩层
.notice-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1999;
  background: transparent;
  pointer-events: auto;
  -webkit-app-region: no-drag;
}

.notice-panel {
  width: 360px;
  background: #fff;
  box-shadow: 4px 0 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  height:calc(100% - 200px);
  overflow: hidden;
  border-right: 1px solid #e5e5e5;
  position: fixed;
  left: 64px;
  top: 100px;
  z-index: 2000;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}
.notice-header {
  padding: 12px 12px 8px;
  border-bottom: 1px solid #f0f0f0;
  .tabs {
    :deep(.el-tabs__header) {
      margin: 0;
    }
    :deep(.el-tabs__nav-wrap::after) {
      display: none;
    }
    :deep(.el-tabs__item) {
      padding: 0 12px;
      height: 36px;
      line-height: 36px;
      font-weight: 600;
      font-size: 14px;
      color: #444;
    }
    :deep(.el-tabs__item.is-active) {
      color: #2f7cf6;
    }
    :deep(.el-tabs__active-bar) {
      height: 2px;
      background: #2f7cf6;
    }
  }
}
.notice-body {
  padding: 0 16px 16px;
  overflow-y: auto;
  flex: 1;
}
.section-title {
  font-weight: 600;
  font-size: 16px;
  color: #333;
  margin: 16px 0 12px;
  padding: 0 4px;
}
.notice-item-wrapper {
  margin-bottom: 12px;
}
.notice-item {
  cursor: pointer;
  transition: opacity 0.2s;
  &:hover {
    opacity: 0.85;
  }
}
.notice-main {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  background: #f8f9fb;
}
.icon-col {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex-shrink: 0;
  padding-top: 2px;
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ff4d4f;
    flex-shrink: 0;
    margin-top: 6px;
  }
  .avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 500;
    color: #666;
    background: #fff;
    overflow: hidden;
    flex-shrink: 0;
    .avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
}
.content-col {
  flex: 1;
  min-width: 0;
  .desc {
    font-size: 14px;
    color: #333;
    line-height: 1.5;
    word-break: break-word;
  }
  .meta {
    margin-top: 6px;
    color: #999;
    font-size: 12px;
  }
}
.thumb {
  flex-shrink: 0;
  .thumb-img {
    width: 60px;
    height: 60px;
    object-fit: cover;
    border-radius: 4px;
    background: #f5f5f5;
  }
}
.notice-preview {
  margin-top: 8px;
  padding: 12px;
  background: #f0f2f5;
  border-radius: 6px;
  .preview-content {
    .preview-at {
      font-size: 13px;
      color: #666;
      font-weight: 500;
      display: block;
      margin-bottom: 6px;
    }
    .preview-text {
      font-size: 13px;
      color: #666;
      line-height: 1.5;
      margin: 0;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
}
</style>

