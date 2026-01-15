<template>
  <div class="community-list">
    <header class="community-list__header">
      <div class="community-list__title">{{ getI18nPath("title") }}</div>
    </header>

    <div class="community-list__scroll">
      <div
        v-for="item in list"
        :key="item.id"
        class="community-item"
        @click="handleSelect(item)"
      >
        <div class="community-item__header">
          <div class="community-item__avatar">
            <img v-if="item.headUrl" :src="item.headUrl" alt="avatar" />
          </div>
          <div class="community-item__content">
              <div class="community-item__name" :style="getOfficialNameStyle(item)">
                {{ item.name }}
                <span
                  v-if="item.officialMark === 1"
                  class="community-item__badge"
                  :style="getOfficialBadgeStyle(item)"
                >
                  <img
                    v-if="getOfficialIcon(item)"
                    :src="getOfficialIcon(item)"
                    alt="official"
                  />
                </span>
              </div>
              <div class="community-item__member">
                <div class="avater-container" :style="{width: (item.userHeadUrlList.length * 20) + 'px'}">
                  <img :src="url"  v-for="(url,index) in item.userHeadUrlList" :style="{left: (index * 14) + 'px'}" :key="url" alt="">
                </div>
                {{ item.currentNum || 0 }} {{ getI18nPath("memberCountSuffix") }}
              </div>
          </div>
        </div>
        <div class="community-item__desc">{{ item.introduction }}</div>
      </div>
    </div>

    <!-- 申请原因对话框 -->
    <div v-if="showDialog" class="community-dialog-mask">
      <div class="community-dialog">
        <div class="community-dialog__header">
          <div class="community-dialog__avatar">
            <img v-if="selectedItem && selectedItem.headUrl" :src="selectedItem.headUrl" alt="avatar" />
          </div>
          <div class="community-dialog__info">
            <div class="community-dialog__name" :style="getOfficialNameStyle(selectedItem)">
              {{ selectedItem && selectedItem.name }}
              <span
                v-if="selectedItem && selectedItem.officialMark === 1"
                class="community-item__badge"
                :style="getOfficialBadgeStyle(selectedItem)"
              >
                <img
                  v-if="getOfficialIcon(selectedItem)"
                  :src="getOfficialIcon(selectedItem)"
                  alt="official"
                />
              </span>
            </div>
            <div class="community-dialog__member">
              <div class="avater-container" :style="{width: (selectedItem.userHeadUrlList.length * 18) + 'px'}">
                  <img :src="url"  v-for="(url,index) in selectedItem.userHeadUrlList" :style="{left: (index * 14) + 'px',width: '18px',height: '18px',borderRadius: '50%',objectFit: 'cover',background: '#fff',border: '1px solid #fff'}" :key="url" alt="">
              </div>
              {{ (selectedItem && selectedItem.currentNum) || 0 }} {{ getI18nPath("memberCountSuffix") }}
            </div>
          </div>
          
        </div>
        <div class="community-dialog__brief">
          <span class="label">{{ getI18nPath("communityIntroPrefix") }}</span>
          <span>{{ selectedItem && selectedItem.introduction }}</span>
        </div>
        <div class="community-dialog__reason-label">{{ getI18nPath("applyReasonLabel") }}</div>
        <el-input
          type="textarea"
          v-model="applyReason"
          class="community-dialog__textarea"
          :rows="4"
          :maxrows="6"
          :placeholder="getI18nPath('applyReasonPlaceholder')"
        ></el-input>
        <div v-if="reasonError" class="community-dialog__error">{{ reasonError }}</div>

        <div class="community-dialog__tip">
          <el-icon size="20" color="#3d8af5">
            <InfoFilled></InfoFilled>
          </el-icon>
          {{ getI18nPath("bindTip") }}
        </div>

        <div class="community-dialog__footer">
          <button class="community-dialog__btn community-dialog__btn-cancel" @click="handleDialogCancel">
            {{ getI18nPath("cancel") }}
          </button>
          <button
            class="community-dialog__btn community-dialog__btn-confirm"
            :disabled="submitting"
            @click="handleDialogConfirm"
          >
            {{ getI18nPath("submit") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useAsyncData } from "@/api";
import { getState } from "@/store";
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const title = getI18nPath("title");

const list = ref([]);
const loading = ref(false);
const showDialog = ref(false);
const selectedItem = ref(null);
const applyReason = ref("");
const reasonError = ref("");
const submitting = ref(false);

const fetchList = async () => {
  loading.value = true;
  const global = await getState();
  const params = {
    userId: global.userInfo.id,
    page: 1,
    size: 999,
  };
  try {
    const res = await useAsyncData("getJoinCommunity", params);
    if (res && res.resultCode == 200) {
      list.value = res?.content?.data?.list || [];
    }
  } catch (e) {
    console.error("getJoinCommunity error", e);
  } finally {
    loading.value = false;
  }
};

const getOfficialInfo = (item) => {
  if (!item || !item.officialMarkInfo) return null;
  try {
    const info =
      typeof item.officialMarkInfo === "string"
        ? JSON.parse(item.officialMarkInfo)
        : item.officialMarkInfo;
    return info || null;
  } catch (e) {
    console.error("parse officialMarkInfo error", e, item.officialMarkInfo);
    return null;
  }
};

const getOfficialNameStyle = (item) => {
  if (!item || item.officialMark !== 1) return {};
  const info = getOfficialInfo(item);
  const color = info && info.color ? info.color : "#3D8AF5";
  return { color };
};

const getOfficialIcon = (item) => {
  const info = getOfficialInfo(item);
  return info && info.iconUrl ? info.iconUrl : "";
};

const getOfficialBadgeStyle = (item) => {
  const info = getOfficialInfo(item);
  const color = info && info.color ? info.color : "#3D8AF5";
  return {
    borderColor: color,
    backgroundColor: "rgba(61, 138, 245, 0.06)",
  };
};

const handleSelect = (item) => {
  selectedItem.value = item;
  applyReason.value = "";
  reasonError.value = "";
  showDialog.value = true;
};

const handleDialogCancel = () => {
  showDialog.value = false;
  selectedItem.value = null;
  applyReason.value = "";
  reasonError.value = "";
};

const handleDialogConfirm = () => {
  if (submitting.value) return;
  const reason = (applyReason.value || "").trim();

  if (!reason) {
    reasonError.value = getI18nPath("applyReasonRequired");
    return;
  }
  reasonError.value = "";
  const item = selectedItem.value;
  if (!item) return;
  const ipc = window.electron && window.electron.ipcRenderer;
  if (!ipc) {
    return;
  }
  submitting.value = true;
  const payload = {
    communityId: item.id,
    communityName: item.name,
    reason: reason.replace(/\n/g, " "),
  };
  ipc.send("community-selected-from-window", payload);
  ipc.send("close-community-select-window");
  submitting.value = false;
};

onMounted(() => {
  fetchList();
});
</script>

<style lang="less" scoped>
.community-list {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f6f7;
}

.community-list__header {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  background-color: #ffffff;
  border-bottom: 1px solid #e5e6e7;
  -webkit-app-region: drag;
}

.community-list__title {
  flex: 1;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  padding-left: 4px;
}

.community-list__scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px 12px 12px;
}

