<template>
  <transition name="fade">
    <div v-if="visible" class="dialog-overlay" @click="handleOverlayClick">
      <transition name="scale">
        <div v-if="visible" class="dialog-container" @click.stop>
          <div class="dialog-content">
            <div class="dialog-message">
              {{ message }}
            </div>
            <div class="dialog-buttons">
              <button class="dialog-btn cancel-btn" @click="handleCancel">
                {{ cancelText }}
              </button>
              <button class="dialog-btn confirm-btn" @click="handleConfirm">
                {{ confirmText }}
              </button>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </transition>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  message: {
    type: String,
    default: '游客模式不支持此类操作，请登录后在进行操作'
  },
  confirmText: {
    type: String,
    default: '登录'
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

const handleConfirm = () => {
  emit('confirm')
  emit('update:visible', false)
}

const handleCancel = () => {
  emit('cancel')
  emit('update:visible', false)
}

const handleOverlayClick = () => {
  if (props.closeOnOverlay) {
    emit('update:visible', false)
  }
}
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.dialog-container {
  background: #fff;
  border-radius: 20px;
  width: 100%;
  max-width: 400px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.dialog-content {
  padding: 0;
}

.dialog-message {
  padding: 40px 30px 30px;
  text-align: center;
  color: #333;
  font-size: 16px;
  line-height: 1.5;
  font-weight: 400;
}

.dialog-buttons {
  display: flex;
  gap: 20px;
  padding: 20px 30px 30px;
}

.dialog-btn {
  flex: 1;
  padding: 14px 20px;
  border: none;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  outline: none;
  border-radius: 25px;
  min-height: 50px;
}

.cancel-btn {
  color: #333;
  background-color: #E5E5E5;
}

.cancel-btn:hover {
  background-color: #D0D0D0;
}

.cancel-btn:active {
  background-color: #C0C0C0;
  transform: scale(0.98);
}

.confirm-btn {
  color: #fff;
  background-color: #4A90E2;
  font-weight: 600;
}

.confirm-btn:hover {
  background-color: #3A80D2;
}

.confirm-btn:active {
  background-color: #2A70C2;
  transform: scale(0.98);
}

/* 动画效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.scale-enter-active,
.scale-leave-active {
  transition: all 0.3s ease;
}

.scale-enter-from,
.scale-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* 移动端适配 */
@media (max-width: 480px) {
  .dialog-container {
    max-width: 280px;
  }
  
  .dialog-message {
    padding: 35px 25px 25px;
    font-size: 15px;
  }
  
  .dialog-btn {
    padding: 14px 16px;
    font-size: 15px;
  }
}
</style>
