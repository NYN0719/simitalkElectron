// finish
import axios from 'axios'
import fetchObj from './fetchObj.js'
import { generateSignature } from '@/common/utils'
import { useGlobal } from '@/store'
import refreshToken from '@/common/utils/refreshToken.js'

let isRefreshing = false
let subscribers = []

const $axios = axios.create({
	baseURL: 'http://111.193.48.174:8199',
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
	return new Promise((resolve, reject) => {
		$axios(resFetchParam(fetchObj[type], args))
			.then(res => {
				switch (res.data.resultCode) {
					case '401':
						refreshToken()
						// useAsyncData(type, args)
						break
					default:
						resolve(res.data)
				}
			})
			.catch(e => {
				reject(e.message)
			})
	})
}

function resFetchParam(params, args) {
	const { state: global } = useGlobal()
	const timestamp = new Date().getTime()
	let newArgs = Object.assign({}, args)
	let Authorization = global.token ? `Bearer ${global.token}` : ''
	function handleHeaders() {
		return {
			timestamp,
			signature: generateSignature(newArgs, Authorization, timestamp),
			Authorization,
			'App-Version': global.appVersion,
		}
	}
	function handleParams() {
		const formData = new FormData()
		for (let i in newArgs) {
			formData.append(i, newArgs[i])
		}
		params.data = formData
		params.headers = handleHeaders()
	}
	handleParams()
	return params
}
