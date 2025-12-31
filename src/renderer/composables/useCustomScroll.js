/**
 * 自定义滚动条 Vue 组合式函数
 * 使用方式:
 * 
 * import { useCustomScroll } from '@/composables/useCustomScroll'
 * 
 * const { scrollRef, scrollToTop, scrollToBottom, scrollTo } = useCustomScroll({
 *   minThumbHeight: 20,
 *   thumbColor: 'rgba(0, 0, 0, 0.3)'
 * })
 * 
 * <div ref="scrollRef">内容...</div>
 */

import { ref, onMounted, onUnmounted } from 'vue'
import { CustomScrollbar } from '@/utils/customScrollbar'

export function useCustomScroll(options = {}) {
  const scrollRef = ref(null)
  let scrollbarInstance = null

  onMounted(() => {
    if (scrollRef.value) {
      scrollbarInstance = new CustomScrollbar(scrollRef.value, options)
    }
  })

  onUnmounted(() => {
    if (scrollbarInstance) {
      scrollbarInstance.destroy()
    }
  })

  // 暴露滚动方法
  const scrollTo = (top, behavior = 'smooth') => {
    scrollbarInstance?.scrollTo(top, behavior)
  }

  const scrollToTop = (behavior = 'smooth') => {
    scrollbarInstance?.scrollToTop(behavior)
  }

  const scrollToBottom = (behavior = 'smooth') => {
    scrollbarInstance?.scrollToBottom(behavior)
  }

  const getScrollContainer = () => {
    return scrollbarInstance?.getScrollContainer()
  }

  const updateSize = () => {
    scrollbarInstance?.updateThumbSize()
  }

  return {
    scrollRef,
    scrollTo,
    scrollToTop,
    scrollToBottom,
    getScrollContainer,
    updateSize
  }
}
