import { createApp } from 'vue'
// 全局样式
import '@/common/styles/frame.less'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
// M
import App from './App.vue'
// +
import router from './router'
import { createPinia } from 'pinia'

const app = createApp(App)
app.use(ElementPlus, {
	locale: zhCn,
})
// +
app.use(router)
app.use(createPinia())
app.mount('#app')
