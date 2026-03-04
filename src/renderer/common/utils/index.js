import { md5 } from 'js-md5'
import router from '@/router'
import { useChatStore } from '@/store/pinia';
const { ipcRenderer } = window.electron
const key = 'PRooC73BjLKokdQF'
import { MESSAGE_TYPE } from '@/constants';
import i18n from '@/i18n/index';
const $t = i18n.global.t;
const weekMap = {
  'monday': '星期一',
  'tuesday': '星期二',
  'wednesday': '星期三',
  'thursday': '星期四',
  'friday': '星期五',
  'saturday': '星期六',
  'sunday': '星期日',
}
/**
 * 生成签名
 * @param {object} params
 * @param {string} token
 * @param {string} timestamp
 * @returns {string}
 */
function generateSignature(params, token, timestamp) {
  // 移除值为空的参数
  const filteredParams = Object.keys(params)
    .filter(k => params[k] !== null && params[k] !== undefined && params[k] !== '')
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 参数按照字母顺序排序
  const sortedParams = Object.keys(filteredParams)
    .sort()
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 构建参数字符串
  let paramString = ''
  for (const key in sortedParams) {
    paramString += `${key}=${sortedParams[key]}&`
  }

  // 添加 token、timestamp 和 key
  // paramString += `${token}&${timestamp}&${key}`
  if (token) {
    paramString += `${token}&`
  }
  paramString += `${timestamp}&${key}`
  return md5(paramString)
}

/**
 * 防抖函数生成器。
 * 函数防抖的用途是限制某个函数的执行频率，常用于输入事件的处理中，以减少不必要的执行。
 * @param {Function} func 需要被延迟执行的函数。
 * @param {number} delay 延迟时间（毫秒）。
 * @returns {Function} 返回一个经过防抖处理的函数。
 */
function debounce(func, delay) {
  let timerId
  return function (...args) {
    // 每次调用防抖函数时，先清除之前的定时器
    clearTimeout(timerId)
    // 创建一个新的定时器，在指定的延迟时间后执行传入的函数
    timerId = setTimeout(() => {
      func.apply(this, args)
    }, delay)
  }
}
// 节流函数
function throttle(func, delay) {
  let lastTime = 0
  return function (...args) {
    const now = Date.now()
    if (now - lastTime >= delay) {
      func.apply(this, args)
      lastTime = now
    }
  }
}
/**
 * 在光标处插入文本到文本区域。
 * @param {HTMLTextAreaElement} textarea - 要插入文本的文本区域元素。
 * @param {string} text - 要插入的文本。
 */
function insertTextAtCursor(textarea, text) {
  const start = textarea.selectionStart
  const end = textarea.selectionEnd

  const before = textarea.value.substring(0, start)
  const after = textarea.value.substring(end, textarea.value.length)

  textarea.value = before + text + after
  textarea.selectionStart = textarea.selectionEnd = start + text.length

  textarea.focus()
}

// 解析URL参数为对象格式
function parseQueryString(url) {
  const queryStringIndex = url.indexOf('?');
  const queryParams = {};

  if (queryStringIndex !== -1) {
    const queryString = url.substring(queryStringIndex + 1);
    const queryParamsArray = queryString.split('&');

    queryParamsArray.forEach(param => {
      const [key, value] = param.split('=');
      queryParams[key] = decodeURIComponent(value);
    });
  }

  return queryParams;
}
// 将 FormData 对象转换为 JSON 对象
function formDataToJson(formData) {
  const jsonObject = {};
  formData.forEach((value, key) => {
    jsonObject[key] = value;
  });
  return jsonObject;
}

