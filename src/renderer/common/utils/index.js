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

export { generateSignature }
