<template>
  <el-dialog
    v-model="dialogVisible"
    :close-on-click-modal="closeOnOverlay"
    :show-close="false"
    :lock-scroll="false"
    width="60%"
    align-center
    class="confirm-dialog"
    @close="handleCancel"
  >
    <div class="dialog-message">
      {{ message }}
    </div>
    <template #footer>
      <div class="dialog-buttons">
        <el-button class="cancel-btn" @click="handleCancel">
          {{ cancelText }}
        </el-button>
        <el-button class="confirm-btn" type="primary" @click="handleConfirm">
          {{ confirmText }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, watch, onUnmounted } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  message: {
    type: String,
    default: ''
  },
  confirmText: {
    type: String,
    default: '确定'
  },
  cancelText: {
    type: String,
    default: '取消'
  },
  closeOnOverlay: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:visible', 'confirm', 'cancel'])

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// 禁止/恢复背景滚动
const toggleBodyScroll = (disable) => {
  if (disable) {
    // 记录当前滚动位置
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollTop}px`
    document.body.style.width = '100%'
    document.body.style.overflow = 'hidden'
  } else {
    // 恢复滚动位置
    const scrollTop = Math.abs(parseInt(document.body.style.top || '0'))
    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.width = ''
    document.body.style.overflow = ''
    window.scrollTo(0, scrollTop)
  }
}

// 监听对话框显示状态
watch(() => props.visible, (newVal) => {
  toggleBodyScroll(newVal)
},{
    immediate:true
})

// 组件卸载时恢复滚动
onUnmounted(() => {
  toggleBodyScroll(false)
})

const handleConfirm = () => {
  emit('confirm')
  emit('update:visible', false)
}

const handleCancel = () => {
  emit('cancel')
  emit('update:visible', false)
}

</script>

<style scoped>
.dialog-message {
  text-align: center;
  color: #333;
  font-size: 16px;
  line-height: 1.5;
  font-weight: 400;
  padding: 20px 0;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dialog-buttons {
  display: flex;
  gap: 20px;
  justify-content: center;
}

.cancel-btn,
.confirm-btn {
  flex: 1;
  padding: 14px 20px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 25px;
  min-height: 50px;
}

.cancel-btn {
  color: #333;
  background-color: #E5E5E5;
  border: none;
}

.cancel-btn:hover {
  background-color: #D0D0D0;
  border: none;
}

.cancel-btn:active {
  background-color: #C0C0C0;
}

.confirm-btn {
  color: #fff;
  background-color: #4A90E2;
  border: none;
}

.confirm-btn:hover {
  background-color: #3A80D2;
  border: none;
}

.confirm-btn:active {
  background-color: #2A70C2;
}

</style>
<style>
.confirm-dialog {
  border-radius: 20px !important;
  /* 最大500px 60% */
  width: 70% !important;
  max-width: 500px !important;
}
</style>