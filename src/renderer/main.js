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
import '@/common/utils/forwardSessionSync' // h5转发窗口同步用的文件
import i18n from './i18n/index'
import { getState } from '@/store';
import userAuthUtil from '@/common/utils/userAuth'
import customScroll from '@/common/directives/customScroll'

const app = createApp(App)
app.directive('custom-scroll', customScroll)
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

const shouldInitUserAuth = (() => {
  try {
    const hash = window.location.hash || ''
    if (!hash.startsWith('#/community')) {
      return true
    }
    const queryIndex = hash.indexOf('?')
    if (queryIndex === -1) {
      return true
    }
    const queryString = hash.substring(queryIndex + 1)
    const params = new URLSearchParams(queryString)
    // url 是第三方的地址
    const url = params.get('url')
    const urlObj = router.resolve(url)
    const source = urlObj.query.source
    return source !== '6'
  } catch (error) {
    console.warn('解析路由模式失败，默认初始化用户认证数据:', error)
    return true
  }
})()

if (shouldInitUserAuth) {
  // 应用启动后初始化用户认证数据
  console.log('🔧 应用已挂载，开始初始化用户认证数据...')
  userAuthUtil.init().then(() => {
    console.log('✅ 用户认证数据初始化完成')
  }).catch(error => {
    console.error('❌ 用户认证数据初始化失败:', error)
  })
} else {
  console.log('🕶️ 游客模式窗口，跳过用户认证数据初始化')
}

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
