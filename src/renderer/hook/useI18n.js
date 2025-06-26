import i18n from "@/i18n/index";
// 自定义翻译格式，根据接口code，返回不同的翻译
const code2TranslateConfig  = {
  200: {
    "zh-CN": "操作成功",
    "en-US": "Operation successful",
    "zh-TW": "操作成功",
  },
  345: {
    "zh-CN": "未注册",
    "en-US": "Not registered",
    "zh-TW": "未註冊",
  },
  346: {
    "zh-CN": "你已经注册过，请去登录",
    "en-US": "You have already registered, please log in",
    "zh-TW": "你已經註冊過，請去登錄",
  },
  347: {
    "zh-CN": (data) => `密码输入错误，您还有${data}次尝试机会`,
    "en-US": (data) => `Password input error, you have ${data} times to try`,
    "zh-TW": (data) => `密碼輸入錯誤，您還有${data}次嘗試機會`,
    render: function(str) {
      // 提取数字
      const num = str.match(/\d+/)[0];
      const language = localStorage.getItem("language") || "zh-CN";
      return this[language](num);
    },
  },
  348: {
    "zh-CN": "该用户已经注销",
    "en-US": "The user has been deleted",
    "zh-TW": "該用戶已經註銷",
  },

  407: {
    "zh-CN": "用户短信验证码输入错误",
    "en-US": "User SMS verification code input error",
    "zh-TW": "用戶短信驗證碼輸入錯誤",
  },
  E001: {
    "zh-CN": "翻译失败",
    "en-US": "Translation failed",
    "zh-TW": "翻譯失敗",
  },
}
const useI18nPath = (currentPath) => {
  const path = currentPath;
  const $t = i18n.global.t;
  const getI18nPath = (key) => {
    return $t(path + "." + key);
  };
  const language = localStorage.getItem("language") || "zh-CN";
  // 自定义翻译格式，根据接口code，返回不同的翻译
  const code2Translate = (code,str) => {
    if(code2TranslateConfig[code]){
      if(code2TranslateConfig[code].render){
        return code2TranslateConfig[code].render(str)
      }
      return code2TranslateConfig[code][language]
    }
    return str
  }

  return {
    $t,
    getI18nPath,
    code2Translate,
  };
};
export default useI18nPath;
