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

/**
 * 位移解密
 * 用于参数解密
 * @param {string} s
 * @returns {string}
 */
function displacementDecrypt(s) {
	let ssde = ''
	let STR_AZ = 'aigmzp79Y6FOodkI4etj5XbfxGrRSHEZcAw0UDPn8LBhV1yqMuvKWsJlCN3T2Q'
	let k = s.length // 加密算法位移量
	for (let i = 0; i < s.length; i++) {
		const tempi = s.charAt(i)
		let index = 0
		for (let j = 0; j < STR_AZ.length; j++) {
			if (tempi === STR_AZ.charAt(j)) {
				// 小于最小位后，从最大的Z取，形成循环
				index = j - k
				if (index / STR_AZ.length !== 0) {
					index = index % STR_AZ.length
				}
				if (index < 0) {
					index = STR_AZ.length + index
				}
				ssde += STR_AZ.charAt(index)
			}
		}
		k--
	}
	return ssde
}

export { displacementEncrypt, displacementDecrypt }
