<template>
  <transition name="session-menu-fade">
    <ul
      v-if="menuVisible"
      ref="menuRef"
      class="sessionMenu"
      :style="ulStyle"
      @click.stop
    >
      <li v-for="item in menuItems" :key="item.key" :class="{ danger: item.danger, divider: item.isDivider }"  @click="handleItemClick(item)">
        {{ item.label }}
      </li>
    </ul>
  </transition>
  <Teleport to="body">
    <div v-if="deleteDialog.visible" class="session-delete-overlay" @click.self="cancelDelete">
    <div class="session-delete-dialog" @click.stop>
      <div class="session-delete-dialog__body">
        <div class="session-delete-title">{{ deleteDialog.title }}</div>
        <div class="session-delete-desc">{{ deleteDialog.desc }}</div>
      </div>
      <div class="session-delete-dialog__footer">
        <button type="button" class="session-delete-btn cancel" @click.stop="cancelDelete">{{ getI18nPath('cancel') }}</button>
        <button type="button" class="session-delete-btn confirm" @click.stop="confirmDelete">{{ getI18nPath('confirm') }}</button>
      </div>
    </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted, nextTick, reactive } from 'vue';
import { updateSessionStatus } from '@/api/session';
import { updateSessionTable, deleteSessionHistory, deleteSessionGroud } from '@/common/utils/ipcRendererEvents';
import { useChatStore } from '@/store/pinia';
import { setUserState, getUserState } from '@/store/userStore';
import useI18nPath from '@/hook/useI18n';

const { ipcRenderer } = window.electron;
const chatStore = useChatStore();
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  contextItem: Object,
  contextPosition: { x: Number, y: Number },
});

const emit = defineEmits(['hide']);

const detail = ref(null);
const menuRef = ref(null);
const menuVisible = ref(false);

const ulStyle = computed(() => ({
  top: `${props.contextPosition?.y || 0}px`,
  left: `${props.contextPosition?.x || 0}px`,
}));

const normalizeDetail = (data = {}) => {
  const clone = { ...data };
  clone.isTop = Number(clone.isTop || 0);
  clone.disturbSetting = Number(clone.disturbSetting || 0);
  clone.unreadNum = Number(clone.unreadNum || 0);
  clone.thirdType = Number(clone.thirdType || 0);
  return clone;
};

const loadDetail = async () => {
  if (!props.contextItem) {
    detail.value = null;
    menuVisible.value = false;
    return;
  }
  let merged = normalizeDetail(props.contextItem);
  try {
    const res = await ipcRenderer.invoke('getSessionByThirIdFromTable', {
      thirdID: props.contextItem.thirdID,
    });
    if (Array.isArray(res) && res[0]) {
      merged = normalizeDetail({ ...merged, ...res[0] });
    }
  } catch (err) {
    console.error('load session detail failed:', err);
  }
  detail.value = merged;
  menuVisible.value = true;
  await nextTick();
  adjustPosition();
};

watch(
  () => props.contextItem,
  () => {
    loadDetail();
  },
  { immediate: true }
);

const adjustPosition = () => {
  if (!menuRef.value) return;
  const rect = menuRef.value.getBoundingClientRect();
  const padding = 8;
  let x = props.contextPosition?.x || 0;
  let y = props.contextPosition?.y || 0;
  x = Math.min(Math.max(padding, x), Math.max(padding, window.innerWidth - rect.width - padding));
  y = Math.min(Math.max(padding, y), Math.max(padding, window.innerHeight - rect.height - padding));
  menuRef.value.style.left = `${x}px`;
  menuRef.value.style.top = `${y}px`;
};

const handleClickOutside = (event) => {
  if (!menuVisible.value) return;
  if (menuRef.value && menuRef.value.contains(event.target)) return;
  menuVisible.value = false;
  emit('hide');
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('contextmenu', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('contextmenu', handleClickOutside);
});

const patchSession = (patch) => {
  if (!detail.value) return;
  detail.value = { ...detail.value, ...patch };
  const target = chatStore.sessionList.find(
    (s) => String(s.thirdID) === String(detail.value.thirdID) && Number(s.thirdType) === Number(detail.value.thirdType)
  );
  if (target) Object.assign(target, patch);
  if (
    chatStore.nowSession &&
    String(chatStore.nowSession.thirdID) === String(detail.value.thirdID) &&
    Number(chatStore.nowSession.thirdType) === Number(detail.value.thirdType)
  ) {
    chatStore.setNowSession({ ...chatStore.nowSession, ...patch });
  }
};

