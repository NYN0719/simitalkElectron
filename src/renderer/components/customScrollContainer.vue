<!--
  自定义滚动条容器组件
  使用方式:
  
  <CustomScrollContainer :height="500" :thumb-color="'rgba(0, 0, 0, 0.3)'">
    <div>内容...</div>
  </CustomScrollContainer>
-->

<template>
  <div 
    ref="containerRef" 
    class="custom-scroll-container"
    :style="{ height: computedHeight }"
  >
    <slot></slot>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { CustomScrollbar } from '@/utils/customScrollbar'

const props = defineProps({
  // 容器高度
  height: {
    type: [String, Number],
    default: '100%'
  },
  // 滑块最小高度
  minThumbHeight: {
    type: Number,
    default: 20
  },
  // 滑块宽度
  thumbWidth: {
    type: Number,
    default: 6
  },
  // 滑块颜色
  thumbColor: {
    type: String,
    default: 'transparent'
  },
  // 滑块 hover 颜色
  thumbHoverColor: {
    type: String,
    default: 'rgba(0, 0, 0, 0.4)'
  },
  // 轨道颜色
  trackColor: {
    type: String,
    default: 'rgba(0, 0, 0, 0.05)'
  },
  // 圆角
  borderRadius: {
    type: Number,
    default: 3
  },
  // 是否自动隐藏
  autoHide: {
    type: Boolean,
    default: true
  },
  // hover 显示延迟
  hoverShowDelay: {
    type: Number,
    default: 200
  }
})

const emit = defineEmits(['scroll', 'scrollToTop', 'scrollToBottom'])

const containerRef = ref(null)
let scrollbarInstance = null

const computedHeight = computed(() => {
  if (typeof props.height === 'number') {
    return `${props.height}px`
  }
  return props.height
})

onMounted(() => {
  if (containerRef.value) {
    const options = {
      minThumbHeight: props.minThumbHeight,
      thumbWidth: props.thumbWidth,
      thumbColor: props.thumbColor,
      thumbHoverColor: props.thumbHoverColor,
      trackColor: props.trackColor,
      borderRadius: props.borderRadius,
      autoHide: props.autoHide,
      hoverShowDelay: props.hoverShowDelay
    }

    scrollbarInstance = new CustomScrollbar(containerRef.value, options)

    // 监听滚动事件
    const scrollContent = scrollbarInstance.getScrollContainer()
    if (scrollContent) {
      scrollContent.addEventListener('scroll', onScroll)
    }
  }
})

onUnmounted(() => {
  if (scrollbarInstance) {
    const scrollContent = scrollbarInstance.getScrollContainer()
    if (scrollContent) {
      scrollContent.removeEventListener('scroll', onScroll)
    }
    scrollbarInstance.destroy()
  }
})

// 监听配置变化
watch(() => [
  props.thumbColor,
  props.thumbHoverColor,
  props.trackColor,
  props.thumbWidth
], () => {
  if (scrollbarInstance) {
    // 重新初始化（可优化为只更新样式）
    scrollbarInstance.destroy()
    setTimeout(() => {
      if (containerRef.value) {
        const options = {
          minThumbHeight: props.minThumbHeight,
          thumbWidth: props.thumbWidth,
          thumbColor: props.thumbColor,
          thumbHoverColor: props.thumbHoverColor,
          trackColor: props.trackColor,
          borderRadius: props.borderRadius,
          autoHide: props.autoHide,
          hoverShowDelay: props.hoverShowDelay
        }
        scrollbarInstance = new CustomScrollbar(containerRef.value, options)
      }
    }, 0)
  }
})

const onScroll = (e) => {
  const target = e.target
  emit('scroll', {
    scrollTop: target.scrollTop,
    scrollHeight: target.scrollHeight,
    clientHeight: target.clientHeight,
    isAtTop: target.scrollTop === 0,
    isAtBottom: target.scrollTop + target.clientHeight >= target.scrollHeight - 1
  })

  // 触发特定事件
  if (target.scrollTop === 0) {
    emit('scrollToTop')
  }
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - 1) {
    emit('scrollToBottom')
  }
}

// 暴露方法给父组件
const scrollTo = (top, behavior = 'smooth') => {
  scrollbarInstance?.scrollTo(top, behavior)
}

const scrollToTop = (behavior = 'smooth') => {
  scrollbarInstance?.scrollToTop(behavior)
}

const scrollToBottom = (behavior = 'smooth') => {
  scrollbarInstance?.scrollToBottom(behavior)
}

const updateSize = () => {
  scrollbarInstance?.updateThumbSize()
}

const getScrollContainer = () => {
  return scrollbarInstance?.getScrollContainer()
}

defineExpose({
  scrollTo,
  scrollToTop,
  scrollToBottom,
  updateSize,
  getScrollContainer
})
</script>

<style scoped>
.custom-scroll-container {
  width: 100%;
  position: relative;
}
</style>
