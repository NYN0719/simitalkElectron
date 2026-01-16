<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import useI18nPath from '@/hook/useI18n';
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;

const peers = ref([]);
const selfInfo = ref({});
const selectedPeerId = ref('');
const busy = ref(false);
const message = ref('');
const incomingList = ref([]);
const incomingPrompting = ref(false);
const sendProgress = ref(null);
const receiveProgressMap = ref({});
const deviceName = ref('');
const editingName = ref('');
const savingName = ref(false);

const refreshPeers = async () => {
  const res = await ipcRenderer.invoke('localsend-list-peers');
  peers.value = res?.peers || [];
};

const initLocalSend = async () => {
  try {
    const res = await ipcRenderer.invoke('localsend-init');
    selfInfo.value = res;
    deviceName.value = res?.name || '';
    editingName.value = res?.name || '';
    peers.value = res?.peers || [];
  } catch (err) {
    console.error('localsend-init failed', err);
    message.value = getI18nPath('networkTips') || '局域网快传初始化失败';
  }
};

const handleSelectFile = async (event) => {
  try {
    if (!selectedPeerId.value) {
      message.value = '请选择目标设备';
      return;
    }
    const file = event.target.files?.[0];
    if (!file || !file.path) {
      message.value = '未选择文件';
      return;
    }
    busy.value = true;
    message.value = '发送中...';
    await ipcRenderer.invoke('localsend-send-file', {
      peerId: selectedPeerId.value,
      filePath: file.path,
    });
    message.value = '发送完成';
  } catch (err) {
    console.error('localsend-send-file error', err);
    message.value = '发送失败';
  } finally {
    busy.value = false;
    event.target.value = '';
  }
};

const handleIncoming = (payload) => {
  incomingList.value.unshift({
    id: payload?.id,
    name: payload?.name,
    size: payload?.size,
    path: payload?.path,
    ts: Date.now(),
  });
};

const openInFolder = async (item) => {
  if (!item?.path) return;
  try {
    await ipcRenderer.invoke('localsend-open-path', { path: item.path });
  } catch (err) {
    console.error('localsend open path error', err);
  }
};

const handleIncomingRequest = async (payload) => {
  if (!payload?.id) return;
  incomingPrompting.value = true;
  try {
    const humanSize = payload.size ? `${payload.size} bytes` : '未知大小';
    const confirmMsg = `是否接受来自 ${payload.remote || '未知来源'} 的文件\n${payload.name} (${humanSize})？`;
    const accept = window.confirm(confirmMsg);
    await ipcRenderer.invoke('localsend-accept', { id: payload.id, accept });
  } catch (err) {
    console.error('localsend accept prompt error', err);
    await ipcRenderer.invoke('localsend-accept', { id: payload.id, accept: false });
  } finally {
    incomingPrompting.value = false;
  }
};

const handleSaveName = async () => {
  const next = editingName.value?.trim();
  if (!next) {
    message.value = '设备名称不能为空';
    return;
  }
  savingName.value = true;
  try {
    const res = await ipcRenderer.invoke('localsend-set-name', { name: next });
    deviceName.value = res?.name || next;
    editingName.value = deviceName.value;
    message.value = '设备名称已更新';
  } catch (err) {
    console.error('localsend set name error', err);
    message.value = '设备名称更新失败';
  } finally {
    savingName.value = false;
  }
};

const handleProgress = (payload = {}) => {
  if (payload.direction === 'send') {
    sendProgress.value = payload;
    if (payload.done) {
      message.value = '发送完成';
      setTimeout(() => {
        sendProgress.value = null;
      }, 1200);
    } else {
      message.value = `发送中 ${payload.name} ${(payload.transferred || 0)}/${payload.size || 0}`;
    }
  }
  if (payload.direction === 'receive' && payload.id) {
    receiveProgressMap.value = {
      ...receiveProgressMap.value,
      [payload.id]: payload,
    };
  }
};

onMounted(() => {
  initLocalSend();
  ipcRenderer.on('localsend-peers', (_, list) => {
    peers.value = list || [];
  });
  ipcRenderer.on('localsend-incoming', (_, payload) => handleIncoming(payload));
  ipcRenderer.on('localsend-incoming-request', (_, payload) => handleIncomingRequest(payload));
  ipcRenderer.on('localsend-progress', (_, payload) => handleProgress(payload));
});

onBeforeUnmount(() => {
  ipcRenderer.removeAllListeners('localsend-peers');
  ipcRenderer.removeAllListeners('localsend-incoming');
  ipcRenderer.removeAllListeners('localsend-incoming-request');
  ipcRenderer.removeAllListeners('localsend-progress');
});
</script>

