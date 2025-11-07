<template>
  <div class="group-user-list">
    <!-- 顶部导航栏 -->
         <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input
        v-model="searchKeyword"
        :placeholder="getI18nPath('searchGroupUser')"
        prefix-icon="Search"
        clearable
        class="search-input"
      />
    </div>
    <div class="group-user-header">
      <div class="header-nav"  >
        <el-button 
          type="text" 
          @click="$emit('back', { instant: true })"
          class="back-btn"
        >
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <div class="group-list-title"  @click="$emit('back', { instant: true })">
            {{ getI18nPath("groupMember") }} ({{ groupMemberCount }})
          </div>
      </div>
    </div>
    <!-- 可滚动的内容区域 -->
    <div class="scrollable-content" @scroll="handleScroll">
      <!-- 群主 -->
      <div v-if="filteredGroupOwner" class="member-section">
        <div class="section-header">{{ getI18nPath("groupMaster") }}</div>
        <div class="member-item" @click="handleMemberClick(filteredGroupOwner)"
         @click.stop="openUserInfoCard(filteredGroupOwner, $event)"
         >
          <div class="member-avatar">
            <CommonAvatarImage
              :style="{
                border: Number(filteredGroupOwner.isDeputyGroupMaster) === 1
                  ? '3px solid #07C160'
                  : Number(filteredGroupOwner.isGroupMaster) === 1
                    ? '3px solid #EF872B'
                    : '3px solid transparent',
                borderRadius: '12px'
              }"
              :url="filteredGroupOwner.userHeadUrl"
              :name="`user-${filteredGroupOwner.userId}`"
              :nickname="filteredGroupOwner.userNick"
              :size="32"
            />
          </div>
          <div class="member-info">
            <authBadge 
              :nickname="filteredGroupOwner.markName || filteredGroupOwner.userMarkName || filteredGroupOwner.userNick || filteredGroupOwner.userName"
              :userId="filteredGroupOwner.userId"
              type="user"
              :border-radius="12"
            />
          </div>
        </div>
      </div>
      
      <!-- 管理员 -->
      <div v-if="filteredAdministrators.length > 0" class="member-section">
        <div class="section-header">{{ getI18nPath("deputyGroupMaster") }}</div>
        <div 
          v-for="admin in filteredAdministrators" 
          :key="admin.userId"
          class="member-item"
          @click="handleMemberClick(admin)"
          @click.stop="openUserInfoCard(admin, $event)"
        >
          <div class="member-avatar">
            <CommonAvatarImage
              :style="{
                border: Number(admin.isDeputyGroupMaster) === 1
                  ? '3px solid #07C160'
                  : Number(admin.isGroupMaster) === 1
                    ? '3px solid #EF872B'
                    : '3px solid transparent',
                borderRadius: '12px'
              }"
              :url="admin.userHeadUrl"
              :name="`user-${admin.userId}`"
              :nickname="admin.userNick"
              :size="32"
            />
          </div>
          <div class="member-info">
            <authBadge 
              :nickname="admin.markName || admin.userMarkName || admin.userNick || admin.userName"
              :userId="admin.userId"
              type="user"
              :border-radius="12"
            />
          </div>
        </div>
      </div>
      
      <!-- 群成员 -->
      <div v-if="regularMembers.length > 0" class="member-section">
        <div class="section-header">{{ getI18nPath("member") }}</div>
        <div 
          v-for="member in visibleRegularMembers" 
          :key="member.userId"
          class="member-item"
          @click="handleMemberClick(member)"
          @click.stop="openUserInfoCard(member, $event)"
        >
          <div class="member-avatar">
            <CommonAvatarImage
              :style="{
                border: Number(member.isDeputyGroupMaster) === 1
                  ? '3px solid #07C160'
                  : Number(member.isGroupMaster) === 1
                    ? '3px solid #EF872B'
                    : '3px solid transparent',
                borderRadius: '12px'
              }"
              :url="member.userHeadUrl"
              :name="`user-${member.userId}`"
              :nickname="member.userNick"
              :size="32"
            />
          </div>
          <div class="member-info">
            <authBadge 
              :nickname="member.markName || member.userMarkName || member.userNick || member.userName"
              :userId="member.userId"
              type="user"
              :border-radius="12"
            />
          </div>
        </div>
        
        <!-- 加载更多提示 -->
        <div v-if="hasMoreMembers" class="load-more-tip">
          {{ getI18nPath("seeMore") }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useChatStore } from '@/store/pinia'
