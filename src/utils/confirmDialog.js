import { createApp, h } from 'vue'
import ConfirmDialog from '@/components/common/confirmDialog.vue'

/**
 * 显示确认对话框
 * @param {Object} options - 对话框配置选项
 * @param {string} options.message - 对话框消息内容
 * @param {string} [options.confirmText='确定'] - 确认按钮文本
 * @param {string} [options.cancelText='取消'] - 取消按钮文本
 * @param {boolean} [options.closeOnOverlay=true] - 点击遮罩层是否关闭对话框
 * @param {Function} [options.onConfirm] - 确认回调函数
 * @param {Function} [options.onCancel] - 取消回调函数
 * @returns {Promise<{confirmed: boolean}>} 返回 Promise，confirmed 为 true 表示确认，false 表示取消
 */
export const showDialog = (options = {}) => {
  return new Promise((resolve, reject) => {
    // 创建容器
    const container = document.createElement('div')
    document.body.appendChild(container)

    let app = null

    // 清理函数
    const cleanup = () => {
      if (app) {
        app.unmount()
        app = null
      }
      if (container.parentNode) {
        document.body.removeChild(container)
      }
    }

    // 处理确认
    const handleConfirm = () => {
      if (options.onConfirm) {
        options.onConfirm()
      }
      cleanup()
      resolve({ confirmed: true })
    }

    // 处理取消
    const handleCancel = () => {
      if (options.onCancel) {
        options.onCancel()
      }
      document.body.style.overflow = 'auto';
      cleanup()
      resolve({ confirmed: false })
    }

    // 创建 Vue 应用实例
    app = createApp({
      render() {
        return h(ConfirmDialog, {
          visible: true,
          message: options.message || '',
          confirmText: options.confirmText || '确定',
          cancelText: options.cancelText || '取消',
          closeOnOverlay: options.closeOnOverlay !== false,
          onConfirm: handleConfirm,
          onCancel: handleCancel,
        })
      }
    })

    // 挂载应用
    app.mount(container)
  })
}

export default {
  showDialog,
}

