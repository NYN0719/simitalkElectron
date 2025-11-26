import { ref } from 'vue'

/**
 * 右键菜单复制功能
 * @param {Object} options 配置选项
 * @param {Function} options.getFullTextContent 获取完整文本内容的函数
 * @returns {Object} 返回响应式数据和方法
 */
export function useContextMenu(options = {}) {
  const showContextMenu = ref(false)
  const contextMenuPosition = ref({ x: 0, y: 0 })

  /**
   * 处理右键菜单
   * @param {Event} event 右键事件
   */
  const handleContextMenu = (event) => {
    event.preventDefault()
    contextMenuPosition.value = {
      x: event.clientX,
      y: event.clientY
    }
    showContextMenu.value = true
  }

  /**
   * 复制选中文本或全部文本
   * @param {HTMLElement} containerRef 容器元素引用（可选）
   */
  const copySelectedText = async (containerRef = null) => {
    const selection = window.getSelection()
    let textToCopy = ''
    
    if (selection && selection.toString().trim()) {
      // 有选中内容，复制选中的文本
      textToCopy = selection.toString()
    } else {
      // 无选中内容，复制所有文本内容
      if (options.getFullTextContent && typeof options.getFullTextContent === 'function') {
        // 使用自定义函数获取完整内容
        textToCopy = options.getFullTextContent()
      } else if (containerRef) {
        // 使用容器元素获取文本
        textToCopy = containerRef.innerText || containerRef.textContent || ''
      }
    }
    
    console.log('准备复制的内容:', textToCopy)
    
    if (textToCopy) {
      try {
        await navigator.clipboard.writeText(textToCopy)
        console.log('复制成功:', textToCopy)
      } catch (error) {
        console.error('现代API复制失败:', error)
        // 降级方案：使用传统的复制方法
        try {
          const textArea = document.createElement('textarea')
          textArea.value = textToCopy
          textArea.style.position = 'fixed'
          textArea.style.left = '-999999px'
          textArea.style.top = '-999999px'
          document.body.appendChild(textArea)
          textArea.focus()
          textArea.select()
          const successful = document.execCommand('copy')
          document.body.removeChild(textArea)
          if (successful) {
            console.log('降级复制成功:', textToCopy)
          } else {
            console.error('降级复制失败')
          }
        } catch (fallbackError) {
          console.error('降级复制也失败:', fallbackError)
        }
      }
    } else {
      console.warn('没有找到要复制的内容')
    }
    
    showContextMenu.value = false
  }

  /**
   * 关闭右键菜单
   */
  const closeContextMenu = () => {
    showContextMenu.value = false
  }

  /**
   * 处理点击外部区域关闭菜单
   */
  const handleClickOutside = () => {
    if (showContextMenu.value) {
      closeContextMenu()
    }
  }

  return {
    // 响应式数据
    showContextMenu,
    contextMenuPosition,
    
    // 方法
    handleContextMenu,
    copySelectedText,
    closeContextMenu,
    handleClickOutside
  }
}

/**
 * 文本选择样式
 */
export const textSelectableStyle = {
  userSelect: 'text',
  WebkitUserSelect: 'text',
  MozUserSelect: 'text',
  msUserSelect: 'text'
}
