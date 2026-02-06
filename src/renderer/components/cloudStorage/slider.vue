<template>
  <div class="cloud-storage-slider">
    <!-- 云盘标题 -->
    <div class="slider-header">
      <div class="header-content" @click="toggleExpand">
        <img src="@/assets/images/cloudStorage/cloud-icon.png" alt="cloud" class="cloud-icon">
        <span class="header-title">{{ getI18nPath('title') }}</span>
        <img 
          :src="arrowRight" 
          alt="arrow" 
          class="arrow-icon"
          :class="{ 'expanded': isExpanded }"
        >
      </div>
    </div>

    <!-- 菜单项列表 -->
    <transition name="slide">
      <div v-show="isExpanded" class="menu-list">
        <div
          v-for="item in menuItems"
          :key="item.type"
          :class="['menu-item', { 'active': activeType === item.type }]"
          @click="handleMenuClick(item.type)"
        >
          <div class="menu-content">
            <span class="menu-text">{{ getI18nPath(item.labelKey) }}</span>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import useI18nPath from '@/hook/useI18n'
import arrowRight from '@/assets/images/icon_arrow.png'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.slider')

// Props
const props = defineProps({
  defaultActive: {
    type: String,
    default: ''
  },
  defaultExpanded: {
    type: Boolean,
    default: true
  }
})

// Emits
const emit = defineEmits(['menu-click'])

// 响应式数据
const isExpanded = ref(props.defaultExpanded)
const activeType = ref(props.defaultActive)
// 菜单项配置
const menuItems = [
  { type: 'personal', labelKey: 'personalSpace',spaceType: 1 },
  { type: 'shared', labelKey: 'sharedSpace',spaceType: 3 },
  { type: 'hidden', labelKey: 'hiddenSpace',spaceType: 2 }
]

// 切换展开/收起
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

// 处理菜单点击
const handleMenuClick = (type) => {
  activeType.value = type
  emit('menu-click', spaceType.value)
}
const spaceType = computed(() => {
  const currentItem = menuItems.find(item => item.type === activeType.value)
  return currentItem ? currentItem.spaceType : null
})
const setActiveTypeBySpaceType = (spaceType) => {
  const type = menuItems.find(item => item.spaceType === spaceType)?.type || ''
  activeType.value = type
}
// 暴露方法给父组件
defineExpose({
  activeType,
  isExpanded,
  spaceType,
  setActiveType: (type) => {
    activeType.value = type
  },
  setActiveTypeBySpaceType
})
</script>

<style lang="less" scoped>
.cloud-storage-slider {
  width: 100%;
  user-select: none;
  border-top: 1px solid #e8e8e8;
  .slider-header {
    padding: 0;

    .header-content {
      display: flex;
      align-items: center;
      padding: 16px 20px;
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: #f5f5f5;
      }

      .cloud-icon {
        width: 18px;
        margin-right: 8px;
      }

      .header-title {
        flex: 1;
        font-size: 14px;
        color: #000;
      }

      .arrow-icon {
        width: 16px;
        height: 16px;
        transition: transform 0.3s ease;

        &.expanded {
          transform: rotate(90deg);
        }
      }
    }
  }

  .menu-list {
    overflow: hidden;

    .menu-item {
      padding: 18px 16px 18px 44px;
      cursor: pointer;
      transition: all 0.2s;
      position: relative;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        background-color: transparent;
        transition: background-color 0.2s;
      }

      &:hover {
        background-color: #f5f5f5;
      }

      &.active {
        background-color: #DEDEDE;

        .menu-text {
          color: #000;
        }
      }

      .menu-content {
        display: flex;
        align-items: center;

        .menu-text {
          font-size: 14px;
          color: #000;
          transition: color 0.2s;
        }
      }
    }
  }

  // 展开/收起动画
  .slide-enter-active,
  .slide-leave-active {
    transition: all 0.3s ease;
    max-height: 200px;
  }

  .slide-enter-from,
  .slide-leave-to {
    max-height: 0;
    opacity: 0;
  }
}
</style>
