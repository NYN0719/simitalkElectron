import { md5 } from 'js-md5'
import CryptoJS from 'crypto-js'
import { store } from './ele-store'

const key = 'PRooC73BjLKokdQF'
/**
 * 生成签名
 * @param {object} params
 * @param {string} token
 * @param {string} timestamp
 * @returns {string}
 */
function generateSignature(params, token, timestamp) {
	// 参数按照字母顺序排序
	const sortedParams = Object.keys(params)
		.sort()
		.reduce((acc, key) => {
			acc[key] = params[key]
			return acc
		}, {})

	// 构建参数字符串
	let paramString = ''
	for (const key in sortedParams) {
		paramString += `${key}=${sortedParams[key]}&`
	}

	// 添加 token、timestamp 和 key
	// paramString += `${token}&${timestamp}&${key}`
	if (token) {
		paramString += `${token}&`
	}
	paramString += `${timestamp}&${key}`
	return md5(paramString)
}

const getHeader = args => {
	const timestamp = new Date().getTime()
	let Authorization = store.get(`state.token`) ? 'Bearer ' + store.get(`state.token`) : ''
	const headers = {
		timestamp,
		signature: generateSignature(args, Authorization, timestamp),
		Authorization,
	}

	return headers
}

const getRequestString = args => {
	const header = getHeader(args)
	const reData = {
		...args,
		...header,
	}
	return JSON.stringify(reData)
}

// AES 加密函数
function aesEncrypt(msgId, pass) {
	const theKey = displacementEncrypt(msgId)
	const ciphertext = CryptoJS.AES.encrypt(pass, theKey).toString()
	return [ciphertext]
}

// AES 解密函数
function aesDecrypt(msgId, ciphertext) {
	const theKey = displacementEncrypt(msgId)
	const bytes = CryptoJS.AES.decrypt(ciphertext, theKey)
	const originalText = bytes.toString(CryptoJS.enc.Utf8)

	return originalText
}

/**
 * 位移加密
 * 用于参数加密
 * @param {string} s
 * @returns {string}
 */
function displacementEncrypt(s) {
	let ss = ''
	let STR_AZ = 'aigmzp79Y6FOodkI4etj5XbfxGrRSHEZcAw0UDPn8LBhV1yqMuvKWsJlCN3T2Q'
	let k = s.length // 加密算法位移量
	for (let i = 0; i < s.length; i++) {
		const tempi = s.charAt(i)
		let index = 0
		for (let j = 0; j < STR_AZ.length; j++) {
			// 大于最大位后，从初的A取。形成循环
			if (tempi === STR_AZ.charAt(j)) {
				index = j + k
				if (index / STR_AZ.length >= 1) {
					index = index % STR_AZ.length
				}
				ss += STR_AZ.charAt(index)
			}
		}
		k--
	}
	return ss
}

//判断新的群成员中有没有自己
function isInGroup(item) {
  const userId = store.get(`state.userInfo.id`)
  //查询数组中是否有自己
  if(Number(item.objectType) === 1){
    return item.messageBody.joinGroupMessage.beInviteUser.some(item => item.userId === userId)
  }else if(Number(item.objectType) === 0){
    return item.messageBody.beInviteUser.some(item => item.userId === userId)
  }
}

export { getRequestString, aesEncrypt, aesDecrypt,isInGroup }
