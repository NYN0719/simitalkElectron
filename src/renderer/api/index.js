// finish
import axios from 'axios'
import fetchObj from './fetchObj.js'
import { generateSignature } from '@/common/utils'
import { useGlobal } from '@/store'
import refreshToken from '@/common/utils/refreshToken.js'

export function useAsyncData(type, args) {
	return new Promise((resolve, reject) => {
		axios(resFetchParam(fetchObj[type], args))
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
