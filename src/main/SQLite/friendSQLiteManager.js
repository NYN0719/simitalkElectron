import { createTable, insertDataToTable, getDataFromTable, deleteDataFromTable } from './SQLiteUtils'

/**
 * [createFriendTable 创建好友表]
 *
 * {[ID]}                 [主键]
 * {[friendID]}           [用户ID]
 * {[friendPublicKey]}    [用户公钥]
 * {[friendNick]}         [用户昵称]
 * {[friendMark]}         [用户昵称]
 * {[friendName]}         [用户昵称]
 * {[avatarURL]}          [用户头像]
 * {[avatarName]}         [头像名称]
 * {[friendStatus]}       [好友状态   0 正常  1 黑名单  2  删除 CSR(客服) 3  marketing channel(客服) 4]
 * {[friendTime]}         [创建时间 时间戳]
 * {[friendAccount]}      [用户账户]
 */
function createFriendTable() {
	const sql = `CREATE TABLE IF NOT EXISTS friend_list (
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    friendID TEXT NOT NULL,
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

function insertFriendToTable(data) {
	insertDataToTable('friend_list', data)
}

function deleteFriendFromTable(friendID) {
	deleteDataFromTable('friend_list', 'friendID', friendID)
}

async function getFriendFromTable(key, value) {
	const data = await getDataFromTable('friend_list', key, value)
	return data
}
