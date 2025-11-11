<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

// 滚动按钮显示状态
const showScrollButtons = ref(false)
const showTopButton = ref(false)
const showDownButton = ref(false)

// 监听滚动显示/隐藏按钮
const handleScrollButtonsVisibility = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
  const docHeight = document.documentElement.scrollHeight
  
  // TOP按钮：滚动超过60px时显示
  showTopButton.value = scrollTop > 60
  
  // 向下按钮：在页面顶部显示，距离底部100px时隐藏
  showDownButton.value = scrollTop + windowHeight < docHeight - 100
  
  // 只有当至少有一个按钮需要显示时才显示按钮组
  showScrollButtons.value = showTopButton.value || showDownButton.value
}

// 回到顶部
const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

// 向下滚动一页
const scrollDown = () => {
  const windowHeight = window.innerHeight
  const currentScroll = window.scrollY || document.documentElement.scrollTop
  window.scrollTo({
    top: currentScroll + windowHeight,
    behavior: 'smooth'
  })
}

// 节流函数
let scrollTimer = null
const throttle = (func, delay) => {
  return (...args) => {
    if (scrollTimer) return
    scrollTimer = setTimeout(() => {
      func.apply(this, args)
      scrollTimer = null
    }, delay)
  }
}

const throttledHandleScroll = throttle(handleScrollButtonsVisibility, 16)

// 组件挂载时添加滚动监听
onMounted(() => {
  window.addEventListener('scroll', throttledHandleScroll)
  // 初始化按钮状态
  handleScrollButtonsVisibility()
})

// 组件卸载时移除监听
onUnmounted(() => {
  window.removeEventListener('scroll', throttledHandleScroll)
})
</script>

<template>
  <!-- 滚动按钮 -->
  <transition name="fade">
    <div v-if="showScrollButtons" class="scroll-buttons">
      <div v-if="showTopButton" class="scroll-btn top-btn" @click="scrollToTop">
        <img src="@/assets/images/upPage.png" class="top-btn-img">
      </div>
      <div v-if="showDownButton" class="scroll-btn down-btn" @click="scrollDown">
        <img src="@/assets/images/nextPage.png" class="top-btn-img">
      </div>
    </div>
  </transition>
</template>

<style scoped>
/* 滚动按钮样式 */
.scroll-buttons {
  position: fixed;
  right: 20px;
  bottom: 50px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 999;
}

.scroll-btn {
  width: 40px;
  height: 40px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #3D8AF5;
  box-shadow: 0px 4px 12.3px rgba(0, 0, 0, 0.25);
  transition: all 0.3s ease;
}

.scroll-btn:active {
  transform: scale(0.95);
}

.top-btn-img {
  width: 24px;
  height: 24px;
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