const updateUserReadTime = async (timestamp) => {
  if (!detail.value) return;
  const key = String(detail.value.thirdID);
  const sessionListMap = (await getUserState('sessionListMap')) || {};
  sessionListMap[key] = {
    ...(sessionListMap[key] || {}),
    thirdID: detail.value.thirdID,
    thirdType: detail.value.thirdType,
    userLastReadTime: timestamp,
  };
  await setUserState('sessionListMap', sessionListMap);
};

const toggleTop = () => {
  if (!detail.value) return;
  const next = detail.value.isTop === 1 ? 0 : 1;
  const payload = { ...detail.value };
  ipcRenderer.send('changeSessionStatus', payload, { isTop: next });
  updateSessionStatus(payload, { isTop: next });
  patchSession({ isTop: next });
  emit('hide');
};

const toggleDisturb = () => {
  if (!detail.value) return;
  const next = detail.value.disturbSetting === 1 ? 0 : 1;
  const payload = { ...detail.value };
  ipcRenderer.send('changeSessionStatus', payload, { disturbSetting: next });
  updateSessionStatus(payload, { disturbSetting: next });
  patchSession({ disturbSetting: next });
  emit('hide');
};

const markRead = async () => {
  if (!detail.value) return;
  const { thirdID, thirdType } = detail.value;
  ipcRenderer.send('clearSessionMsgUnreadStatus', { thirdID, thirdType, clearSessionCount: true });
  updateSessionTable({ thirdID, unreadNum: 0 });
  await updateUserReadTime(Date.now());
  chatStore.clearUnreadInfo(thirdID);
  patchSession({ unreadNum: 0 });
  emit('hide');
};

const markUnread = async () => {
  if (!detail.value) return;
  const { thirdID } = detail.value;
  
  // 开启静默模式，避免触发提示音
  chatStore.silentUpdateUnread = true;
  
  updateSessionTable({ thirdID, unreadNum: 1 });
  await updateUserReadTime(0);
  patchSession({ unreadNum: 1 });
  
  // 重置静默模式
  setTimeout(() => {
    chatStore.silentUpdateUnread = false;
  }, 100);
  
  emit('hide');
};

const hideSession = () => {
  if (!detail.value) return;
  const payload = { thirdID: detail.value.thirdID, thirdType: detail.value.thirdType };
  deleteSessionGroud(payload);
  chatStore.delSessionDraft(payload);
  
  // 只有点击会话和当前会话一致，才清除主渲染进程当前选中会话
  if (
    chatStore.nowSession &&
    String(chatStore.nowSession.thirdID) === String(detail.value.thirdID) &&
    Number(chatStore.nowSession.thirdType) === Number(detail.value.thirdType)
  ) {
    // 清除主渲染进程当前选中会话
    ipcRenderer.send("messageToMain", {
      type: "clear-selected-session",
    });
  }
  
  // 如果该会话有独立窗口打开，关闭独立窗口
  ipcRenderer.send("close-chat-window", {
    thirdID: detail.value.thirdID,
    thirdType: detail.value.thirdType,
  });
  
  emit('hide');
};

const deleteDialog = reactive({ visible: false, title: '', desc: '', payload: null });

const openDeleteDialog = () => {
  if (!detail.value) return;
  const name = detail.value.sessionName || '';
  const isGroup = Number(detail.value.thirdType) === 1;
  deleteDialog.title = isGroup
    ? getI18nPath('deleteSessionGroup', { sessionName: `"${name}"` })
    : getI18nPath('deleteSessionFriend', { sessionName: `"${name}"` });
  deleteDialog.desc = getI18nPath('deleteSessionDesc');
  deleteDialog.payload = { ...detail.value };
  deleteDialog.visible = true;
  menuVisible.value = false;
};

const confirmDelete = () => {
  if (!deleteDialog.payload) {
    deleteDialog.visible = false;
    menuVisible.value = false;
    emit('hide');
    return;
  }
  const payload = { ...deleteDialog.payload };
  deleteSessionHistory(payload);
  deleteSessionGroud(payload);
  chatStore.delSessionDraft({ thirdID: payload.thirdID, thirdType: payload.thirdType });
  deleteDialog.visible = false;
  menuVisible.value = false;
  emit('hide');
};

