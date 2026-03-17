<script setup>
import { computed, defineProps, defineEmits ,ref ,watch } from "vue";
import { ElTabs, ElTabPane, ElMessageBox } from "element-plus";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
import { createMessage } from '@/common/plugins/globalMessage'
import defaultAvatar from "@/assets/images/default_avatar.png";
import { useChatStore } from "@/store/pinia";
import simiTalkPng from "@/assets/images/simitalk.png";
import NoticeDialog from "./notice/noticeDialog.vue";
import { DynamicScroller, DynamicScrollerItem } from "vue-virtual-scroller";

const chatStore = useChatStore();
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  hasUnreadNotice: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits(["update:modelValue", "close"]);
const visible = computed(() => props.modelValue);
const activeTab = ref("all");

// 各个tab的未读消息数
const unreadCounts = ref({
  '3': 0, // 互动通知
  '2': 0, // 社区通知
  '5': 0, // 关注通知
});

const tabList = computed(() => {
  const counts = unreadCounts.value;
  return [
    { label: getI18nPath('tabAll'), value: "all", unread: 0 },
    { label: getI18nPath('tabInteraction'), value: "3", unread: counts['3'] || 0 },
    { label: getI18nPath('tabCommunity'), value: "2", unread: counts['2'] || 0 },
    { label: getI18nPath('tabFollow'), value: "5", unread: counts['5'] || 0 },
  ];
});

// 检查是否有任何未读项
const hasAnyUnread = computed(() => {
  return notices.value.some(section => 
    section.items.some(item => item.isRead === 0)
  );
});
const notices = ref([]);

// 扁平化的通知列表用于虚拟滚动
const flattenedNotices = computed(() => {
  const result = [];
  notices.value.forEach(section => {
    // 添加分组标题
    result.push({
      type: 'section-title',
      title: section.title,
      id: `section-${section.title}`
    });
    // 添加该分组下的所有通知项
    section.items.forEach((item, idx) => {
      result.push({
        type: 'notice-item',
        data: item,
        id: `${section.title}-${item.id || idx}`,
        sectionTitle: section.title
      });
    });
  });
  return result;
});

const filteredNotices = computed(() => {
  return notices.value;
});

// 当前吸顶的标题
const stickyTitle = ref('');

// 监听滚动事件，更新吸顶标题
const handleScroll = (event) => {
  const scrollTop = event.target.scrollTop;
  
  // 找到当前滚动位置对应的分组
  let currentSection = '';
  let accumulatedHeight = 0;
  
  for (const item of flattenedNotices.value) {
    if (item.type === 'section-title') {
      if (accumulatedHeight <= scrollTop) {
        currentSection = item.title;
      } else {
        break;
      }
      accumulatedHeight += 50; // section-title 的高度
    } else {
      // 通知项的预估高度
      accumulatedHeight += 100;
    }
  }
  
  stickyTitle.value = currentSection;
};

// 通知详情弹框控制
const showNoticeDialog = ref(false);
const currentNoticeData = ref({});

const openNoticeDialog = (item) => {
  currentNoticeData.value = item;
  showNoticeDialog.value = true;
};

const handleDialogConfirm = (data) => {
  // 确认后的处理逻辑，可以在这里添加后续操作
  console.log('Dialog confirmed:', data);
};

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
    return getI18nPath('timeToday');
  } else if (diffDays < 7) {
    return getI18nPath('timeThisWeek');
  } else {
    return getI18nPath('timeEarlier');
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
    return getI18nPath('timeJustNow');
  } else if (diffMins < 60) {
    return getI18nPath('timeMinutesAgo', { minutes: diffMins });
  } else if (diffHours < 24) {
    return getI18nPath('timeHoursAgo', { hours: diffHours });
  } else if (diffDays < 7) {
    return getI18nPath('timeDaysAgo', { days: diffDays });
  } else {
    // 超过7天显示具体日期
    const month = msgDate.getMonth() + 1;
    const day = msgDate.getDate();
    return getI18nPath('timeMonthDay', { month, day });
  }
};
const loading = ref(false);

