<template>
  <div class="session-title" >
    <div
      class="session-title__system"
      v-if="session.thirdID === 'system'"
    >
      <div class="session-title__name" @click="$emit('show-more')">
        {{ session.sessionName || '...' }}
        <img
          v-if="systemNoticeConfig?.iconUrl"
          class="session-title__system-icon"
          :src="systemNoticeConfig.iconUrl"
          alt=""
        />
      </div>
      <div class="session-title__system-info" v-if="systemNoticeConfig?.info">
        {{ systemNoticeConfig.info }}
      </div>
    </div>
    <div class="session-title__regular" v-else >
      <authBadge
        :nickname="session.sessionName || '...'"
        :userId="session.thirdType === 0 ? session.thirdID : null"
        :groupId="session.thirdType === 1 ? session.thirdID : null"
        :type="session.thirdType === 0 ? 'user' : 'group'"
        :afterText="
          session.thirdType === 1 &&
          nowGroup?.groupCurrenPersonNum > 0 &&
          groupDetail?.groupType
            ? `(${nowGroup.groupCurrenPersonNum})`
            : null
        "
        :showAuthText="true"
        class="session-title__name"
        @click="$emit('show-more')"
      />
      <div class="session-title__actions">
        <!-- 查看历史按钮 -->
        <img
          v-if="session.thirdType != 2"
          src="@/assets/images/chat.png"
          alt=""
          class="session-title__history"
          :style="{ marginTop: !isMac ? '10px' : '0px' }"
          @click="openHistory"
          title="查看历史"
        />
        <img
          v-if="session.thirdType != 2"
          src="@/assets/images/icon_more.png"
          alt=""
          class="session-title__more"
          :style="{ marginTop: !isMac ? '10px' : '0px' }"
          @click="$emit('show-more')"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import authBadge from '@/components/authBadge.vue';

const { ipcRenderer } = window.electron;

const props = defineProps({
  session: {
    type: Object,
    default: () => ({}),
  },
  nowGroup: {
    type: Object,
    default: () => ({}),
  },
  groupDetail: {
    type: Object,
    default: () => ({}),
  },
  systemNoticeConfig: {
    type: Object,
    default: () => ({}),
  },
  isMac: {
    type: Boolean,
    default: true,
  },
});

// 打开聊天历史记录
const openHistory = async () => {
  // 打开聊天记录；同一会话且窗口已前台时不再刷新
  const status = await ipcRenderer.invoke('history-window-status');
  if (status?.open && status.sessionId === props.session.thirdID) {
    if (!status.focused) {
      ipcRenderer.send('focus-history-window');
    }
    return;
  }

  ipcRenderer.send("open-history-window", {
    sessionId: props.session.thirdID,
    thirdType: props.session.thirdType,
  });
};
</script>

<style scoped lang="less">
.session-title {
  display: flex;
  align-items: center;
  gap: 6px;
  user-select: none;
  width: 99%;
  flex: 1;
  min-width: 0;
  -webkit-app-region: drag;
  box-sizing: border-box;
}

.session-title__regular {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  justify-content: space-between;
}

.session-title__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.session-title__system {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.session-title__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 16px;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.session-title__system-icon {
  width: 18px;
  height: 18px;
}

.session-title__system-info {
  font-size: 12px;
  color: #8d8d8d;
}

.session-title__history {
  width: 28px;
  height: 28px;
  cursor: pointer;
  -webkit-app-region: no-drag;
  opacity: 0.7;
  transition: opacity 0.2s;
  
  &:hover {
    opacity: 1;
  }
}

.session-title__more {
  width: 26px;
  height: 26px;
  cursor: pointer;
  -webkit-app-region: no-drag;
}
</style>
