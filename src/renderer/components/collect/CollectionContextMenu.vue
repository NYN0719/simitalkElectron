<template>
  <div
    v-if="visible"
    class="context-menu"
    :style="{ left: position.x + 'px', top: position.y + 'px' }"
    @click.stop
  >
    <!-- 打开选项：只在 editor 模式显示 -->
    <div v-if="source === 'editor'" class="menu-item" @click="handleOpen">
      <span>{{ getI18nPath('open') }}</span>
    </div>
    <!-- 以下选项：只在非 editor 模式显示 -->
    <template v-if="source !== 'editor'">
      <div class="menu-item" @click="handleForward">
        <span>{{ getI18nPath('forward') }}</span>
      </div>
      <div class="menu-item" @click="handleMultiSelect">
        <span>{{ getI18nPath('multiSelect') }}</span>
      </div>
      <div class="menu-item delete" @click="handleDelete">
        <span>{{ getI18nPath('delete') }}</span>
      </div>
    </template>
  </div>
  
  <!-- 遮罩层，点击关闭菜单 -->
  <div
    v-if="visible"
    class="context-menu-overlay"
    @click="handleClose"
    @contextmenu.prevent="handleClose"
  ></div>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { ElMessageBox } from 'element-plus'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  item: {
    type: Object,
    default: null
  },
  source: {
    type: String,
    default: 'collect'
  }
})

const emit = defineEmits(['delete', 'forward', 'close', 'multiSelect', 'open'])

// 菜单显示状态和位置
const visible = ref(false)
const position = reactive({ x: 0, y: 0 })

// 显示菜单
const show = async (event, item) => {
  event.preventDefault()
  event.stopPropagation()
  
  // 计算菜单位置
  const { clientX, clientY } = event
  const menuWidth = 120
  const menuHeight = 80
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight
  
  // 防止菜单超出屏幕边界
  position.x = clientX + menuWidth > windowWidth ? clientX - menuWidth : clientX
  position.y = clientY + menuHeight > windowHeight ? clientY - menuHeight : clientY
  
  visible.value = true
  
  await nextTick()
}

// 隐藏菜单
const hide = () => {
  visible.value = false
  position.x = 0
  position.y = 0
}

// 处理打开
const handleOpen = () => {
  emit('open', props.item)
  hide()
}

// 处理转发
const handleForward = () => {
  emit('forward', props.item)
  hide()
}

// 处理多选
const handleMultiSelect = () => {
  emit('multiSelect', props.item)
  hide()
}

// 处理删除
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      getI18nPath('deleteTips'),
      {
        confirmButtonText: getI18nPath('delete'),
        cancelButtonText: getI18nPath('cancel'),
        type: 'warning',
      }
    )
    
    emit('delete', props.item)
    hide()
  } catch {
    // 用户取消删除
    hide()
  }
}

// 关闭菜单
const handleClose = () => {
  emit('close')
  hide()
}

// 暴露方法给父组件
defineExpose({
  show,
  hide
})
</script>

<style lang="less" scoped>
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  background: transparent;
}

.context-menu {
  position: fixed;
  z-index: 1000;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border: 1px solid #e4e7ed;
  padding: 6px 0;
  min-width: 140px;
  user-select: none;
  
  .menu-item {
    display: flex;
    align-items: center;
    padding: 10px 16px;
    cursor: pointer;
    font-size: 14px;
    color: #333333;
    transition: all 0.2s ease;
    position: relative;
    
    &:hover {
      background-color: #f5f7fa;
    }
    
    span {
      flex: 1;
      font-weight: 400;
    }
    
    &:first-child {
      border-radius: 8px 8px 0 0;
    }
    
    &:last-child {
      border-radius: 0 0 8px 8px;
    }
    
    &:only-child {
      border-radius: 8px;
    }
  }
}

// 添加动画效果
.context-menu {
  animation: contextMenuFadeIn 0.15s ease-out;
}

@keyframes contextMenuFadeIn {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(-5px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
</style>