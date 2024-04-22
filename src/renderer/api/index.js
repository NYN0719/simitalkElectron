// finish
import axios from 'axios'
import fetchObj from './fetchObj.js'
import getHeader from '@/common/utils/getHeader'
import refreshToken from '@/common/utils/refreshToken'

let isRefreshing = false
let subscribers = []
const host = '192.168.1.21'
const port = 8765

const $axios = axios.create({
	baseURL: `http://${host}:${port}`,
	timeout: 10000,
})

$axios.interceptors.response.use(
	response => {
		return response
	},
	async error => {
		console.log('error===>', error)
		const originalRequest = error.config

		if (error.response && error.data.resultCode == 401 && !originalRequest._retry) {
			if (isRefreshing) {
				// 等待刷新完成后重新发送请求
				return new Promise(resolve => {
					subscribeTokenRefresh(() => {
						originalRequest._retry = true
						resolve($axios(originalRequest))
					})
				})
			}

			isRefreshing = true
			originalRequest._retry = true

			try {
				// 发送请求刷新访问令牌
				const refreshTokenObj = await refreshToken()
				console.log('refreshTokenObj===>', refreshTokenObj)
				// 将所有待重新发送的请求重新发送
				onRrefreshed(newAccessToken)
				return $axios(originalRequest)
			} catch (refreshError) {
				return Promise.reject(refreshError)
			} finally {
				isRefreshing = false
			}
		}

		return Promise.reject(error)
	}
)

function subscribeTokenRefresh(callback) {
	subscribers.push(callback)
}

function onRrefreshed(newAccessToken) {
	subscribers.forEach(callback => callback(newAccessToken))
	subscribers = []
}

export function useAsyncData(type, args) {
	return new Promise(async (resolve, reject) => {
		const resFetch = await resFetchParam(Object.assign({}, fetchObj[type]), args)
		$axios(resFetch)
			.then(res => {
				resolve(res.data)
			})
			.catch(e => {
				reject(e.message)
			})
	})
}

async function resFetchParam(params, args) {
	let newArgs = Object.assign({}, args)
	const header = await getHeader(newArgs, 'api')
	function handleParams() {
		const formData = new FormData()
		for (let i in newArgs) {
			formData.append(i, newArgs[i])
		}
		params.data = formData
		params.headers = header
	}
	function appendParamsToUrl() {
		let queryString = ''
		// 构建查询字符串
		for (let key in newArgs) {
			if (newArgs.hasOwnProperty(key)) {
				if (queryString.length === 0) {
					queryString += `?${key}=${encodeURIComponent(newArgs[key])}`
				} else {
					queryString += `&${key}=${encodeURIComponent(newArgs[key])}`
				}
			}
		}
		params.url = params.url + queryString
		params.headers = header
	}
	if (params.method === 'post') {
		handleParams()
	} else if (params.method === 'get') {
		appendParamsToUrl()
	}

	return params
}
