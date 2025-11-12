import useI18nPath from "@/hook/useI18n";
const formatDay = (time) => {
    const date = new Date(time);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); 
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};


/**
 * 将时间戳转换为相对时间（天、小时、分钟）
 * @param {number} timestamp - 时间戳（支持秒或毫秒）
 * @returns {string} 相对时间字符串，比如 "9天"、"3小时"、"45分钟"
 */
function formatTimeDiff(timestamp) {
    if (!timestamp) return '';
    const { getI18nPath } = useI18nPath('message.other');
    let diff = timestamp
  
    const day = 24 * 60 * 60
    const hour = 60 * 60 
    const minute = 60
  
    if (diff >= day) {
      const days = Math.floor(diff / day);
      return `${days}${getI18nPath('day')}`;
    } else if (diff >= hour) {
      const hours = Math.floor(diff / hour);
      return `${hours}${getI18nPath('hour')}`;
    } else {
      const minutes = Math.max(1, Math.floor(diff / minute)); // 至少显示1分钟
      return `${minutes}${getI18nPath('minute')}`;
    }
  }
export {
    formatDay,
    formatTimeDiff
}