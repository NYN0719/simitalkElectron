import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN'
import enUS from './locales/en-US'
import zhTW from './locales/zh-TW'

const i18n = createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: localStorage.getItem('language') || 'zh_CN', // 默认语言
  fallbackLocale: 'zh_CN', // 备用语言
  messages: {
    'zh_CN': zhCN,
    'en_US': enUS,
    'zh_TW': zhTW
  }
})

export default i18n 