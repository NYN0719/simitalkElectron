import { getState } from '@/store'
import { generateSignature } from './index'
const getHeader = async (args, type) => {
	const global = await getState()
	const appVersion = await getState('appVersion')
	const timestamp = new Date().getTime()
	let Authorization = global && global.token ? `Bearer ${global.token}` : ''
	const headers = {
		timestamp,
		signature: generateSignature(args, Authorization, timestamp),
		Authorization,
	}
	if (type === 'api') {
		headers['App-Version'] = appVersion ? appVersion : '2.2'
	}
	console.log('headers', headers)
	return headers
}

export default getHeader
