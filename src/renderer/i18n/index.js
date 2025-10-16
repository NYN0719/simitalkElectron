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
  silentTranslationWarn: true, // 静默翻译警告
  missingWarn: false, // 禁用缺失键警告
  fallbackWarn: false, // 禁用回退警告
  messages: {
    'zh_CN': zhCN,
    'en_US': enUS,
    'zh_TW': zhTW,
    "ru":ru
  },
  // 关键：处理缺失的翻译键
  missing: (locale, key, vm, values) => {
    console.error(`[vue-i18n] 缺失翻译: 语言=${locale}, 键=${key}`);
    const lastField = key.split('.').pop();
    return `${lastField}`;
  },
})

export default i18n 