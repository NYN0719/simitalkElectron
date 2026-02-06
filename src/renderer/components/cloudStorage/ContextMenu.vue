<template>
  <teleport to="body">
    <!-- 右键菜单 -->
    <div 
      v-if="visible" 
      class="cloud-storage-context-menu"
      :style="menuStyle"
      @click.stop
    >
      <div v-if="props.item?.isFolder" class="menu-item" @click="handleAction('open')">
        {{ getI18nPath('open') }}
      </div>
      <div v-if="!props.item?.isFolder" class="menu-item" @click="handleAction('download')">
        {{ getI18nPath('download') }}
      </div>
      <div v-if="props.spaceType === 1 || props.spaceType === '1'" class="menu-item" @click="handleAction('authorize')">
        {{ getI18nPath('authorize') }}
      </div>
      <div v-if="props.item?.sharedOutFlag == 1" class="menu-item" @click="handleAction('cancelShare')">
        {{ getI18nPath('cancelShare') }}
      </div>
      <div class="menu-divider"></div>
      <!-- <div class="menu-item" @click="handleAction('copy')">
        {{ getI18nPath('copy') }}
      </div>
      <div class="menu-item" @click="handleAction('cut')">
        {{ getI18nPath('cut') }}
      </div> -->
      <div v-if="props.spaceType === 1||props.spaceType === 2" class="menu-item" @click="handleAction('moveTo')">
        {{ getI18nPath('moveTo') }}
      </div>
      <div v-if="props.spaceType !== 3" class="menu-item" @click="handleAction('rename')">
        {{ getI18nPath('rename') }}
      </div>
      <!-- <div class="menu-item" @click="handleAction('detail')">
        {{ getI18nPath('detail') }}
      </div> -->
      <div v-if="props.spaceType !== 3" class="menu-divider"></div>
      <div v-if="props.spaceType !== 3" class="menu-item danger" @click="handleAction('delete')">
        {{ getI18nPath('delete') }}
      </div>
    </div>

    <!-- 遮罩层 -->
    <div 
      v-if="visible" 
      class="context-menu-overlay"
      @click="close"
      @contextmenu.prevent="close"
    ></div>
  </teleport>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import useI18nPath from '@/hook/useI18n'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
  item: {
    type: Object,
    default: null
  },
  spaceType: {
    type: [String, Number],
    default: 1
  }
})

// Emits
const emit = defineEmits(['action', 'close'])

// 响应式数据
const visible = ref(false)
const position = ref({ x: 0, y: 0 })

// 菜单尺寸常量
const MENU_WIDTH = 160
const MENU_HEIGHT = 300
const PADDING = 8 // 距离边界的最小间距

// 计算菜单样式（包含边界检测）
const menuStyle = computed(() => {
  if (!visible.value) return {}
  
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight
  
  let { x, y } = position.value
  
  // 右边界检测
  if (x + MENU_WIDTH + PADDING > windowWidth) {
    x = windowWidth - MENU_WIDTH - PADDING
  }
  
  // 左边界检测
  if (x < PADDING) {
    x = PADDING
  }
  
  // 底部边界检测
  if (y + MENU_HEIGHT + PADDING > windowHeight) {
    y = windowHeight - MENU_HEIGHT - PADDING
  }
  
  // 顶部边界检测
  if (y < PADDING) {
    y = PADDING
  }
  
  return {
    left: `${x}px`,
    top: `${y}px`
  }
})

// 显示菜单
const show = async (event, item) => {
  event.preventDefault()
  event.stopPropagation()
  
  const { clientX, clientY } = event
  position.value = { x: clientX, y: clientY }
  visible.value = true
  
  await nextTick()
}

// 关闭菜单
const close = () => {
  visible.value = false
  emit('close')
}

// 处理菜单操作
const handleAction = (action) => {
  emit('action', action, props.item)
  close()
}

// 暴露方法
defineExpose({
  show,
  close
})
</script>

<style lang="less" scoped>
.cloud-storage-context-menu {
  position: fixed;
  z-index: 2000;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  padding: 8px 0;
  min-width: 160px;
  
  .menu-item {
    padding: 10px 16px;
    font-size: 14px;
    color: #333;
    cursor: pointer;
    transition: background-color 0.2s;
    user-select: none;
    
    &:hover {
      background-color: #f5f5f5;
    }
    
    &.danger {
      color: #ff4d4f;
    }
  }
  
  .menu-divider {
    height: 1px;
    background-color: #e0e0e0;
    margin: 4px 0;
  }
}

.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1999;
}
</style>
