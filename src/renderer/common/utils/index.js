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

const debounce = (func, delay) => {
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

export { generateSignature, debounce }
