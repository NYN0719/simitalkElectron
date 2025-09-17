import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN'
import enUS from './locales/en-US'
import zhTW from './locales/zh-TW'
import ru from './locales/ru'
let language = localStorage.getItem('language') 
language = language ? language.replace("-","_") : 'zh_CN'
const i18n = createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: language,
  fallbackLocale: 'zh_CN', // 备用语言
  messages: {
    'zh_CN': zhCN,
    'en_US': enUS,
    'zh_TW': zhTW,
    "ru":ru
  }
})

export default i18n 