import useI18nPath from '@/hook/useI18n'
import CommonAvatarImage from '@/components/commonAvatarImage.vue'
import authBadge from '@/components/authBadge.vue'
import { ArrowLeft, Search } from '@element-plus/icons-vue'
import { getUserInfo } from '@/store'

const { ipcRenderer } = window.electron

const props = defineProps({
  groupId: {
    type: Number,
    required: true
  },
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'back'])

const chatStore = useChatStore()
const { getI18nPath } = useI18nPath('message.renderer.components.homeMain')

const searchKeyword = ref('')
const groupMembers = computed(() => chatStore.groupUsersByGroupId?.[String(props.groupId)] || [])
const visibleCount = ref(20) // 每次最多展示20个成员

// 计算属性 - 按角色分组
const groupOwner = computed(() => {
  return groupMembers.value.find(member => {
    // 兼容字符串和数字类型
    const isGroupMaster = Number(member.isGroupMaster) === 1
    return isGroupMaster
  })
})

const administrators = computed(() => {
  return groupMembers.value.filter(member => {
    // 兼容字符串和数字类型
    const isDeputyGroupMaster = Number(member.isDeputyGroupMaster) === 1
    const isGroupMaster = Number(member.isGroupMaster) === 1
    return isDeputyGroupMaster && !isGroupMaster
  })
})

const regularMembers = computed(() => {
  return groupMembers.value.filter(member => {
    // 兼容字符串和数字类型
    const isGroupMaster = Number(member.isGroupMaster) === 1
    const isDeputyGroupMaster = Number(member.isDeputyGroupMaster) === 1
    return !isGroupMaster && !isDeputyGroupMaster
  })
})

// 群成员搜索过滤（与 homeMain.vue 保持一致）
const filteredRegularMembers = computed(() => {
  const keyword = (searchKeyword.value || "").toLowerCase();
  if (!keyword) {
    return regularMembers.value;
  }
  
  return regularMembers.value.filter((item) => {
    const markName = item.userMarkName?.toLowerCase() || "";
    const nick = item.userNick?.toLowerCase() || "";
    const userName = item.userName?.toLowerCase() || "";
    return markName.includes(keyword) || nick.includes(keyword) || userName.includes(keyword);
  });
});

// 搜索过滤群主
const filteredGroupOwner = computed(() => {
  const keyword = (searchKeyword.value || "").toLowerCase();
  if (!keyword || !groupOwner.value) {
    return groupOwner.value;
  }
  
  const markName = groupOwner.value.userMarkName?.toLowerCase() || "";
  const nick = groupOwner.value.userNick?.toLowerCase() || "";
  const userName = groupOwner.value.userName?.toLowerCase() || "";
  const matches = markName.includes(keyword) || nick.includes(keyword) || userName.includes(keyword);
  
  return matches ? groupOwner.value : null;
});

// 搜索过滤管理员
const filteredAdministrators = computed(() => {
  const keyword = (searchKeyword.value || "").toLowerCase();
  if (!keyword) {
    return administrators.value;
  }
  
  return administrators.value.filter((item) => {
    const markName = item.userMarkName?.toLowerCase() || "";
    const nick = item.userNick?.toLowerCase() || "";
    const userName = item.userName?.toLowerCase() || "";
    return markName.includes(keyword) || nick.includes(keyword) || userName.includes(keyword);
  });
});

// 计算可见的成员列表
const visibleRegularMembers = computed(() => {
  const base = filteredRegularMembers.value || [];
  // 如果成员数量小于等于20个，全部展示
  if (base.length <= 20) {
    return base;
  }
  // 超过20个时，根据visibleCount展示
  return base.slice(0, visibleCount.value);
});

// 是否还有更多成员
const hasMoreMembers = computed(() => {
  return filteredRegularMembers.value.length > visibleCount.value;
})

const groupMemberCount = computed(() => groupMembers.value.length)

// 获取群成员列表
const getGroupMembers = async () => {
  try {
    // 使用与 homeMain.vue 一致的方式获取群成员列表
    const currentGroupUserList = await ipcRenderer.invoke(
      "getGroupAllUsersByGroupId",
      props.groupId
    );
    
    if (currentGroupUserList && currentGroupUserList.length) {
      chatStore.setGroupUsers(props.groupId, currentGroupUserList);
    } else {
      chatStore.setGroupUsers(props.groupId, []);
    }
  } catch (error) {
    console.error('获取群成员失败:', error)
    groupMembers.value = []
  }
}