const cancelDelete = () => {
  deleteDialog.visible = false;
  menuVisible.value = false;
  emit('hide');
};

const openInNewWindow = () => {
  if (!detail.value) return;
  const { thirdID, thirdType, sessionName, sessionPic } = detail.value;
  ipcRenderer.send('open-chat-window', {
    thirdID,
    thirdType,
    sessionName,
    sessionPic,
  });
  // 只有点击会话和当前会话一致，才清除主渲染进程当前选中会话
  if (
    chatStore.nowSession &&
    String(chatStore.nowSession.thirdID) === String(thirdID) &&
    Number(chatStore.nowSession.thirdType) === Number(thirdType)
  ) {
    ipcRenderer.send("messageToMain", {
      type: "clear-selected-session",
    });
  }
  emit('hide');
};

const menuItems = computed(() => {
  const d = detail.value;
  if (!d) return [];
  if (d.thirdType === 2) return [];
  return [
    {
      key: 'pin',
      label: d.isTop === 1 ? getI18nPath('cancelPinChat') : getI18nPath('pinChat'),
      action: toggleTop,
    },
    {
      key: 'read',
      label: d.unreadNum > 0 ? getI18nPath('markAsRead') : getI18nPath('markAsUnread'),
      action: d.unreadNum > 0 ? markRead : markUnread,
    },
    {
      key: 'disturb',
      label: d.disturbSetting === 1 ? getI18nPath('cancelMsgRemind') : getI18nPath('msgRemind'),
      action: toggleDisturb,
      isDivider: true,
    },
    {
      key: 'new-window',
      label: getI18nPath('openChatInNewWindow'),
      action: openInNewWindow,
    },
    { key: 'hide', label: getI18nPath('hideSession'), action: hideSession,isDivider: true },
    { key: 'delete', label: getI18nPath('deleteSession'), action: openDeleteDialog, danger: true },
  ];
});

const handleItemClick = (item) => {
  if (item?.action) item.action();
};
</script>

<style scoped lang="less">
.sessionMenu {
  background: #ffffff;
  min-width: 100px;
  padding: 6px;
  border-radius: 8px;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2222;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border: 1px solid #ededed;
  user-select: none;
  .divider{
    border-bottom: 1px solid #ebebeb;
  }
}

.sessionMenu li {
  line-height: 20px;
  padding: 8px 6px;
  cursor: pointer;
  color: #1a1a1a;
  font-size: 14px;
  border-radius: 4px;
}

.sessionMenu li:hover {
  background: #3d8af5;
  color: #ffffff;
}

.sessionMenu li.danger {
  color: #ff4d4f;
}

.sessionMenu li.danger:hover {
  background: #ff4d4f;
  color: #ffffff;
}

.session-delete-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  app-region: no-drag;
}

.session-delete-dialog {
  width: 320px;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
  background: #ffffff;
  overflow: hidden;
  padding: 22px 20px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  app-region: no-drag;
}

.session-delete-title {
  font-size: 17px;
  color: #111;
  font-weight: 700;
  line-height: 26px;
  text-align: center;
}

.session-delete-desc {
  margin-top: 4px;
  font-size: 14px;
  color: #8d8d8d;
  line-height: 22px;
  text-align: center;
}

.session-delete-dialog__footer {
  width: 100%;
  padding: 8px 2px 0;
  display: flex;
  justify-content: center;
  gap: 16px;
  background: transparent;
}

.session-delete-btn {
  min-width: 100px;
  height: 36px;
  border: 1px solid #f0f0f0;
  background: #f3f3f3;
  cursor: pointer;
  border-radius: 3px;
}

.session-delete-btn.cancel {
  color: #1a1a1a;
}

.session-delete-btn.confirm {
  color: #ff5f5f;
  border-color: #f3f3f3;
}

.session-delete-btn:hover {
  background: #ededed;
  border-color: #e6e6e6;
}


.session-menu-fade-enter-active,
.session-menu-fade-leave-active {
  transition: opacity 0.12s ease;
}

.session-menu-fade-enter-from,
.session-menu-fade-leave-to {
  opacity: 0;
}
</style>