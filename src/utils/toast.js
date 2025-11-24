import { createApp } from 'vue'
import ToastComponent from '@/components/toast/index.vue'

let toastInstance = null
let toastApp = null

const initToast = () => {
  if (toastInstance) return

  const container = document.createElement('div')
  document.body.appendChild(container)

  toastApp = createApp(ToastComponent)
  toastInstance = toastApp.mount(container)
}

const toast = (message, duration = 2000) => {
  initToast()
  toastInstance.show(message, duration)
}

export default toast
