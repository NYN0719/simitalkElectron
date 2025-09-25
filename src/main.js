import { createApp } from 'vue'
import { initOssBaseUrl } from './config'
import App from './App.vue'
import router from './router'
import './assets/styles/reset.css'
import axios from 'axios'
import i18n from './i18n'
import VueLazyLoad from 'vue3-lazyload'
import { getUrlParam } from '@/utils/getUrlParam'

// 配置axios默认值
// axios.defaults.baseURL = 'http://192.168.1.251:8953'  // 直接使用目标服务器地址
axios.defaults.headers.post['Content-Type'] = 'application/json'
axios.defaults.timeout = 10000

// 在应用挂载前等待地址初始化，确保渲染前就已替换
initOssBaseUrl().finally(() => {
    const app = createApp(App)
    app.use(i18n)
    app.use(VueLazyLoad, {
        error: '/h5/community/chainless/default.png',
        loading: '/h5/community/chainless/default.png',
    })
    app.use(router)
    app.config.globalProperties.$getUrlParam = getUrlParam
    app.mount('#app')
})