function formatTimestamp(timestamp) {
  const ts = Number(timestamp);
  const normalized = Number.isFinite(ts) && ts > 0 && ts < 1e12 ? ts * 1000 : ts;
  const date = new Date(normalized);
  const now = new Date();

  // Helper functions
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

  // 判断是否在本周内
  const isThisWeek = (date, now) => {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return date >= weekStart;
  };

  // 判断是否在今年
  const isThisYear = (date, now) => {
    return date.getFullYear() === now.getFullYear();
  };

  // 获取星期几
  const getWeekDay = (date) => {
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const week = `星期${weekDays[date.getDay()]}`;
    const key = Object.keys(weekMap).find(key => weekMap[key] === week);
    return $t(`message.other.${key}`);
  };

  if (isToday(date, now)) {
    return getTime(date);
  } else if (isYesterday(date, now)) {
    return $t('message.other.yesterday');
  } else if (isThisWeek(date, now)) {
    return getWeekDay(date);
  } else if (isThisYear(date, now)) {
    return `${date.getMonth() + 1}-${date.getDate()}`;
  } else {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }
}

function chatFormatTimestamp(timestamp) {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || ts <= 0) return '';
  const normalized = Number.isFinite(ts) && ts > 0 && ts < 1e12 ? ts * 1000 : ts;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();

  // Helper functions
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

  // 判断是否在本周内
  const isThisWeek = (date, now) => {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return date >= weekStart;
  };

  // 判断是否在今年
  const isThisYear = (date, now) => {
    return date.getFullYear() === now.getFullYear();
  };


  // 获取星期几
  const getWeekDay = (date) => {
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const week = `星期${weekDays[date.getDay()]}`;
    const key = Object.keys(weekMap).find(key => weekMap[key] === week);
    return $t(`message.other.${key}`);
  };

  if (isToday(date, now)) {
    return getTime(date);
  } else if (isYesterday(date, now)) {
    return `${$t('message.other.yesterday')} ${getTime(date)}`;
  } else if (isThisWeek(date, now)) {
    return `${getWeekDay(date)} ${getTime(date)}`;
  } else if (isThisYear(date, now)) {
    return `${date.getMonth() + 1}-${date.getDate()} ${getTime(date)}`;
  } else {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()} ${getTime(date)}`;
  }
}

function logoutFunction() {
  const chatStore = useChatStore();
  chatStore.clearPinia()
  ipcRenderer.send('Offline')
  ipcRenderer.send('closeDB')
  router.push({ name: 'login', replace: true })
  // 清除 groupCollapse 状态
  localStorage.removeItem('groupCollapseState');
  setTimeout(() => {
    ipcRenderer.send('closeOtherWindow')
  }, 100);
}

function formatBytes(bytes, fix = 2) {
  if (isNaN(bytes)) {
    return bytes
  }
  bytes = Number(bytes)
  if (bytes < 1024) {
    return bytes + 'Bytes';
  } else if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(fix) + ' KB';
  } else if (bytes < 1024 * 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(fix) + ' MB';
  } else {
    return (bytes / (1024 * 1024 * 1024)).toFixed(fix) + ' GB';
  }
}

//根据字符串长度判断，超过32个字符，截取前5位和后5位，中间用...代替
function formatString(str, length = 20) {
  if (typeof str !== 'string') {
    console.warn('Expected a string, but received:', str);
    return ''; // 返回空字符串或其他默认值
  }

  // 根据字符串长度判断
  if (str.length >= length) {
    return str.slice(0, 5) + '...' + str.slice(-8);
  } else {
    return str;
  }
}

// 将DB 数据转化为 ViewData 数据进行发送
function dBDataToViewData(DBdata) {
  // 获取DB 数据
  // 文本消息
  const { msgType } = DBdata
  if (msgType === 0) {
    let { ID, avatar, clientMsgID, msgBelong, msgContent, msgState, msgTime, nickName, senderID, serverMsgID, } = DBdata
    return {
      messageType: msgType,
      msgContent,
      msgID: clientMsgID,
      msgTime,
      msgBelong,
      msgState: 1,
    }
  } else if (msgType === 1) {

  }
}

function viewDataMergeNowSession(data, nowSession) {
  return {
    ...data,
    chartType: nowSession.thirdType,
    targetID: nowSession.thirdID,
  }

}

// 定义一个函数来判断文件是否是视频文件
function isVideoFile(ext) {
  // 定义一个包含常见视频文件后缀的数组
  const videoExtensions = ['mp4', 'mov', 'mkv', 'webm'];

  // 将传入的扩展名转换为小写
  const lowerCaseExt = ext.toLowerCase();

  // 检查后缀名是否在数组中
  return videoExtensions.includes(lowerCaseExt);
}


function isImgFile(ext) {
  // 定义一个包含常见图片文件后缀的数组
  const imgExtensions = ['png', 'jpg', 'jpeg', 'gif', 'bmp'];

  // 将传入的扩展名转换为小写
  const lowerCaseExt = ext.toLowerCase();

  // 检查后缀名是否在数组中
  return imgExtensions.includes(lowerCaseExt);
}


export function searchAndHighlight(searchText, container, filters) {
  // 清除之前的高亮
  document.querySelectorAll('mark').forEach(mark => {
    const parent = mark.parentNode;
    if(parent){
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    }else{
      mark.remove();
    }
  });

  // 搜索并高亮
  const regex = new RegExp(searchText, 'gi');
  const walker = document.createTreeWalker(
    container || document.body,
    NodeFilter.SHOW_ELEMENT,
    filters
  );
  const nodes = [];

  let node;
  while ((node = walker.nextNode())) {
    const textNodes = Array.from(node.childNodes).filter(child =>
      child.nodeType === Node.TEXT_NODE
    );
    nodes.push(...textNodes);
  }

  nodes.forEach(node => {
    const matches = node.nodeValue.match(regex);
    if (matches) {
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;

      matches.forEach(match => {
        const index = node.nodeValue.indexOf(match, lastIndex);
        fragment.appendChild(document.createTextNode(node.nodeValue.slice(lastIndex, index)));
        const mark = document.createElement('mark');
        mark.textContent = match;
        fragment.appendChild(mark);
        lastIndex = index + match.length;
      });

      fragment.appendChild(document.createTextNode(node.nodeValue.slice(lastIndex)));
      if(node.parentNode) node.parentNode.replaceChild(fragment, node);
    }
  });
}

// 判断消息是否可以选中
function isMsgCanSelect(chatItem) {
  const { msgType, fileState, msgState } = chatItem;
  if (
    msgType === MESSAGE_TYPE.TEXT ||
    (msgType === MESSAGE_TYPE.IMAGE && msgState !== 3 && chatItem.localUrl) ||
    msgType === MESSAGE_TYPE.QUOTE ||
    (msgType === MESSAGE_TYPE.FILE && fileState === 1) ||
    (msgType === MESSAGE_TYPE.VIDEO && fileState === 1) ||
    msgType === MESSAGE_TYPE.OUTLINK ||
    msgType === MESSAGE_TYPE.VOICECALL ||
    msgType === MESSAGE_TYPE.VOICE ||
    msgType === MESSAGE_TYPE.SYSTEM_FORWARD
    // msgType === MESSAGE_TYPE.ARTICLE 选中支持社区文章
  ) {
    return true;
  }
  return false;
}

export function delay(time) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve();
    }, time);
  })
}

export function isEmptyObj(obj) {
  if (!obj) return true;
  return Object.getOwnPropertyNames(obj).length === 0
}

/**
 * 将本地文件路径转换为正确编码的 file:// URL
 * @param {string} filePath - 本地文件路径
 * @returns {string} 编码后的 file:// URL，如果路径为空则返回空字符串
 */
export function encodeFileUrl(filePath) {
  if (!filePath) {
    return '';
  }

  // 如果已经是 file:// 开头的 URL，先解码再重新编码以避免双重编码
  if (filePath.startsWith('file://')) {
    try {
      filePath = decodeURIComponent(filePath.replace('file://', ''));
    } catch (e) {
      // 如果解码失败，直接使用原路径去掉 file:// 前缀
      filePath = filePath.replace('file://', '');
    }
  }

  // 统一处理路径分隔符：将Windows的反斜杠转换为正斜杠
  let normalizedPath = filePath.replace(/\\/g, '/');

  // Windows绝对路径处理：如果是盘符开头（如 C:/），在前面添加斜杠
  if (/^[A-Za-z]:/.test(normalizedPath)) {
    normalizedPath = '/' + normalizedPath;
  }

  // 对路径进行 URI 编码，但保留路径分隔符
  const encodedPath = normalizedPath.split('/').map(segment => {
    // 空字符串不需要编码（路径开头的斜杠会产生空字符串）
    return segment === '' ? '' : encodeURIComponent(segment);
  }).join('/');

  return `file://${encodedPath}`;
}

