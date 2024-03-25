import { createApp } from 'vue'
// 全局样式
import '@/common/styles/frame.less'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
// M
import App from './App.vue'
import popup from './components/popup.vue'
// +
import router from './router'
import { createPinia } from 'pinia'

const pinia = createPinia()
const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
	app.component(key, component)
}
app.component('globalPopup', popup)
app.use(ElementPlus, {
	locale: zhCn,
})
// +
app.use(router)
app.use(pinia)
app.mount('#app')
