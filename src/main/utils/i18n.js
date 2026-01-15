import zhCN from "../../renderer/i18n/locales/zh-CN";
import enUS from "../../renderer/i18n/locales/en-US";
import zhTW from "../../renderer/i18n/locales/zh-TW";
import ru from "../../renderer/i18n/locales/ru";
import { getState } from "../ele-store";
import { createI18n } from "vue-i18n";
export const getLocalLanguage = () => {
  const language = getState(null, "state.language") || "zh_CN";
  language.replace("-", "_")
  return language;
}
const i18n = createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: getLocalLanguage(), // 默认语言
  fallbackLocale: "zh_CN", // 备用语言
  messages: {
    "zh_CN": zhCN,
    "en_US": enUS,
    "zh_TW": zhTW,
    "ru": ru
  },
});
const $t = i18n.global.t;
const getI18nMainPath = (path, params) => {
  const prefix = "message.main";
  const fullPath = prefix + "." + path;
  return params ? $t(fullPath, params) : $t(fullPath);
};
export { $t, getI18nMainPath };