export function getChatItemContent(chatItem) {
  let type = chatItem.msgType
  if (type === undefined) {
    type = chatItem.messageType
  }
  switch (type) {
    case MESSAGE_TYPE.TEXT:
    case MESSAGE_TYPE.CHANGEDGROUPNAME:
      return chatItem.msgContent
    case MESSAGE_TYPE.IMAGE:
      return $t('message.main.utils.image')
    case MESSAGE_TYPE.VOICE:
      return $t('message.main.utils.voice')
    case MESSAGE_TYPE.RED_PACKET:
      return $t('message.main.utils.redbox')
    case MESSAGE_TYPE.FILE:
      return $t('message.main.utils.file')
    case MESSAGE_TYPE.ADDGROUP:
      return $t('message.main.utils.newUser')
    case MESSAGE_TYPE.CARD:
      return $t('message.main.utils.card')
    case MESSAGE_TYPE.EXITGROUP:
      return $t('message.main.utils.userOutGroup')
    case MESSAGE_TYPE.REVOKE:
    case MESSAGE_TYPE.REVOKE_MANAGER:
      return $t('message.main.utils.removeMsg');
    case MESSAGE_TYPE.GROUPANNOUNCEMENT:
      return $t('message.main.utils.announcement')
    case MESSAGE_TYPE.VIDEO:
      return $t('message.main.utils.audio')
    case MESSAGE_TYPE.ADMINSPEAKS:
      return $t('message.main.utils.breakCall')
    case MESSAGE_TYPE.INFORMEXITGROUP:
      try {
        const msgContent = JSON.parse(item.msgContent)
        if (msgContent.outGroupMessage) {
          return $t('message.main.utils.kickout')
        }
        return $t('message.main.utils.voiceCall')
      } catch (e) {
        return $t('message.main.utils.voiceCall')
      }
    case MESSAGE_TYPE.CHANGEDBAN:
      return $t('message.main.utils.changePermissions')
    case MESSAGE_TYPE.GROUPAVATAR:
      return $t('message.main.utils.changeGroupAvatar')
    case MESSAGE_TYPE.QUOTE:
      return $t('message.main.utils.quoteMsg')
    case MESSAGE_TYPE.ARTICLE:
      return $t('message.main.utils.article')
    case MESSAGE_TYPE.FORWARD:
      return $t('message.main.utils.forward')
    case MESSAGE_TYPE.OUTLINK:
      return $t('message.main.utils.outLink')
    case MESSAGE_TYPE.BANADMIN:
      const msgContent = JSON.parse(item.msgContent)
      if (msgContent?.type == 1) {
        return $t('message.main.utils.addDupty')
      } else {
        return $t('message.main.utils.removeDupty')
      }
    case MESSAGE_TYPE.VOICECALL:
      return $t('message.main.utils.voiceCall')
    case MESSAGE_TYPE.SYSTEM_FORWARD:
      return $t('message.main.utils.systemForward')
    default:
      return $t('message.main.utils.newMsg')
  }
}

export {
  generateSignature,
  debounce,
  insertTextAtCursor,
  parseQueryString,
  formDataToJson,
  formatTimestamp,
  logoutFunction,
  chatFormatTimestamp,
  formatBytes,
  formatString,
  dBDataToViewData,
  viewDataMergeNowSession,
  isVideoFile,
  isImgFile,
  isMsgCanSelect,
  throttle
}