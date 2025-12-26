<template>
  <div class="tab-content">
    <div class="setting-group">
      <!-- 合并的通知设置项 -->
      <div class="setting-item combined-setting">
        <!-- 通知显示消息详情 - 在上方，仅在 macOS 显示 -->
        <div v-if="isMacOS" class="setting-row">
          <div class="setting-info">
            <span class="setting-label">
              {{ getI18nPath("notificationDetail") }}
            </span>
            <span class="setting-desc">
              {{ getI18nPath("notificationDetailDesc") }}
            </span>
          </div>
          <el-select
            v-model="notificationDetail"
            @change="handleDetailChange"
            class="setting-control notification-select"
            placeholder="选择通知详情级别"
          >
            <el-option
              :label="getI18nPath('notificationDetailOption1')"
              :value="1"
            />
            <el-option
              :label="getI18nPath('notificationDetailOption2')"
              :value="2"
            />
            <el-option
              :label="getI18nPath('notificationDetailOption3')"
              :value="3"
            />
          </el-select>
        </div>
        
        <!-- 分隔线，仅在 macOS 显示 -->
        <div v-if="isMacOS" class="setting-divider"></div>
        
        <!-- 新消息提示音 - 在下方 -->
        <div class="setting-row">
          <div class="setting-info">
            <span class="setting-label">
              {{ getI18nPath("newMsgVoice") }}
            </span>
            <span class="setting-desc">
              {{ getI18nPath("newMsgVoiceDesc") }}
            </span>
          </div>
          <el-switch
            v-model="notificationSound"
            @change="handleSoundChange"
            class="setting-control"
          />
        </div>
      </div>
      
      <!-- 消息横幅设置项，仅在 macOS 显示 -->
      <div v-if="isMacOS" class="setting-item">
        <div class="setting-info">
          <span class="setting-label">
            {{ getI18nPath("msgBanner") }}
          </span>
          <span class="setting-desc">
            {{ getI18nPath("msgBannerDesc") }}
          </span>
        </div>
        <button
          @click="openSystemNotificationSettings"
          class="setting-control system-settings-btn"
        >
          {{ getI18nPath("goToSystemSettings") }}
        </button>
      </div>
    </div>
    <!-- 订阅通知 -->
    <div v-if="false" class="setting-group subscription-setting">
      <!-- 订阅通知父开关 -->
      <div class="setting-item subscription-parent">
        <div class="setting-info">
          <span class="setting-label">
            {{ getI18nPath("subscriptionNotification") }}
          </span>
          <span class="setting-desc">
            {{ getI18nPath("subscriptionNotificationDesc") }}
          </span>
        </div>
        <el-switch
          v-model="subscriptionEnabled"
          @change="handleSubscriptionChange"
          class="setting-control"
        />
      </div>
      <div class="subscription-setting-divider"></div>
      <!-- 子开关容器 -->
      <div class="subscription-children">
        <!-- 评论通知子开关 -->
        <div class="setting-item child-setting-item">
          <div class="setting-info">
            <span class="setting-label">
              {{ getI18nPath("commentNotification") }}
            </span>
            <span class="setting-desc">
              {{ getI18nPath("commentNotificationDesc") }}
            </span>
          </div>
          <el-switch
            v-model="commentNotification"
            @change="handleCommentNotificationChange"
            class="setting-control"
          />
        </div>

        <!-- 点赞通知子开关 -->
        <div class="setting-item child-setting-item">
          <div class="setting-info">
            <span class="setting-label">
              {{ getI18nPath("likeNotification") }}
            </span>
            <span class="setting-desc">
              {{ getI18nPath("likeNotificationDesc") }}
            </span>
          </div>
          <el-switch
            v-model="likeNotification"
            @change="handleLikeNotificationChange"
            class="setting-control"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { getState, setState } from "@/store";
import useI18nPath from "@/hook/useI18n";
import { useAsyncData } from "@/api";

const { getI18nPath } = useI18nPath('message.renderer.views.SetupWindow');
const notificationSound = ref(false);
const notificationDetail = ref(1);

// 订阅通知相关状态
const subscriptionEnabled = ref(false);
const commentNotification = ref(false);
const likeNotification = ref(false);

// 检查是否为 macOS
const isMacOS = computed(() => {
  try {
    // 尝试使用 process.platform
    if (typeof process !== 'undefined' && process.platform) {
      return process.platform === 'darwin';
    }
    
    // 如果 process 不可用，使用 Electron API
    if (window.electron && window.electron.process) {
      return window.electron.process.platform === 'darwin';
    }
    
    // 如果都不可用，使用 navigator.platform 作为备选
    return navigator.platform.toLowerCase().includes('mac');
  } catch (error) {
    console.warn('无法检测平台信息，默认显示所有设置项:', error);
    return true; // 默认显示所有设置项
  }
});