<template>
  <div class="localsend-wrap">
    <header class="ls-header">
      <!-- <div>
        <h2>LocalSend</h2>
        <p class="sub">基于 Bonjour/mDNS 发现 + HTTP 直连传输</p>
      </div> -->
      <button class="refresh" @click="refreshPeers">刷新设备</button>
    </header>

    <section class="name-row">
      <div class="section-title">本机设备名称</div>
      <div class="name-editor">
        <input
          v-model="editingName"
          class="name-input"
          :disabled="savingName"
          placeholder="请输入设备名称"
          @keyup.enter="handleSaveName"
        />
        <button class="save" :disabled="savingName" @click="handleSaveName">保存</button>
      </div>
      <div class="tip">当前名称：{{ deviceName || '未设置' }}</div>
    </section>

    <section class="ls-body">
      <div class="ls-peers">
        <div class="section-title">发现的设备</div>
        <div v-if="peers.length === 0" class="empty">未发现同局域网设备，请确认对方已打开 LocalSend</div>
        <ul>
          <li
            v-for="peer in peers"
            :key="peer.id"
            :class="{ active: peer.id === selectedPeerId }"
            @click="selectedPeerId = peer.id"
          >
            <div class="peer-name">{{ peer.name || peer.host || peer.address }}</div>
            <div class="peer-desc">{{ peer.address }} : {{ peer.port }}</div>
          </li>
        </ul>
      </div>

      <div class="ls-actions">
        <div class="section-title">发送文件</div>
        <div class="file-row">
          <label class="file-label" :class="{ disabled: busy }">
            <input type="file" :disabled="busy" @change="handleSelectFile" />
            <span>{{ busy ? '发送中...' : '选择文件并发送' }}</span>
          </label>
          <div class="tip">当前实例端口：{{ selfInfo.port || '...' }}</div>
        </div>
        <div class="status">{{ message }}</div>
        <div v-if="sendProgress" class="progress-row">
          <div class="progress-title">发送进度</div>
          <div class="progress-text">
            {{ sendProgress.name }}
            <span>
              {{ Math.min(sendProgress.transferred || 0, sendProgress.size || 0) }} / {{ sendProgress.size || 0 }} bytes
              ({{ sendProgress.size ? Math.floor(((sendProgress.transferred || 0) / sendProgress.size) * 100) : 0 }}%)
            </span>
          </div>
          <div class="bar">
            <div
              class="bar-inner"
              :style="{ width: (sendProgress.size ? Math.min(100, Math.floor(((sendProgress.transferred || 0) / sendProgress.size) * 100)) : 0) + '%' }"
            ></div>
          </div>
        </div>
        <div class="incoming">
          <div class="section-title">接收记录</div>
          <div v-if="incomingList.length === 0" class="empty">暂无接收</div>
          <ul>
            <li v-for="item in incomingList" :key="item.ts" @click="openInFolder(item)">
              <div class="peer-name">{{ item.name }}</div>
              <div class="peer-desc">{{ (item.size || 0) }} bytes → {{ item.path }}</div>
              <div v-if="receiveProgressMap[item.id]" class="progress-row small">
                <div class="progress-text">
                  <span>
                    {{ Math.min(receiveProgressMap[item.id].transferred || 0, receiveProgressMap[item.id].size || 0) }} /
                    {{ receiveProgressMap[item.id].size || 0 }} bytes
                    ({{ receiveProgressMap[item.id].size
                      ? Math.floor(((receiveProgressMap[item.id].transferred || 0) / receiveProgressMap[item.id].size) * 100)
                      : 0 }}%)
                  </span>
                </div>
                <div class="bar">
                  <div
                    class="bar-inner"
                    :style="{ width: (receiveProgressMap[item.id].size
                      ? Math.min(100, Math.floor(((receiveProgressMap[item.id].transferred || 0) / receiveProgressMap[item.id].size) * 100))
                      : 0) + '%' }"
                  ></div>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped lang="less">
.localsend-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px 24px;
  background: #f7f7f7;
  color: #1d1d1f;
  height: 100%;
  box-sizing: border-box;
}

.ls-header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 20px;

  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
  }

  .sub {
    margin: 4px 0 0;
    color: #666;
    font-size: 13px;
  }

  .refresh {
    border: none;
    background: #3988ff;
    color: #fff;
    border-radius: 8px;
    padding: 8px 14px;
    cursor: pointer;
  }
}

.ls-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  height: 100%;
}

.name-row {
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.name-editor {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 8px 0 4px;
}

.name-input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  font-size: 14px;
}

.save {
  border: none;
  background: #3988ff;
  color: #fff;
  border-radius: 8px;
  padding: 8px 14px;
  cursor: pointer;
}

.section-title {
  font-weight: 600;
  margin-bottom: 8px;
}

.ls-peers {
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  height: 100%;
}

.ls-peers ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}

.ls-peers li {
  padding: 10px;
  border: 1px solid #e5e5e5;
  border-radius: 10px;
  cursor: pointer;
}

.ls-peers li.active {
  border-color: #3988ff;
  background: #f0f6ff;
}

.peer-name {
  font-weight: 600;
  color: #222;
}

.peer-desc {
  color: #666;
  font-size: 12px;
}

.ls-actions {
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

.file-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px dashed #3988ff;
  border-radius: 10px;
  padding: 10px 12px;
  color: #3988ff;
  cursor: pointer;
  background: #f7fbff;

  &.disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  input {
    display: none;
  }
}

.tip {
  font-size: 12px;
  color: #666;
}

.status {
  min-height: 18px;
  font-size: 13px;
  color: #444;
}

.incoming ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 200px;
  overflow-y: auto;
}

.incoming li {
  padding: 8px;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
}

.empty {
  color: #888;
  font-size: 13px;
}

.progress-row {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;

  &.small {
    margin-top: 4px;
  }
}

.progress-title {
  font-weight: 600;
  font-size: 13px;
}

.progress-text {
  font-size: 12px;
  color: #444;
  display: flex;
  justify-content: space-between;
}

.bar {
  height: 6px;
  background: #edf1f7;
  border-radius: 6px;
  overflow: hidden;
}

.bar-inner {
  height: 100%;
  background: linear-gradient(90deg, #3988ff, #60c2ff);
  width: 0;
  transition: width 0.15s ease-out;
}

@media (max-width: 900px) {
  .ls-body {
    grid-template-columns: 1fr;
  }
}
</style>
