<template>
  <transition name="fade">
    <div v-if="modelValue" class="toast-window">
      <div class="toast-top">
        <img src="@/assets/images/toast-icon.png" class="toast-icon">
        <div class="toast-message">请下载 App 参与互动</div>
      </div>
      <div class="toast-bottom">

      </div>
    </div>

  </transition>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: Boolean,
  message: {
    type: String,
    default: ''
  },
  duration: {
    type: Number,
    default: 1500
  }
})

const visible = ref(props.modelValue)
let timer = null

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      visible.value = false
      emit('update:modelValue', false)
    }, props.duration)
  }
})

const emit = defineEmits(['update:modelValue'])

defineExpose({
  show(msg, duration = 1500) {
    emit('update:modelValue', true)
    visible.value = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      visible.value = false
      emit('update:modelValue', false)
    }, duration)
  }
})
</script>

<style scoped>
.toast-mask {
  position: fixed;
  left: 0; right: 0; top: 0; bottom: 0;
  background: rgba(0,0,0,0.01);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.toast-content {
  background: rgba(0,0,0,0.8);
  color: #fff;
  border-radius: 12px;
  padding: 18px 32px;
  font-size: 16px;
  font-family: "PingFang SC";
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