// 处理声音开关
const handleSoundChange = async (value) => {
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.notificationSound = value ? 0 : 1;
  setState(newGlobal, "state");
};

// 打开系统通知设置
const openSystemNotificationSettings = () => {
  const { ipcRenderer } = window.electron;
  ipcRenderer.send('open-system-notification-settings');
};

// 处理通知详情开关
const handleDetailChange = async (value) => {
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.notificationDetail = value;
  setState(newGlobal, "state");
};

// 获取声音设置
const getSoundSetting = async () => {
  const sound = await getState("state");
  // 0 代表开启声音，1 代表关闭声音
  notificationSound.value = sound.notificationSound == 0 ? true : false;
};



// 获取通知详情设置
const getDetailSetting = async () => {
  const state = await getState("state");
  // 默认设置为仅显示「你收到了一条消息」（枚举值1）
  notificationDetail.value = state.notificationDetail !== undefined ? state.notificationDetail : 1;
};

// 处理订阅通知父开关
const handleSubscriptionChange = async (value) => {
  const params = { flag: value ? 1 : 0 };
  await useAsyncData('setMasterSwitch', params);
  getSubscriptionSettings();
};

// 处理评论通知开关
const handleCommentNotificationChange = async (value) => {
  const params = { flag: value ? 1 : 0 };
  await useAsyncData('setCommentNotice', params);
  getSubscriptionSettings();
};

// 处理点赞通知开关
const handleLikeNotificationChange = async (value) => {
  const params = { flag: value ? 1 : 0 };
  await useAsyncData('setLikeNotice', params);
  getSubscriptionSettings();
};

// 获取订阅通知设置
const getSubscriptionSettings = async () => {
  const res = await useAsyncData('getUserConfig', {});
  if (res && res.resultCode=='200') {
    const noticeConfig = res.content.data;
    subscriptionEnabled.value = noticeConfig.masterSwitch == 1 ? true : false;
    commentNotification.value = noticeConfig.commentNoticeSwitch == 1 ? true : false;
    likeNotification.value = noticeConfig.likeNoticeSwitch == 1 ? true : false;
  }
};

// 初始化所有设置
const initSettings = async () => {
  await Promise.all([
    getSoundSetting(),
    getDetailSetting(),
    // getSubscriptionSettings()
  ]);
};

onMounted(() => {
  initSettings();
});
</script>

<style scoped lang="less">
.tab-content {
  padding: 20px;
}

.setting-group {
  margin-bottom: 20px;

  .setting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: all 0.2s;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }

    &:last-child {
      margin-bottom: 0;
    }

    // 合并设置项的特殊样式
    &.combined-setting {
      flex-direction: column;
      align-items: stretch;
      padding: 0;

      .setting-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px;
      }

      .setting-divider {
        height: 1px;
        background: #e8e8e8;
        margin: 0 20px;
      }
    }

    .setting-info {
      flex: 1;
      margin-right: 16px;

      .setting-label {
        display: block;
        font-size: 14px;
        font-weight: 500;
        color: #000;
        margin-bottom: 4px;
      }

      .setting-desc {
        display: block;
        font-size: 12px;
        color: #999;
        line-height: 1.4;
      }
    }

    .setting-control {
      flex-shrink: 0;
    }

    // 通知详情下拉框样式
    .notification-select {
      width: 150px;
      
      :deep(.el-input__wrapper) {
        border-radius: 8px;
        border: 1px solid #e1e1e1;
        transition: all 0.2s;
        
        &:hover {
          border-color: #c0c4cc;
        }
      }
      
      :deep(.el-input__inner) {
        font-size: 13px;
        color: #333;
      }
    }

    // 系统设置按钮样式
    .system-settings-btn {
      padding: 8px 16px;
      font-size: 13px;
      border-radius: 6px;
      border: none;
      background-color: #f5f5f5;
      color: #000;
      cursor: pointer;
      transition: all 0.2s;
      font-weight: 500;
    }

    
  }
}

// 订阅通知区域样式
.subscription-setting {
  margin-bottom: 20px;
  margin-top: 20px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  position: relative;
  overflow: hidden;
  &:hover{
     box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
  .setting-item {
    box-shadow: none;
    &:hover {
      box-shadow: none;
    }
  }
  .child-setting-item {
    padding: 12px 20px;
    margin-bottom: 0;
  }
  .subscription-parent {
    box-shadow: none;
    margin-bottom: 0;
    padding: 20px 20px 12px;
  }
  .subscription-setting-divider{
    height: 1px;
    background: #e8e8e8;
    margin: 4px auto;
    width: calc(100% - 40px);
  }
  .subscription-children {
    margin-bottom: 10px;
  }
}
</style>