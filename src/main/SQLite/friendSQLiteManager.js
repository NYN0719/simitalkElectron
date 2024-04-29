import { createTable, insertDataToTable, getDataFromTable, deleteDataFromTable, updateDataInTable } from './SQLiteUtils'

function createTableName() {
	return `friend_list`
}
/**
 * [createFriendTable 创建好友表]
 *
 * {[ID]}                     [主键]
 * {[artificialLanguage]}     [人工语言，默认为0]
 * {[artificialType]}         [人工类型标记，默认为0]
 * {[createTime]}             [创建时间]
 * {[friendNickLetter]}       [朋友昵称的首字母]
 * {[isOpenDisturb]}          [是否开启防打扰，默认为0]
 * {[markName]}               [备注]
 * {[redWalletMax]}           [最大红包金额，默认为0.0]
 * {[redWalletMin]}           [最小红包金额，默认为0.0]
 * {[userAccount]}            [用户账号-手机号]
 * {[userCode]}               []
 * {[userHeadUrl]}            [用户头像URL]
 * {[userId]}                 [用户ID]
 * {[userName]}               [用户名]
 * {[userNick]}               [用户昵称]
 * {[userPk]}                 [用户公钥]
 * {[userQrcodeUrl]}          [用户二维码URL]
 * {[userSex]}                [用户性别]
 * {[userSign]}               [用户签名]
 */
async function createFriendTable() {
	const sql = `CREATE TABLE IF NOT EXISTS ${createTableName()} (
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    artificialLanguage INTEGER NOT NULL DEFAULT 0,
    artificialType INTEGER NOT NULL DEFAULT 0,
    createTime TEXT NOT NULL,
    friendNickLetter TEXT,
    isOpenDisturb INTEGER NOT NULL DEFAULT 0,
    markName TEXT,
    redWalletMax REAL NOT NULL DEFAULT 0.0,
    redWalletMin REAL NOT NULL DEFAULT 0.0,
    userAccount TEXT NOT NULL,
    userCode TEXT NOT NULL,
    userHeadUrl TEXT,
    userId TEXT NOT NULL UNIQUE,
    userName TEXT NOT NULL,
    userNick TEXT NOT NULL,
    userPk TEXT NOT NULL,
    userQrcodeUrl TEXT,
    userSex INTEGER NOT NULL DEFAULT -1,
    userSign TEXT
    )`
	await createTable(sql)
}

/**
 * 将朋友信息插入到表格中。
 * @param {Object[]} data - 要插入的朋友数据数组，每个朋友信息为一个对象。
 *
 * 注意：此函数不直接处理数据插入的逻辑，而是调用`insertDataToTable`函数完成实际的插入操作。
 */
async function insertFriendToTable(data) {
	await insertDataToTable(createTableName(), data)
}
async function icpInsertFriendToTable(event, data) {
	data.isOpenDisturb ? (data.isOpenDisturb = 1) : (data.isOpenDisturb = 0)
	await insertFriendToTable(data)
}

/**
 * 从朋友列表中删除指定的朋友
 * @param {number} friendID - 要删除的朋友的ID。
 */
async function deleteFriendFromTable(friendID) {
	deleteDataFromTable(createTableName(), 'userId', friendID)
}

/**
 * 更新朋友信息
 * @param {Object} data - 要更新的朋友信息数据，包含朋友ID和其他需要更新的字段。
 */
async function updateFriendToTable(friendID, friendInfo) {
	await updateDataInTable(createTableName(friendID), friendInfo, 'userId', friendInfo.userId)
}

/**
 * 从表中异步获取朋友信息
 * @param {string} key 用于查询的朋友信息的关键字
 * @param {string} value 与关键字对应的朋友信息的值
 * @returns {Promise<Object>} 返回一个承诺(Promise)，该承诺解析为从表中获取的朋友信息数据
 */
async function getFriendFromTable(key, value) {
	const data = await getDataFromTable(createTableName(), key, value)
	return data
}

export { createFriendTable, insertFriendToTable, icpInsertFriendToTable, deleteFriendFromTable, getFriendFromTable, updateFriendToTable }
