import { createI18n } from 'vue-i18n'
import zh from './locales/zh'
import en from './locales/en'
import tw from './locales/tw'

function getBrowserLocale() {
  const lang = (navigator.language || navigator.userLanguage || '').toLowerCase()
  if (lang === 'zh-cn' || lang === 'zh' || lang === 'zh-hans') {
    return 'zh'
  }
  if (lang === 'zh-tw' || lang === 'zh-hk' || lang === 'zh-hant') {
    return 'tw'
  }
  return 'en'
}

const i18n = createI18n({
  legacy: false,
  locale: getBrowserLocale(), // 自动检测
  fallbackLocale: 'en',
  messages: {
    zh,
    en,
    tw
  }
})

export default i18n