// 获取各个tab的未读消息数
const fetchUnreadCounts = async () => {
  try {
    // 互动通知
    const interactionRes = await useAsyncData("unreadCount", {
      readType: 2,
      noticeType: 3
    });
    if (interactionRes.resultCode === "200") {
      unreadCounts.value['3'] = interactionRes.content.unreadCount || 0;
    }
    
    // 社区通知
    const communityRes = await useAsyncData("unreadCount", {
      readType: 2,
      noticeType: 2
    });
    if (communityRes.resultCode === "200") {
      unreadCounts.value['2'] = communityRes.content.unreadCount || 0;
    }
    
    // 关注通知
    const followRes = await useAsyncData("unreadCount", {
      readType: 2,
      noticeType: 5
    });
    if (followRes.resultCode === "200") {
      unreadCounts.value['5'] = followRes.content.unreadCount || 0;
    }
  } catch (error) {
    console.error('获取未读消息数失败:', error);
  }
};

const getNoticeListByType = async (type="all") => {
  const params = {page:1, size:99999};
  if(type !== 'all'){
    params.type = type;
  }
  notices.value = [];
  loading.value = true;
  try {
    const res = await useAsyncData("getSubscribeNoticeList", params);
    loading.value = false;
  if(res.resultCode == '200'){
    const rawList = res?.content?.data.list || [];
    
    // 分离重要通知（noticeType === 4）和普通通知
    const importantNotices = [];
    const normalNotices = [];
    
    rawList.forEach(item => {
      if (item.noticeType === 4) {
        importantNotices.push(item);
      } else {
        normalNotices.push(item);
      }
    });
    
    // 按时间分组普通通知
    const groupedData = {
      [getI18nPath('timeToday')]: [],
      [getI18nPath('timeThisWeek')]: [],
      [getI18nPath('timeEarlier')]: []
    };
    
    normalNotices.forEach(item => {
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
    
    // 如果是"全部"标签页且有重要通知，添加到最前面
    if (type === 'all' && importantNotices.length > 0) {
      result.push({
        title: getI18nPath('timeImportant'),
        items: importantNotices.map(item => ({
          ...item,
          desc: getNoticeContent(item),
          time: formatNoticeTime(item.msgTime)
        }))
      });
    }
    
    // 添加其他时间分组
    [getI18nPath('timeToday'), getI18nPath('timeThisWeek'), getI18nPath('timeEarlier')].forEach(title => {
      if (groupedData[title].length > 0) {
        result.push({
          title,
          items: groupedData[title]
        });
      }
    });
    notices.value = result;
  }
  }finally {
    loading.value = false;
  }
};

const readNoticeById = async (item) => {
  const params = {id: item.id};
  const data = await useAsyncData("subscribeNoticeRead", params);
  item.isRead = 1;
};

// 判断是否为支持的通知类型
// 支持的类型：3群聊绑定成功 4 群聊绑定失败 5-评论, 6-回评, 7-点赞,11帖子被删  
// 12-大V, 13-设置管理员 9社区解散 10被社区踢 14群聊绑定申请 15被冻结 17被禁止申请好友
// 19二级评论 20社区主转让 21关注人发帖
const isSupportedNoticeType = (noticeScene) => {
  return [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 20, 21].includes(noticeScene);
};

const handleClickNotice = async (item) => {
  // 标记为已读
  if (!item.isRead) {
    readNoticeById(item);
    // 点击时递减对应tab的未读数
    if (item.noticeType && unreadCounts.value[item.noticeType] > 0) {
      unreadCounts.value[item.noticeType]--;
    }
  }
  
  // 如果是不支持的通知类型，只标记已读，不做其他处理
  if (!isSupportedNoticeType(item.noticeScene)) {
    return;
  }
  // 3群聊绑定成功 跳转群聊位置
  if(item.noticeScene === 3){
     ipcRenderer.send("messageToMain", {
        type: "navigate-to-session",
        data: { id:item.groupId,name:item.groupName, type:'group' }
      });
    return;
  }
  // 打开dialog 展示原因
  // 4 群聊绑定失败
  // 10 被社区踢
  // 17 被禁止申请好友
  if([4, 10, 17].includes(item.noticeScene)){
    openNoticeDialog(item);
    return;
  }
  
  // 判断文章或评论是否已被删除
  // noticeScene: 5-评论, 6-回评 (需要检查评论是否被删除)
  if ([5, 6].includes(item.noticeScene) && item.commentDelete) {
    createMessage(getI18nPath('commentDeleted'));
    return;
  }
  
  // noticeScene: 7-点赞 (需要检查文章是否被删除)
  if (item.noticeScene === 7 && item.articleDelete) {
    createMessage(getI18nPath('articleDeleted'));
    return;
  }
  
  // 其他场景也检查文章删除状态
  if ([5, 6, 12, 13].includes(item.noticeScene) && item.articleDelete) {
    createMessage(getI18nPath('articleDeleted'));
    return;
  }
  if(item.noticeScene === 11){
    createMessage(getI18nPath('articleDeleted'));
    return;
  }
  // 14群聊绑定申请 打开跳转社区管理对应的社区
  if(item.noticeScene===14){
     const result = await ipcRenderer.invoke('open-community-window', {
      module: 'admin',
      openAdmin:true,
      communityId: item.communityId
    });
    return;
  }

  // 根据 noticeType 和 noticeScene 判断是否需要打开社区窗口
  // noticeType: 2-社区通知，3-互动通知 5-关注通知
  // noticeScene: 5-评论, 6-回评, 7-点赞 (这些需要跳转到帖子详情)
  const needOpenCommunity = [2,3,5].includes(item.noticeType) && [5, 6, 7,12,13,15,19,21].includes(item.noticeScene);
  
  if (needOpenCommunity) {
    try {
      // 打开社区窗口，通过 URL 参数传递所有信息
      // thirdPartyWindowManager 会将这些参数添加到 URL 查询字符串中
      await ipcRenderer.invoke('open-community-window', {
        isRedirect: true,
        communityParams:{
          communityId: item.communityId,
          articleId: item.articleId,
          noticeType: item.noticeType,
          noticeScene: item.noticeScene,
          commentId: item.commentId,
          extraField: item.extraField
        }
      });
    } catch (error) {
      console.error('打开社区窗口失败:', error);
    }
  }
};

// 获取头像URL
const getAvatarUrl = (item) => {
  // 如果是不支持的通知类型，使用notice.png
  if (!isSupportedNoticeType(item.noticeScene)) {
    return new URL('@/assets/images/tz.png', import.meta.url).href;
  }
  if(item.noticeScene === 17){ // 好友申请
    return simiTalkPng;
  }
  let avatarUrl = '';
  // noticeType: 2-社区通知，3-互动通知
  avatarUrl = item.noticeType === 2 ? item.communityHeadUrl : item.otherHeadUrl;
  return avatarUrl?? defaultAvatar;
};

// 处理头像加载失败
const handleAvatarError = (event) => {
  event.target.src = defaultAvatar;
};

const default_image = new URL('@/assets/images/default_image.png', import.meta.url).href;
const handleImageError = (event) => {
  event.target.src = default_image;
};
// noticeScene场景: 
// 1好友申请 2聊天 3群聊绑定成功 4 群聊绑定失败 5评论 6回评 7点赞 8被关注 
// 9社区解散 10被社区踢 11帖子被删 12大V 13被设置管理员 14群聊绑定申请 15被冻结 16后台推送 
// 17被禁止申请好友 18封号 19二级评论 20社区主转让 21关注人发帖
const getNoticeContent = item => {
  // 如果是不支持的通知类型，返回固定文案
  if (!isSupportedNoticeType(item.noticeScene)) {
    return getI18nPath('unsupportedNoticeType');
  }
  
  let content = '';
  const userName = (item.otherHeadNick || '') ;
  const groupName = item.groupName || '';
  const communityName = item.communityName || '';
  const articleContent = item.articleContent || '';
  const commentContent = item.commentContent || '';
  
  switch(item.noticeScene){
    case 1: // 好友申请
      content = getI18nPath('scene1', { userName });
      break;
    case 2: // 聊天
      content = item.noticeInfo || getI18nPath('scene2');
      break;
    case 3: // 群聊绑定成功：您向【社区名称】申请的群聊绑定已通过
      content = getI18nPath('scene3', { communityName });
      break;
    case 4: // 群聊绑定失败：您向【社区名称】申请的群聊绑定被拒绝
      content = getI18nPath('scene4', { communityName });
      break;
    case 5: // 评论
    // 换行显示评论内容
      content = getI18nPath('scene5', { userName })+`\n${commentContent}`;
      break;
    case 6: // 回评
      content = getI18nPath('scene6', { userName });
      break;
    case 7: // 点赞
      content = getI18nPath('scene7', { userName });
      break;
    case 8: // 被关注
      content = getI18nPath('scene8', { userName });
      break;
    case 9: // 社区解散： 您所在的社区【社区名称】已被解散
      content = getI18nPath('scene9', { communityName });
      break;
    case 10: // 被社区踢： 您已被社区【社区名称】踢出
      content = getI18nPath('scene10', { communityName });
      break;
    case 11: // 帖子被删
      content = getI18nPath('scene11');
      break;
    case 12: // 大V
      content = getI18nPath('scene12', { communityName });
      break;
    case 13: // 被设置管理员
      content = getI18nPath('scene13', { communityName });
      break;
    case 14: // 群聊绑定申请：【群名称】向您的【社区名称】申请绑定
      content = getI18nPath('scene14', { groupName, communityName });
      break;
    case 15: // 被冻结：【群名称】被官方冻结
      content = getI18nPath('scene15');
      break;
    case 16: // 后台推送
      content = item.noticeInfo || item.extraInfo || getI18nPath('scene16');
      break;
    case 17: // 被禁止申请好友： 您已被系统认定为风险账号，期间您将不能再主动申请好友
      content = getI18nPath('scene17');
      break;
    case 18: // 封号
      content = getI18nPath('scene18');
      break;
    case 19: // 二级评论：用户回复了您的评论：【评论摘要】
      content = getI18nPath('scene19', { userName })+`\n${commentContent}`;
      break;
    case 20: // 社区主转让： 用户已将社区【社区名称】转让给您
      content = getI18nPath('scene20', { userName, communityName });
      break;
    case 21: // 关注人发帖： 您关注的【用户】发布了新帖子
      content = getI18nPath('scene21', { userName });
      break;
    default:
      content = item.noticeInfo || item.extraInfo || '';
  }
  
  return content;
};
watch(visible, (newVal) => {
  if (newVal) {
    activeTab.value = "all";
    fetchUnreadCounts(); // 获取未读消息数
    getNoticeListByType(activeTab.value);
  }
},{
  immediate: true
});

watch(activeTab, async (newVal) => {
  getNoticeListByType(newVal);
  handleScroll({ target: { scrollTop: 0 } });
  
  // 点击tab时只清除tab上的未读消息数（调用接口），不清除列表项的红点
  if (newVal !== 'all') {
    try {
      await useAsyncData("notifyAllRead", {
        readType: 2,
        noticeType: parseInt(newVal)
      });
      // 清除本地tab上的未读数
      unreadCounts.value[newVal] = 0;
      // 注意：不在这里清除列表项的isRead状态，让用户点击具体项时再清除
    } catch (error) {
      console.error('清除未读消息数失败:', error);
    }
  }
});

const markAllAsRead = async () => {
  try {
    await ElMessageBox.confirm(
      getI18nPath('markAllAsReadConfirm'),
      getI18nPath('tips'),
      {
        confirmButtonText: getI18nPath('confirm'),
        cancelButtonText: getI18nPath('cancel'),
        type: 'warning',
      }
    );
    
    loading.value = true;
    try {
      // 调用全部已读接口
      await useAsyncData("oldNotifyAllRead");
      
      // 全部标记已读后，更新本地状态
      notices.value.forEach(section => {
        section.items.forEach(item => {
          item.isRead = 1;
        });
      });
      
      // 清除所有tab的未读数
      unreadCounts.value['3'] = 0;
      unreadCounts.value['2'] = 0;
      unreadCounts.value['5'] = 0;
    } finally {
      loading.value = false;
    }
  } catch (error) {
    // 用户取消操作
    console.log('用户取消全部已读操作');
  }
};
</script>

<template>
  <transition name="notice-drawer">
    <!-- 背景遮罩层（透明但能响应点击） -->
    <div v-if="visible" class="notice-backdrop" @click="handleBackdropClick">
        <!-- 实际的通知面板 -->
        <div class="notice-panel" @click.stop>
          <div class="noticeHeader">
            {{ getI18nPath('title') }}
            <el-link type="primary" underline="never" @click="markAllAsRead" :disabled="!hasAnyUnread">{{ getI18nPath('markAllAsRead') }}</el-link>
          </div>
          <header class="notice-header">
            <el-tabs v-model="activeTab" class="tabs">
              <el-tab-pane
                v-for="tab in tabList"
                :key="tab.value"
                :name="tab.value"
              >
                <template #label>
                  <span class="tab-label">
                    {{ tab.label }}
                    <span v-if="tab.unread > 0" class="tab-badge">{{ tab.unread <= 99 ? tab.unread : '99+' }}</span>
                  </span>
                </template>
              </el-tab-pane>
            </el-tabs>
          </header>
          <div class="notice-body" v-loading="loading">
            <template v-if="!loading && (!notices || notices.length == 0)">
              <div class="empty-state emptyClass">
                <div class="empty-icon">
                  <img src="@/assets/emptyNotice.png" alt="">
                </div>
                <div class="empty-text">{{ getI18nPath('noNotificationsDesc') || '暂无通知' }}</div>
              </div>
            </template>
            <template v-else>
              <!-- 吸顶标题 -->
              <div v-if="stickyTitle" class="sticky-title">{{ stickyTitle }}</div>
              
              <DynamicScroller
                :items="flattenedNotices"
                :min-item-size="75"
                class="scroller"
                key-field="id"
                @scroll="handleScroll"
                
              >
              <template v-slot="{ item, index, active }">
                <DynamicScrollerItem
                  :item="item"
                  :active="active"
                  :size-dependencies="[
                    item.data?.desc,
                    item.data?.articleContent,
                  ]"
                  :data-index="index"
                >
                  <!-- 分组标题 -->
                  <div v-if="item.type === 'section-title'" class="section-title-wrapper">
                    <div class="section-title">{{ item.title }}</div>
                  </div>

                  <!-- 通知项 -->
                  <div v-else-if="item.type === 'notice-item'" class="notice-item-wrapper">
                    <span class="dot" :style="{ visibility: item.data.isRead === 0 ? 'visible' : 'hidden' }"></span>

                    <div class="notice-item" @click="handleClickNotice(item.data)">
                      <div class="notice-main">
                        <div class="icon-col">
                          <div class="avatar">
                            <img 
                              v-if="getAvatarUrl(item.data)" 
                              :src="getAvatarUrl(item.data)" 
                              class="avatar-img" 
                              alt=""
                              @error="handleAvatarError"
                            >
                          </div>
                        </div>
                        <div class="content-col">
                          <div class="desc">{{ item.data.desc }}</div>
                          <div class="meta">
                            <span class="time">{{ item.data.time }}</span>
                          </div>
                        </div>
                      </div>
                      <!-- 评论和点赞的内容预览区域 -->
                      <div class="notice-preview" v-if="[5, 6, 7, 11, 21].includes(item.data.noticeScene) && item.data.articleContent">
                        <div class="preview-content">
                          <div class="text-content">
                            <span class="preview-at">@{{ item.data.articleUserNick }}</span>
                            <p class="preview-text">{{ item.data.articleContent }}</p>
                          </div>
                          
                          <div class="thumb" v-if="item.data.articlePicList && item.data.articlePicList.length > 0">
                            <img @error="handleImageError" :src="item.data.articlePicList[0]" class="thumb-img" alt="">
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </DynamicScrollerItem>
              </template>
            </DynamicScroller>
            </template>
          </div>
        </div>
      </div>
  </transition>
  
  <!-- 通知详情弹框 -->
  <NoticeDialog
    v-model="showNoticeDialog"
    :notice-data="currentNoticeData"
    @confirm="handleDialogConfirm"
  />
</template>

<style scoped lang="less">
.notice-drawer-enter-active {
  transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
}
.notice-drawer-leave-active {
  transition: transform 0.3s cubic-bezier(0.55, 0, 0.55, 0.2);
}
.notice-drawer-enter-from,
.notice-drawer-leave-to {
  transform: translateX(-100%);
}
// 背景遮罩层
.notice-backdrop {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  pointer-events: auto;
  -webkit-app-region: no-drag;
  z-index: 20;
}
.noticeHeader{
  padding: 20px 20px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  :deep(.el-link.is-disabled) {
    color: #c0c4cc;
    cursor: not-allowed;
  }
}

.notice-panel {
  width: 360px;
  background: #fff;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-right: 1px solid #e0e0e0;
  position: absolute;
  left: 64px;
  top: 0;
  bottom: 0;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  z-index: 3;
}
.notice-header {
  padding: 12px 0px 8px;
  border-bottom: 1px solid #d8d8d8;
  .tabs {
    :deep(.el-tabs__header) {
      margin: 0;
    }
    :deep(.el-tabs__nav-wrap) {
      width: 100%;
    }
    :deep(.el-tabs__nav-wrap::after) {
      display: none;
    }
    :deep(.el-tabs__nav-scroll) {
      width: 100%;
      overflow: visible;
    }
    :deep(.el-tabs__nav) {
      display: flex;
      width: 100%;
      justify-content: center;
    }
    :deep(.el-tabs__item) {
      display: flex;
      align-items: center;
      // flex: 1;
      width: 33.3%!important;
      padding: 0;
      height: 50px;
      line-height: 50px;
      font-weight: 600;
      font-size: 14px;
      color: #444;
      // padding: 10px 0;
      text-align: left;
      justify-content: center;
      overflow: visible;
    }
    
    // 第一个靠左对齐
    :deep(.el-tabs__item:nth-child(2)) {
      justify-content: flex-start!important;
      padding-left: 20px!important;
    }
    
    // 最后一个靠右对齐
    :deep(.el-tabs__item:last-child) {
      justify-content: flex-end!important;
      padding-right: 20px!important;
    }
    :deep(.el-tabs__item.is-active) {
      color: #2f7cf6;
    }
    :deep(.el-tabs__active-bar) {
      display: none;
    }
    :deep(.el-tabs__item .tab-label) {
      position: relative;
      display: inline-block;
      height: 100%;
      z-index: 9999;
      
      .tab-badge {
        position: absolute;
        top: 8px;
        right: -12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 8px;
        background-color: #ff4d4f;
        color: #fff;
        font-size: 11px;
        font-weight: 500;
        line-height: 16px;
        text-align: center;
        box-sizing: border-box;
        white-space: nowrap;
      }
    }
    :deep(.el-tabs__item.is-active .tab-label::after) {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 6px;
      height: 2px;
      background: #2f7cf6;
      border-radius: 1px;
    }
  }
}
.notice-body {
  flex: 1;
  position: relative;
  overflow: hidden;
}

// 吸顶标题
.sticky-title {
  position: absolute;
  top: 0;
  left: 0;
  right: 8px;
  z-index: 10;
  background: #fff;
  font-weight: 600;
  font-size: 16px;
  color: #333;
  padding: 16px 20px 14px 20px;
  box-shadow: 0 2px 0px rgba(0, 0, 0, 0.05);
}

.section-title-wrapper {
  padding: 0;
}

.section-title {
  font-weight: 600;
  font-size: 16px;
  color: #333;
  margin: 16px 0 0px;
  padding: 0px 20px 14px 20px;
}
.notice-item-wrapper {
  border-bottom: 1px solid #e1e1e1;
  position: relative;
  padding: 12px 20px 20px;
   &:first-child {
    padding-top: 24px
  }
   .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ff4d4f;
    flex-shrink: 0;
    margin-top: 6px;
    position: absolute;
    left: 8px;
    top: 26px;
  }
}
.notice-item {
  cursor: pointer;
  transition: opacity 0.2s;
  &:hover {
    opacity: 0.85;
  }
  &.notice-item-disabled {
    cursor: not-allowed;
    &:hover {
      opacity: 1;
    }
    .notice-main {
      opacity: 0.6;
    }
  }
}
.notice-main {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.icon-col {
  display: flex;
  align-items: flex-start;
  flex-shrink: 0;
  padding-top: 2px;
 
  .avatar {
    width: 40px;
    height: 40px;
    border-radius: 8px;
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
    white-space: pre-wrap;
  }
  .meta {
    margin-top: 6px;
    color: #999;
    font-size: 12px;
  }
}
.thumb {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  .thumb-img {
    width: 60px;
    height: 60px;
    object-fit: cover;
    // border-radius: 4px;
    background: #f5f5f5;
  }
}
.notice-preview {
  margin-top: 8px;
  // padding: 12px;
  // padding-left: 26px;
  background: #F1F1F1;
  .preview-content {
    display: flex;
    justify-content: space-between;
    .text-content {
     padding: 8px;
    }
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
      line-height: 1.1;
      margin: 0;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  color: #999;
}
.empty-state .empty-icon {
  font-size: 28px;
  margin-bottom: 20px;
  img{
    width: 90px;
    height: 100px;
  }

}
.empty-state .empty-text {
  font-size: 14px;
}

/* Ensure element-plus loading mask centers inside notice-body */
.notice-body .el-loading-mask {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}
.notice-body .el-loading-mask .el-loading-spinner {
  margin: 0 !important;
}
.emptyClass{
  // display: flex;
  // align-items: center;
  // justify-content: center;
  // flex-direction: column;
  min-height: 300px;
}

::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.scroller {
    height: 100%;

    // 优化虚拟滚动的性能
    :deep(.vue-recycle-scroller__item-wrapper) {
      overflow: visible;
    }

    :deep(.vue-recycle-scroller__item-view) {
      overflow: visible;
    }
  }
</style>

