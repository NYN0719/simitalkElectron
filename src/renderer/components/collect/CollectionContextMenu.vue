<template>
  <div
    v-if="visible"
    class="context-menu"
    :style="{ left: position.x + 'px', top: position.y + 'px' }"
    @click.stop
  >
    <div class="menu-item" @click="handleForward">
      <el-icon><Share /></el-icon>
      <span>转发</span>
    </div>
    <div class="menu-item delete" @click="handleDelete">
      <el-icon><Delete /></el-icon>
      <span>删除</span>
    </div>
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
import { Share, Delete } from '@element-plus/icons-vue'
import { ElMessageBox, ElMessage } from 'element-plus'

const props = defineProps({
  item: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['delete', 'forward', 'close'])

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

// 处理转发
const handleForward = () => {
  emit('forward', props.item)
  hide()
}

// 处理删除
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条收藏吗？删除后无法恢复。',
      '删除确认',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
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
    
    &.delete {
      color: #f56c6c;
      
      &:hover {
        background-color: #fef0f0;
        color: #f56c6c;
      }
    }
    
    .el-icon {
      margin-right: 10px;
      font-size: 16px;
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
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