// 处理成员点击
const handleMemberClick = (member) => {
  // 这里可以添加点击成员后的逻辑，比如查看成员详情
}

// 点击头像，打开用户名片
const openUserInfoCard = async (user, evt) => {
  if (!user || !user.userId) return;
  
  // 检查是否是自己，如果是则不显示名片（与 homeMain 保持一致）
  const userInfo = await getUserInfo();
  if (userInfo.id === user.userId) {
    return false;
  }
  
  // 先检查本地好友关系（与 homeMain 保持一致）
  const friend = await window.api.getFriendByUserId(user.userId);
  
  // 计算名片显示位置：在头像左侧展开（与 homeMain 一致），并做边界保护
  const vw = (window && window.innerWidth) || 800;
  const vh = (window && window.innerHeight) || 600;
  const cardW = 300; // 近似名片宽度
  const cardH = 220; // 近似名片高度
  const pageX = (evt && (evt.pageX ?? evt.clientX)) ?? -200;
  const pageY = (evt && (evt.pageY ?? evt.clientY)) ?? -100;
  let x = pageX - (cardW * 0.9);   // 左侧展开，但更靠近点击位置（只偏移80%的卡片宽度）
  if (x < 0) x = 0;                // 左边界保护
  if (x + cardW > vw) x = vw - cardW; // 右边界保护
  
  // 改进的下边界保护逻辑
  const verticalOffset = 10; // 向上额外偏移量
  let y = pageY;
  // 如果点击位置加上卡片高度会超出窗口底部，就向上显示
  if (pageY + cardH > vh) {
    y = pageY - cardH - verticalOffset; // 将卡片放在点击位置上方并额外偏移
    if (y < 0) y = 0;  // 如果向上显示超出了顶部，就贴着顶部显示
  }

  chatStore.setUserInfoCard({
    show: true,
    x,
    y,
    userInfo: {
      ...(friend ? friend : user), // 如果有好友信息则使用好友信息，否则使用群成员信息
      userId: user.userId,
      userHeadUrl: user.userHeadUrl,
      userNick: user.userNick,
      userName: user.userName,
      markName: user.markName || user.userMarkName || '',
      userMarkName: user.userMarkName || '',
      isDeputyGroupMaster: user.isDeputyGroupMaster,
      isGroupMaster: user.isGroupMaster,
      isFriend: !!friend, // 根据本地好友关系设置（与 homeMain 保持一致）
      addCardType: 1, // 维持名片交互正常显示（与项目现有逻辑对齐）
      artificialType: user.artificialType ?? 0
    }
  });
}

// 加载更多成员
const loadMoreMembers = () => {
  visibleCount.value += 20
}

// 处理滚动事件
const handleScroll = (event) => {
  const { scrollTop, scrollHeight, clientHeight } = event.target
  // 当滚动到底部时加载更多
  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMoreMembers.value) {
    loadMoreMembers()
  }
}

// 监听搜索关键词变化，重置可见数量
watch(searchKeyword, () => {
  visibleCount.value = 20
})
// 可见性变化时，若无缓存则拉取一次
watch(() => props.visible, (v) => {
  if (v) {
    const cached = chatStore.groupUsersByGroupId?.[String(props.groupId)] || []
    if (!cached.length) {
      getGroupMembers()
    }
  }
})

// 监听当前会话变化，切换时关闭群成员列表
watch(
  () => chatStore.nowSession,
  (newSession, oldSession) => {
    // 如果会话发生变化且群成员列表正在显示，则关闭
    if (newSession && oldSession && newSession.thirdID !== oldSession.thirdID && props.visible) {
      emit('close')
    }
  },
  { deep: true }
)

/**
 * 头像更新同步（自己或他人）
 * 1) 监听全局 IPC 事件 user-avatar-updated：{ userId, userHeadUrl }
 * 2) 监听 chatStore.userInfo.userHeadUrl（自己变更头像）
 * 命中后仅更新当前群的成员缓存，避免整表刷新
 */
