import { md5 } from 'js-md5'
const key = 'PRooC73BjLKokdQF'
/**
 * 生成签名
 * @param {object} params
 * @param {string} token
 * @param {string} timestamp
 * @returns {string}
 */
function generateSignature(params, token, timestamp) {
	// 参数按照字母顺序排序
	const sortedParams = Object.keys(params)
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

export { generateSignature, debounce, insertTextAtCursor,parseQueryString,formDataToJson }
