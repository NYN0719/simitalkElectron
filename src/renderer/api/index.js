// finish
import axios from 'axios'
import fetchObj from './fetchObj.js'
export function useAsyncData(type, args) {
	return new Promise((resolve, reject) => {
		axios(resFetchParam(fetchObj[type], args))
			.then(res => {
				console.log(res)
				resolve(res)
			})
			.catch(e => {
				console.log(e)
				reject(e.message)
			})
	})
}

function resFetchParam(params, args) {
	let newArgs = Object.assign({}, args)
	function handleHeaders() {
		return {
			timestamp: new Date().getTime(),
			signature: 'signature',
			Authorization: 'token',
			'App-Version': '2.1',
		}
	}
	function handleParams() {
		const formData = new FormData()
		for (let i in newArgs) {
			formData.append(i, newArgs[i])
		}
		params.data = formData
	}
	// 在这里添加 sess 等信息
	params.headers = handleHeaders()
	handleParams()
	return params
}
