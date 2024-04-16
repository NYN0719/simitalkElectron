import router from '@/router'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'

const refreshToken = () => {
	return new Promise(async (resolve, reject) => {
		//刷新访问token
		const global = await getState()
		let newGlobal = Object.assign({}, global)
		if (judgeRefreshToken(newGlobal.refreshToken)) {
			const reData = {
				token: newGlobal.refreshToken,
			}
			let refreshTokenObj = await useAsyncData('userRefreshToken', reData)
			newGlobal.token = refreshTokenObj.content.token
			newGlobal.refreshToken = refreshTokenObj.content.refreshToken
			setState(newGlobal, 'state')
			resolve(newGlobal)
		} else {
			//去登录
			router.push({ name: 'login', replace: true })
		}
	})
}

function judgeRefreshToken(token) {
	//判断刷新token是否过期
	if (token) {
		const tokenArr = token.split('.')
		if (tokenArr && tokenArr[1]) {
			const exp = atob(tokenArr[1])
			const expObj = JSON.parse(exp)
			const timestamp = new Date().getTime()
			if (expObj.exp * 1000 > timestamp) {
				//刷新token未过期
				return true
			} else {
				//刷新token已过期
				return false
			}
		} else {
			return false
		}
	} else {
		return false
	}
}

export default refreshToken
