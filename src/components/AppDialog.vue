<template>
  <transition name="fade">
    <div v-if="modelValue" class="app-dialog-mask">
      <div class="app-dialog">
        <div class="app-dialog-header">
          <img src="@/assets/images/toast-icon.png" class="app-dialog-icon" />
        </div>
        <div class="app-dialog-title">
          {{ title }}
        </div>
        <div class="app-dialog-desc">
          {{ desc }}
        </div>
        <button class="app-dialog-btn" @click="close">{{ btnText }}</button>
      </div>
    </div>
  </transition>
</template>

<script setup>
const props = defineProps({
  modelValue: Boolean,
  title: { type: String, default: 't(AppDialog.title)' },
  desc: { type: String, default: 't(AppDialog.desc)' },
  btnText: { type: String, default: 't(AppDialog.btnText)' }
})
const emit = defineEmits(['update:modelValue'])
function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.app-dialog-mask {
  position: fixed;
  left: 0; right: 0; top: 0; bottom: 0;
  background: rgba(0,0,0,0.15);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.app-dialog {
  background: #fff;
  border-radius: 20px;
  width: 380px;
  max-width: 90vw;
  box-shadow: 0 8px 32px rgba(0,0,0,0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 0 32px 0;
  overflow: hidden;
}
.app-dialog-header {
  width: 100%;
  background: #F5F8FE;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 32px 0 16px 0;
}
.app-dialog-icon {
  width: 64px;
  height: 64px;
}
.app-dialog-title {
  margin-top: 12px;
  font-size: 20px;
  font-weight: bold;
  color: #222;
  text-align: center;
}
.app-dialog-desc {
  margin: 16px 24px 0 24px;
  font-size: 15px;
  color: #666;
  text-align: center;
  line-height: 1.6;
}
.app-dialog-btn {
  margin-top: 32px;
  width: 80%;
  height: 44px;
  background: #256DFF;
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 17px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}
.app-dialog-btn:active {
  background: #1a4fbf;
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>