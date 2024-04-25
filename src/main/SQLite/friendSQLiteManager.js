import { createTable, insertDataToTable, getDataFromTable, deleteDataFromTable } from './SQLiteUtils'

/**
 * [createFriendTable 创建好友表]
 *
 * {[ID]}                 [主键]
 * {[friendID]}           [用户ID]
 * {[friendPublicKey]}    [用户公钥]
 * {[friendNick]}         [用户昵称]
 * {[friendMark]}         [用户备注]
 * {[friendName]}         [用户名称]
 * {[avatarURL]}          [用户头像]
 * {[avatarName]}         [头像名称]
 * {[friendStatus]}       [好友状态   0 正常  1 黑名单  2  删除 CSR(客服) 3  marketing channel(客服) 4]
 * {[friendTime]}         [创建时间 时间戳]
 * {[friendAccount]}      [用户账户]
 */
function createFriendTable() {
	const sql = `CREATE TABLE IF NOT EXISTS friend_list (
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    friendID TEXT NOT NULL UNIQUE,
    friendPublicKey TEXT NOT NULL,
    friendNick TEXT,
    friendMark TEXT,
    friendName TEXT,
    avatarURL TEXT,
    avatarName TEXT,
    friendStatus TEXT,
    friendTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    friendAccount TEXT
    )`
	createTable(sql)
}

/**
 * 将朋友信息插入到表格中。
 * @param {Object[]} data - 要插入的朋友数据数组，每个朋友信息为一个对象。
 *
 * 注意：此函数不直接处理数据插入的逻辑，而是调用`insertDataToTable`函数完成实际的插入操作。
 */
function insertFriendToTable(data) {
	const reData = {
		friendID: '',
		friendPublicKey: '',
		friendNick: '',
		friendMark: '',
		friendName: '',
		avatarURL: '',
		avatarName: '',
		friendStatus: '',
		friendTime: '',
		friendAccount: '',
	}
	insertDataToTable('friend_list', reData)
}

/**
 * 从朋友列表中删除指定的朋友
 * @param {number} friendID - 要删除的朋友的ID。
 */
function deleteFriendFromTable(friendID) {
	deleteDataFromTable('friend_list', 'friendID', friendID)
}

/**
 * 从表中异步获取朋友信息
 * @param {string} key 用于查询的朋友信息的关键字
 * @param {string} value 与关键字对应的朋友信息的值
 * @returns {Promise<Object>} 返回一个承诺(Promise)，该承诺解析为从表中获取的朋友信息数据
 */
async function getFriendFromTable(key, value) {
	const data = await getDataFromTable('friend_list', key, value)
	return data
}

export { createFriendTable, insertFriendToTable, deleteFriendFromTable, getFriendFromTable }
