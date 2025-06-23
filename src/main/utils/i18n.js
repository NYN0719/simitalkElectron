import zhCN from "../../renderer/i18n/locales/zh-CN";
import enUS from "../../renderer/i18n/locales/en-US";
import zhTW from "../../renderer/i18n/locales/zh-TW";
import { getState } from "../ele-store";
import { createI18n } from "vue-i18n";

const i18n = createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: getState(null, "state.language") || "en-US", // 默认语言
  fallbackLocale: "en-US", // 备用语言
  messages: {
    "zh-CN": zhCN,
    "en-US": enUS,
    "zh-TW": zhTW,
  },
});
const $t = i18n.global.t;
const getI18nMainPath = (path) => {
  const prefix = "message.main";
  const fullPath = prefix + "." + path;
  return $t(fullPath);
};
export { $t, getI18nMainPath };
