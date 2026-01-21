<template>
  <teleport to="body">
    <div 
      v-if="visible" 
      class="media-context-menu"
      :style="{ left: position.x + 'px', top: position.y + 'px' }"
      @contextmenu.prevent
    >
      <div class="context-menu-list">
        <!-- 复制（仅图片） -->
        <div 
          v-if="isImage" 
          class="context-menu-item" 
          @click="handleCopy"
        >
          <span>{{ getI18nPath('copy') }}</span>
        </div>
        
        <!-- 转发 -->
        <div 
          v-if="showForward" 
          class="context-menu-item" 
          @click="handleForward"
        >
          <span>{{ getI18nPath('forward') }}</span>
        </div>
        
        <!-- 另存为 -->
        <div 
          class="context-menu-item" 
          @click="handleSaveAs"
        >
          <span>{{ getI18nPath('saveAs') }}</span>
        </div>
        
        <!-- 收藏 -->
        <div 
          v-if="showCollect" 
          class="context-menu-item" 
          @click="handleCollect"
        >
          <span>{{ getI18nPath('collect') }}</span>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import useI18nPath from '@/hook/useI18n';
import { PREVIEW_MODULE, PREVIEW_SOURCE } from '@/constants/index';

const { getI18nPath } = useI18nPath('message.renderer.views.MediaPreview');

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  position: {
    type: Object,
    default: () => ({ x: 0, y: 0 })
  },
  mediaType: {
    type: String,
    default: 'image'
  },
  moduleName: {
    type: String,
    default: ''
  },
  source: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['close', 'copy', 'forward', 'saveAs', 'collect']);

const isImage = computed(() => props.mediaType === 'image');

const showForward = computed(() => {
  return props.source !== PREVIEW_SOURCE.SYSTEM_NOTICE;
});

const showCollect = computed(() => {
  return props.moduleName !== PREVIEW_MODULE.COLLECT && 
         props.moduleName !== 'preview' &&
         props.source !== PREVIEW_SOURCE.SYSTEM_NOTICE;
});

const handleCopy = () => {
  emit('copy');
  emit('close');
};

const handleForward = () => {
  emit('forward');
  emit('close');
};

const handleSaveAs = () => {
  emit('saveAs');
  emit('close');
};

const handleCollect = () => {
  emit('collect');
  emit('close');
};

const handleClickOutside = (e) => {
  if (props.visible) {
    emit('close');
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('contextmenu', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('contextmenu', handleClickOutside);
});
watch(() => props.visible, (newVal) => {
    console.log("contextMenuVisible changed:", newVal);
  if (newVal) {
    // 右键菜单显示时，添加事件监听
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('contextmenu', handleClickOutside);
  } else {
    // 右键菜单隐藏时，移除事件监听
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('contextmenu', handleClickOutside);
  }
});
</script>

<style scoped lang="less">
.media-context-menu {
  position: fixed;
  z-index: 99999;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  min-width: 160px;
  user-select: none;

  .context-menu-list {
    .context-menu-item {
      padding: 10px 16px;
      cursor: pointer;
      transition: background-color 0.2s;
      font-size: 14px;
      color: #333;

      &:hover {
        background-color: #f5f5f5;
      }

      &:active {
        background-color: #e8e8e8;
      }

      span {
        display: block;
      }
    }
  }
}
</style>
