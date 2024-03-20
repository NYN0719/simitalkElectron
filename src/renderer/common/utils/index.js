/**
 * 参数由a-z排序
 * @param {object} params
 * @returns {object}
 */
function sortParams(params) {
	// 将参数对象的键（参数名）提取为数组
	const keys = Object.keys(params)
	// 对参数名进行排序
	keys.sort()
	// 创建一个新的对象，按照排序后的参数名添加键值对
	const sortedParams = {}
	keys.forEach(key => {
		sortedParams[key] = params[key]
	})

	return sortedParams
}
export { sortParams }
