import { createApp } from 'vue'
import { initOssBaseUrl } from './config'
import App from './App.vue'
import router from './router'
import './style/index.css'
import i18n from './i18n'
import VueLazyLoad from 'vue3-lazyload'
import { getUrlParam } from '@/utils/getUrlParam'
import { initUrlParamsToLocal, checkElectronHasAuth, setWindowApi } from '@/utils/entrance'
import 'element-plus/dist/index.css'
import ElementPlus from 'element-plus'
import zh_CN from 'element-plus/es/locale/lang/zh-cn'
import en_US from 'element-plus/es/locale/lang/en'
import zh_TW from 'element-plus/es/locale/lang/zh-tw'
import ru from 'element-plus/es/locale/lang/ru'
import toast from '@/utils/toast'
import CommonImg from '@/components/common/commonImg.vue'
const langMap = {
    'zh_CN':zh_CN,
    'en_US':en_US,
    'zh_TW':zh_TW,
    'ru':ru,
}
setWindowApi()
initUrlParamsToLocal()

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
    app.component('CommonImg', CommonImg)
    const simiClientLang = localStorage.getItem('simiClientLang')
    app.use(ElementPlus, {
      locale: langMap[simiClientLang]??zh_CN,
    })
    app.use(i18n)
    app.use(VueLazyLoad, {
        error: '/h5/community/default.png',
        loading: '/h5/community/default.png',
    })
    app.use(router)
    app.config.globalProperties.$getUrlParam = getUrlParam
    app.config.globalProperties.$toast = toast
    
    // 过滤 Element Plus 内部组件的 ref_key 警告
    app.config.warnHandler = (msg, instance, trace) => {
        if (msg && msg.includes('Extraneous non-props attributes (ref_key)')) {
            return
        }
        // 其他警告正常输出
        console.warn(msg, trace)
    }
    
    initUrlParamsToLocal()
    checkElectronHasAuth()
    // 在 router ready 后移除 token
    router.isReady().then(() => {
        checkElectronHasAuth(router)
    })
    
    app.mount('#app')
    
    // 监听来自 Electron 主进程的导航消息
    window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'navigate-to-article') {
            const { articleId } = event.data;
            router.push(`/articledetail/${articleId}`).catch(err => {
                console.error('路由跳转失败:', err);
            });
        }
    });
})

