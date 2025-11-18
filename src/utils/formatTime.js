import { useI18n } from 'vue-i18n'

// 格式化时间
export const formatTime = (time, format = 'YYYY-MM-DD HH:mm:ss') => {
    if (!time) return ''
    const date = new Date(time)
    let year = date.getFullYear()
    let month = date.getMonth() + 1
    let day = date.getDate()
    let hour = date.getHours()
    let minute = date.getMinutes()
    let second = date.getSeconds()
    // 补齐两位
    month = month.toString().padStart(2, '0')
    day = day.toString().padStart(2, '0')
    hour = hour.toString().padStart(2, '0')
    minute = minute.toString().padStart(2, '0')
    second = second.toString().padStart(2, '0')
    return format
        .replace('YYYY', year.toString())
        .replace('MM', month)
        .replace('DD', day)
        .replace('HH', hour)
        .replace('mm', minute)
        .replace('ss', second)
}


// 帖子时间格式化
export const postTimeFormat = (timestamp) => {
    if (!timestamp) return ''
    const { t } = useI18n()

    const date = new Date(timestamp);
    const now = new Date();
  
    const padZero = (num) => (num < 10 ? '0' : '') + num;
    const getTime = (date) => `${padZero(date.getHours())}:${padZero(date.getMinutes())}`;
  
    // 判断是否为昨天
    const isYesterday = (date, now) => {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      return date.getDate() === yesterday.getDate() &&
        date.getMonth() === yesterday.getMonth() &&
        date.getFullYear() === yesterday.getFullYear();
    };
  
    // 判断是否为今天
    const isToday = (date, now) => {
      return date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();
    };

    // 判断是否在今年
    const isThisYear = (date, now) => {
      return date.getFullYear() === now.getFullYear();
    };
  
    if (isToday(date, now)) {
      return getTime(date);
    } else if (isYesterday(date, now)) {
      return `${t('utils.yesterday')}`;
    } else if (isThisYear(date, now)) {
      return `${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`;
    } else {
      return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`;
    }
  }