.community-item {
  padding: 12px;
  background-color: #ffffff;
  border-radius: 10px;
  margin-bottom: 8px;
}

.community-item__avatar {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  background-color: #d8d8d8;
  overflow: hidden;
  margin-right: 10px;
}

.community-item__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.community-item__header {
  display: flex;
  align-items: center;
}
.community-item__content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.community-item__name {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  color: #111111;
  display: flex;
  align-items: center;
}

.community-item__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  border: none;
}

.community-item__badge img {
  width: 14px;
  height: 14px;
  display: block;
}

.community-item__member {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 6px;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  
}

.community-item__desc {
  font-size: 12px;
  color: #666666;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 10px;
}

/* 申请原因对话框样式 */
.community-dialog-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.community-dialog {
  width: 320px;
  max-width: 90vw;
  background: #ffffff;
  border-radius: 18px;
  padding: 16px 16px 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.community-dialog__header {
  display: flex;
  margin-bottom: 12px;
}

.community-dialog__avatar {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  background-color: #d8d8d8;
  overflow: hidden;
  margin-right: 10px;
}

.community-dialog__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.community-dialog__info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.community-dialog__name {
  font-size: 15px;
  font-weight: 600;
  color: #111111;
  display: flex;
  align-items: center;
}

.community-dialog__member {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 4px;
  display: flex;
  align-items: center;
}

.community-dialog__brief {
  font-size: 12px;
  color: #666666;
  margin-top: 6px;
  line-height: 1.2;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  user-select: text;
}
.community-dialog__brief .label {
  color: #111111;
  margin-right: 4px;
}

.community-dialog__reason-label {
  margin-top: 8px;
  margin-bottom: 6px;
  font-size: 13px;
  color: #111111;
}

.community-dialog__textarea {
  width: 100%;
}

.community-dialog__textarea::placeholder {
  color: #b3b3b3;
}

.community-dialog__error {
  margin-top: 4px;
  font-size: 12px;
  color: #ff4d4f;
}

.community-dialog__tip {
  display: flex;
  align-items: center;
  margin-top: 8px;
  font-size: 12px;
  color: #8c8c8c;
}

.community-dialog__footer {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}

.community-dialog__btn {
  flex: 1;
  height: 32px;
  border-radius: 16px;
  border: none;
  font-size: 14px;
  cursor: pointer;
}

.community-dialog__btn-cancel {
  margin-right: 8px;
  background-color: #f5f5f5;
  color: #333333;
}

.community-dialog__btn-confirm {
  margin-left: 8px;
  background-color: #3d8af5;
  color: #ffffff;
}

.community-dialog__btn-confirm:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.avater-container {
    display: flex;
    align-items: center;
    overflow: hidden;
    position: relative;
    height: 24px;
    min-width: 30px;
    img {
      position: absolute;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      object-fit: cover;
      background: #fff;
      border: 1px solid #fff;
    } 
}
</style>
