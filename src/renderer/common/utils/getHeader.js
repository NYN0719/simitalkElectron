import { getState } from '@/store'
import { generateSignature } from './index'
const getHeader = async (args, type) => {
	const global = await getState()
	const timestamp = new Date().getTime()
	let Authorization = global && global.token ? `Bearer ${global.token}` : ''
	const headers = {
		timestamp,
		signature: generateSignature(args, Authorization, timestamp),
		Authorization,
	}
	if (type === 'api') {
		headers['App-Version'] = global && global.token ? global.appVersion : '2.1'
	}

	return headers
}

export default getHeader
