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
	function handleHeaders() {
		return {
			timestamp,
			signature: generateSignature(newArgs, global.token, timestamp),
			Authorization: global.token,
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
