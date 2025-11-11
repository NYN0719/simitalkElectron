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

// 防止双击放大和触摸缩放
document.addEventListener('DOMContentLoaded', function() {
    // 防止双击放大
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function (event) {
        const now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);

    // 防止双指缩放
    document.addEventListener('touchstart', function (event) {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    });

    document.addEventListener('touchmove', function (event) {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    }, { passive: false });

    // 防止双击放大
    document.addEventListener('dblclick', function (event) {
        event.preventDefault();
    });
});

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
    
    // 过滤 Element Plus 内部组件的 ref_key 警告
    app.config.warnHandler = (msg, instance, trace) => {
        // 忽略 Element Plus 内部组件的 ref_key 警告
        if (msg && msg.includes('Extraneous non-props attributes (ref_key)')) {
            return
        }
        // 其他警告正常输出
        console.warn(msg, trace)
    }
    
    app.mount('#app')
})

