<template>
  <Transition name="toast-fade">
    <div v-if="visible" class="toast-container">
      <div class="toast-message">{{ message }}</div>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue'

const visible = ref(false)
const message = ref('')

const show = (msg, duration = 2000) => {
  message.value = msg
  visible.value = true

  setTimeout(() => {
    visible.value = false
  }, duration)
}

defineExpose({
  show
})
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.7);
  max-width: 80%;
  min-width: 120px;
  text-align: center;
}

.toast-message {
  font-size: 15px;
  color: #fff;
  word-break: break-word;
  line-height: 1.5;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: all 0.3s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.9);
}
</style>
