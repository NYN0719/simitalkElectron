import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'
import VirtualScroller from 'vue-virtual-scroller'
// 全局样式
import '@/common/styles/frame.less'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'

import Vue3CountryIntl from 'vue3-country-intl';
// 引入css
import 'vue3-country-intl/lib/vue3-country-intl.css'

import App from '@/App.vue'
import router from '@/router'
import { createPinia } from 'pinia';
import message from '@/common/plugins/globalMessage'
import '@/common/utils/ipcRendererEvents'
import '@/common/utils/log'
import i18n from './i18n/index'
import { getState } from '@/store';
const app = createApp(App)

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
	app.component(key, component)
}
app.component(Vue3CountryIntl.name, Vue3CountryIntl);

app.use(ElementPlus, {
	locale: zhCn,
})
app.use(i18n)
app.use(message)
app.use(VirtualScroller)
app.use(router)
app.use(createPinia())
app.mount('#app')

// 设置标题
if (import.meta.env.VITE_APP_TYPE === 'global') {
	document.title = 'SimiTalk';
} else {
	document.title = '私米';
}

const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development"
if (isDev) {
	document.title = `私米 ${import.meta.env.VITE_APP_NAME} Dev`
}

getState('state').then(state => {
	if (state && state.fontSize) {
		document.documentElement.style.setProperty('--global-font-size', state.fontSize);
	}
});

localStorage.removeItem('groupCollapseState'); 
