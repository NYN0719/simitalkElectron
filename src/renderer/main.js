import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
// 全局样式
import '@/common/styles/frame.less'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'

import App from '@/App.vue'
import router from '@/router'
import { createPinia } from 'pinia';
import '@/common/utils/ipcRendererEvents'
const app = createApp(App)
console.log('import.meta.env.VITE_KEY', import.meta.env.VITE_KEY)

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
	app.component(key, component)
}
app.use(ElementPlus, {
	locale: zhCn,
})
// +
app.use(router)
app.use(createPinia())
app.mount('#app')