const handleAvatarUpdated = (event, payload) => {
  const data = payload || {};
  const userId = data.userId;
  const userHeadUrl = data.userHeadUrl;
  if (!userId || !userHeadUrl) return;
  const key = String(props.groupId);
  const list = chatStore.groupUsersByGroupId?.[key] || [];
  if (!Array.isArray(list) || list.length === 0) return;
  let changed = false;
  const updated = list.map(m => {
    if (m.userId === userId && m.userHeadUrl !== userHeadUrl) {
      changed = true;
      return { ...m, userHeadUrl };
    }
    return m;
  });
  if (changed) {
    chatStore.setGroupUsers(props.groupId, updated);
  }
};

/**
 * 群成员变化同步（拉人/踢人/设置管理员等）
 * 监听主进程发送的 updateGroupUserInfo 事件
 */
const handleGroupUserInfoUpdated = (event, payload) => {
  const data = payload || {};
  const thirdID = data.thirdID;
  const groupUserList = data.groupUserList;
  
  console.log('收到群成员更新事件:', {
    thirdID,
    currentGroupId: props.groupId,
    match: Number(thirdID) === Number(props.groupId),
    userCount: groupUserList?.length
  });
  
  // 只更新当前群的成员列表（使用 Number 转换以处理类型不匹配的情况）
  if (thirdID && Number(thirdID) === Number(props.groupId) && Array.isArray(groupUserList)) {
    console.log('✅ 更新群成员列表:', groupUserList.length, '人');
    chatStore.setGroupUsers(props.groupId, groupUserList);
  }
};

// 监听“自己”的头像变化（Pinia 中的 userInfo）以同步到当前群成员列表
watch(
  () => chatStore.userInfo?.userHeadUrl,
  (newUrl, oldUrl) => {
    const selfId = chatStore.userInfo?.id;
    if (newUrl && selfId && newUrl !== oldUrl) {
      handleAvatarUpdated(null, { userId: selfId, userHeadUrl: newUrl });
    }
  }
);

onMounted(() => {
  try { 
    ipcRenderer.on('user-avatar-updated', handleAvatarUpdated);
    ipcRenderer.on('updateGroupUserInfo', handleGroupUserInfoUpdated);
  } catch (_) {}
  if (props.visible && (!chatStore.groupUsersByGroupId?.[String(props.groupId)] || chatStore.groupUsersByGroupId[String(props.groupId)].length === 0)) {
    getGroupMembers()
  }
})

onUnmounted(() => {
  try { 
    ipcRenderer.removeListener('user-avatar-updated', handleAvatarUpdated);
    ipcRenderer.removeListener('updateGroupUserInfo', handleGroupUserInfoUpdated);
  } catch (_) {}
})
</script>

<style scoped lang="less">
.group-user-list {
  width: 100%;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;

  .group-user-header {
    background: #fff;
    border-bottom: 1px solid #e5e5e5;
    flex-shrink: 0;
    
    .header-nav {
      display: flex;
      align-items: center;
      padding: 0px 0px 8px 0px;
      font-family: PingFang SC;
      font-weight: 500;
      font-size: 14px;
      color: #000000;
      cursor: pointer;
      
      .back-btn {
        padding: 6px 0px 6px 6px;
        color: #333;
        
        &:hover {
          background-color: rgba(0, 0, 0, 0.05);
        }
      }
    }
  }

  .search-bar {
    padding: 20px 18px 10px;
    flex-shrink: 0;
    // background: #f8f9fa;
    

  }

  .scrollable-content {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
   
  }

  /* 自定义滚动条样式 */
  .scrollable-content::-webkit-scrollbar {
    width: 8px;
  }

  .scrollable-content::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }

  .scrollable-content::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
  }

  .scrollable-content::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
  }

  .member-section {
    .section-header {
      background: #f0f0f0;
      padding: 6px 12px;
      font-size: 13px;
      color: #666;
      font-weight: 500;
    }

    .member-item {
      display: flex;
      align-items: center;
      padding: 8px 12px;
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: #f8f9fa;
      }

      .member-avatar {
        margin-right: 8px;
        flex-shrink: 0;
        
        :deep(.avatar-image) {
          width: 36px;
          height: 36px;
          border-radius: 12px;
        }
      }

      .member-info {
        flex: 1;
        min-width: 0;
        
        :deep(.auth-container) {
          max-width: 95%;
          overflow: hidden;
          
          .nickname {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            max-width: 100%;
          }
        }
      }
    }

    .load-more-tip {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      color: #7f7f7f;
      font-size: 13px;
      border-top: 1px solid #f0f0f0;
    }
  }
}
</style>
