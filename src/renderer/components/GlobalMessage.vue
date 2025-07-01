<template>
  <transition name="fade">
    <div v-if="visible" class="global-message" :style="messageStyle">
      <div class="message-content">
        {{ text }}
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, computed } from 'vue';

const visible = ref(false);
const text = ref('');
const duration = ref(3000);
let timer = null;

const messageStyle = computed(() => ({
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)'
}));

const show = (message, options = {}) => {
  text.value = message;
  duration.value = options.duration || 3000;
  visible.value = true;

  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    hide();
  }, duration.value);
};

const hide = () => {
  visible.value = false;
};

defineExpose({
  show,
  hide
});
</script>

<style scoped lang="less">
.global-message {
  position: fixed;
  z-index: 9999;
  padding: 10px 20px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: calc(var(--global-font-size) * 0.875);
  pointer-events: none;

  .message-content {
    text-align: center;
    word-break: break-all;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>