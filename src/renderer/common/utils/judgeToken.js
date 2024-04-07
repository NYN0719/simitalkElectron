const judgeRefreshToken = token => {
	//判断访问token是否过期
	if (token) {
		const tokenArr = token.split('.')
		if (tokenArr && tokenArr[1]) {
			const exp = atob(tokenArr[1])
			const expObj = JSON.parse(exp)
			const timestamp = new Date().getTime()
			if (expObj.exp * 1000 > timestamp) {
				//刷新token未过期
				return false
			} else {
				//刷新token已过期
				return true
			}
		} else {
			return true
		}
	} else {
		return true
	}
}
export default judgeRefreshToken
