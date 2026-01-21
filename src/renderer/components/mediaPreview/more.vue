<template>
  <div class="media-preview-more" >
    <el-dropdown trigger="click" @visible-change="handleVisibleChange" placement="bottom-end">
      <div class="nav-item" :data-title="getI18nPath('more')">
        <el-icon><MoreFilled /></el-icon>
      </div>
      <template #dropdown>
        <el-dropdown-menu class="media-more-menu">
          <el-dropdown-item class="with-border-bottom" @click="openInSystem" v-if="showOpenInSystem">
            <span>{{ getI18nPath('openInSystem') }}</span>
          </el-dropdown-item>
          <el-dropdown-item @click="copyFile" v-if="showCopy">
            <span>{{ getI18nPath('copy') }}</span>
          </el-dropdown-item>
          <el-dropdown-item class="with-border-bottom" @click="locateToChat" v-if="showLocate">
            <span>{{ getI18nPath('locateToChat') }}</span>
          </el-dropdown-item>
          <el-dropdown-item @click="handleForward" v-if="showForward">
            <span>{{ getI18nPath('forward') }}</span>
          </el-dropdown-item>
          <el-dropdown-item @click="collectMessage" v-if="showCollect">
            <span>{{ getI18nPath('collect') }}</span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
    
    <!-- 转发弹窗 -->
    <ForwardSession 
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
      :forwardType="forwardType"
      :sessionListData="sessionListData"
      @submitForwardComplete="handleForwardComplete"
    />
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { MoreFilled } from '@element-plus/icons-vue';
import useI18nPath from '@/hook/useI18n';
import { PREVIEW_MODULE, PREVIEW_SOURCE } from '@/constants/index';
import { createMessage } from '@/common/plugins/globalMessage';
import ForwardSession from '@/components/forwardSession.vue';
import {
  openFileInSystem,
  copyFileToClipboard,
  locateToChatPosition,
  forwardMediaMessage,
  collectMediaMessage,
  isImageType
} from '@/utils/mediaPreviewUtils';
const { ipcRenderer } = window.electron;

const { getI18nPath } = useI18nPath('message.renderer.views.MediaPreview');

// 转发相关状态
const forwardSessionShow = ref(false);
const forwardMsgList = ref([]);
const forwardType = ref('');

const props = defineProps({
  moduleName: {
    type: String,
    default: ''
  },
  currentMedia: {
    type: Object,
    default: () => ({})
  },
  source: {
    type: String,
    default: ''
  },
});

const emit = defineEmits(['visibleChange']);

// 根据模块和来源判断显示哪些菜单项
const showOpenInSystem = computed(() => {
  // 所有模块都支持系统默认方式打开
  return true;
});

const showCopy = computed(() => {
  // 只有图片支持复制
  return isImageType(props.currentMedia);
});

const showLocate = computed(() => {
  // 只有聊天模块显示定位选项，系统公告不显示
  return props.moduleName === PREVIEW_MODULE.CHAT && 
         props.source !== PREVIEW_SOURCE.SYSTEM_NOTICE;
});

const showForward = computed(() => {
  // 收藏和预览模块不显示转发，系统公告不显示
  return props.source !== PREVIEW_SOURCE.SYSTEM_NOTICE;
});

const showCollect = computed(() => {
  // 收藏和预览模块不显示收藏，系统公告不显示
  return props.moduleName !== PREVIEW_MODULE.COLLECT && 
         props.moduleName !== 'preview' &&
         props.source !== PREVIEW_SOURCE.SYSTEM_NOTICE;
});

// 使用系统默认方式打开
const openInSystem = () => {
  openFileInSystem(props.currentMedia, getI18nPath, createMessage);
};

// 复制文件
const copyFile = () => {
  copyFileToClipboard(props.currentMedia, getI18nPath, createMessage);
};

// 定位到聊天位置
const locateToChat = () => {
  locateToChatPosition(props.currentMedia, getI18nPath, createMessage);
};

// 转发消息
const handleForward = () => {
  const forwardConfig = forwardMediaMessage(props.currentMedia, getI18nPath, createMessage);
  if (forwardConfig) {
    forwardMsgList.value = forwardConfig.forwardMsgList;
    forwardType.value = forwardConfig.forwardType;
    forwardSessionShow.value = true;
  }
};

// 转发完成回调
const handleForwardComplete = () => {
  forwardSessionShow.value = false;
  createMessage(getI18nPath('forwardSuccess'));
};

// 收藏消息
const collectMessage = () => {
  collectMediaMessage(props.currentMedia, getI18nPath, createMessage);
};

const handleVisibleChange = (visible) => {
  emit('visibleChange', visible);
};
// 获取主渲染进程的 pinia 数据
const getMainPiniaData = (dataPath) => {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    ipcRenderer.once(`main-pinia-data-response-${requestId}`, (event, data) => {
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve(data.result);
      }
    });
    ipcRenderer.send("get-main-pinia-data", { dataPath, requestId });
  });
};
const sessionListData = ref([]);
onMounted(async () => {
  const sessionList = await getMainPiniaData('sessionList');
  sessionListData.value = sessionList;
})
</script>

<style scoped lang="less">
.media-preview-more {
  .nav-item {
    position: relative;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    padding: 4px;
    cursor: pointer;
    -webkit-app-region: no-drag;
    
    :deep(.el-icon) {
      font-size: 18px;
      color: #666;
      transition: all 0.2s;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      
      &:hover {
        background: rgb(213, 213, 213);
      }
    }
  }
  
  .nav-item::after {
    content: attr(data-title);
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    padding: 6px 8px;
    border-radius: 6px;
    white-space: nowrap;
    font-size: 12px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.06s ease, transform 0.06s ease;
    transform-origin: center top;
    z-index: 9999;
  }
  
  .nav-item:hover::after {
    opacity: 1;
    transform: translateX(-50%);
  }
}

.media-more-menu{
 :global(.with-border-bottom) {
      border-bottom: 1px solid #e9e9e9;
    }
}
</style>
