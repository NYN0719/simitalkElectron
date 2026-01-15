import i18n from "@/i18n/index";
import { formatTimeDiff } from "@/common/utils/time";

// 自定义翻译格式，根据接口code，返回不同的翻译
const code2TranslateConfig  = {
  200: {
    "zh_CN": "操作成功",
    "en_US": "Operation successful",
    "zh_TW": "操作成功",
    "ru": "Операция выполнена успешно",
  },
  345: {
    "zh_CN": "未注册",
    "en_US": "Not registered",
    "zh_TW": "未註冊",
    "ru": "Не зарегистрирован",
  },
  346: {
    "zh_CN": "你已经注册过，请去登录",
    "en_US": "You have already registered, please log in",
    "zh_TW": "你已經註冊過，請去登錄",
    "ru": "Вы уже зарегистрированы, пожалуйста, войдите",
  },
  347: {
    "zh_CN": (data) => `密码输入错误，您还有${data}次尝试机会`,
    "en_US": (data) => `Password input error, you have ${data} times to try`,
    "zh_TW": (data) => `密碼輸入錯誤，您還有${data}次嘗試機會`,
    "ru": (data) => `Ошибка ввода пароля, у вас есть ${data} попыток`,
    render: function(str) {
      // 提取数字
      const num = str.match(/\d+/)[0];
      const language = localStorage.getItem("language") || "zh_CN";
      return this[language](num);
    },
  },
  348: {
    "zh_CN": "该用户已经注销",
    "en_US": "The user has been deleted",
    "zh_TW": "該用戶已經註銷",
    "ru": "Пользователь был удален",
  },

  407: {
    "zh_CN": "用户短信验证码输入错误",
    "en_US": "User SMS verification code input error",
    "zh_TW": "用戶短信驗證碼輸入錯誤",
    "ru": "Ошибка ввода кода подтверждения SMS",
  },
  E001: {
    "zh_CN": "系统异常",
    "en_US": "System Error",
    "zh_TW": "系統異常",
    "ru": "Системная аномалия",
  },
  ER588:{
    "zh_CN": "存储空间不足",
    "en_US": "Storage space is insufficient",
    "zh_TW": "存儲空間不足",
    "ru": "Недостаточно места на диске",
  },
  ER589:{
    "zh_CN": "文件已经收藏了",
    "en_US": "File already collected",
    "zh_TW": "文件已經收藏了",
    "ru": "Файл уже в избранном",
  },
  ER590:{
    "zh_CN": "原文件不存在",
    "en_US": "Original file does not exist",
    "zh_TW": "原文件不存在",
    "ru": "Исходный файл не существует",
  },
  ER591:{
    "zh_CN": "用户正在收藏文件，请稍后再试",
    "en_US": "The user is collecting files, please try again later",
    "zh_TW": "用戶正在收藏文件，請稍後再試",
    "ru": "Пользователь собирает файлы, пожалуйста, попробуйте позже",
  },
  ER618:{
    "zh_CN": "已经申请绑定社区",
    "en_US": "Already applied to bind community",
    "zh_TW": "已經申請綁定社區",
    "ru": "Уже подана заявка на связь с сообществом",
  },
  ER619:{
    "zh_CN": {
      withHours: (hours, minutes) => `剩余解封时间为${hours}小时${minutes}分钟`,
      onlyMinutes: (minutes) => `剩余解封时间为${minutes}分钟`,
    },
    "en_US": {
      withHours: (hours, minutes) => `Remaining unlock time is ${hours} hours ${minutes} minutes`,
      onlyMinutes: (minutes) => `Remaining unlock time is ${minutes} minutes`,
    },
    "zh_TW": {
      withHours: (hours, minutes) => `剩餘解封時間為${hours}小時${minutes}分鐘`,
      onlyMinutes: (minutes) => `剩餘解封時間為${minutes}分鐘`,
    },
    "ru": {
      withHours: (hours, minutes) => `Оставшееся время разблокировки ${hours} часов ${minutes} минут`,
      onlyMinutes: (minutes) => `Оставшееся время разблокировки ${minutes} минут`,
    },
    render: function(str, data) {
      // 从 data 中获取 unlockRemainingTime（秒数）
      const totalSeconds = data?.unlockRemainingTime || 0;
      // 计算小时和分钟
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const language = localStorage.getItem("language") || "zh_CN";
      
      // 大于等于1小时，显示小时和分钟；否则只显示分钟
      if (hours >= 1) {
        return this[language].withHours(hours, minutes);
      } else {
        return this[language].onlyMinutes(minutes);
      }
    },
  },
  ER630:{
    "zh_CN": (data) => `您已被限制，暂时不能添加好友，请${data}后再试`,
    "en_US": (data) => `You have been restricted, you cannot add friends temporarily, please try again after ${data}`,
    "zh_TW": (data) => `您已被限制，暫時不能添加好友，請${data}後再試`,
    "ru": (data) => `Вы были ограничены, вы не можете добавлять друзей временно, пожалуйста, попробуйте снова через ${data}`,
    render: function(str,data) {
      // 提取数字
      const time = formatTimeDiff(data);
      const language = localStorage.getItem("language") || "zh_CN";
      return this[language](time);
    },
  }
}
const useI18nPath = (currentPath) => {
  const path = currentPath;
  const $t = i18n.global.t;
  const getI18nPath = (key, data = {}) => {
    const fullKey = path + "." + key;
    const translation = $t(fullKey, data);
    
    // 如果翻译结果就是键本身（说明缺失翻译），在开发环境下报错
    if (translation === fullKey && process.env.NODE_ENV === 'development') {
      console.error(`Missing translation for key: ${fullKey}`);
    }
    
    return translation;
  };
  const language = localStorage.getItem("language") || "zh_CN";
  // 自定义翻译格式，根据接口code，返回不同的翻译
  const code2Translate = (code,str,data) => {
    if(code2TranslateConfig[code]){
      if(code2TranslateConfig[code].render){
        return code2TranslateConfig[code].render(str,data)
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
