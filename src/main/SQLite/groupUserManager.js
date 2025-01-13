import { createTable, insertOrReplaceToTable, getMultipleDataFromTable, getDataFromTable } from './SQLiteUtils'
import { insertColumnToTable } from './SQLiteUtils'
export function groupUserTableName() {
  return `groupUserTable`
}

/**
 * 异步创建群用户表
 * 该函数用于异步创建一个群用户信息的数据库表，如果表已存在，则不执行创建操作。
 * 表的结构包括用户ID、用户头像URL、用户标记名称、用户昵称、用户群组昵称、用户群组头像以及是否为好友的标志。
 * 
 * @returns {Promise<void>} 不返回任何内容
 */
export async function createGroupUserTable() {
  const sql = `CREATE TABLE IF NOT EXISTS ${groupUserTableName()}(
    ID INTEGER PRIMARY KEY,
    groupId INTEGER,
    userId INTEGER,
    userHeadUrl TEXT,
    userMarkName TEXT,
    userNick TEXT,
    userGroupNick TEXT,
    userGroupHead TEXT,
    isFriend INTEGER,
    userName TEXT,
    UNIQUE(groupId,userId)
  )`
  await createTable(sql)
}

/**
 * 异步将群组用户数据插入或替换到表中
 * @param {Object} data - 要插入或替换的数据对象，必须包含群组用户的相关信息。
 * @returns {Promise} - 不返回任何内容，但操作可能失败并抛出异常。
 */
export async function insertOrReplaceGroupUserToTable(data) {
  console.log('---insertOrReplaceGroupUserToTable data',data)
  try {
    await insertOrReplaceToTable(groupUserTableName(),data)
  } catch (error) {
    console.error('setOrUpdateGroupUser', error)
    //如果error包含 userName  则插入userName列,并重新插入数据怎么写
    // if(error.message.includes('userName')){
    //   insertColumnGroupUserToTable('userName', 'TEXT')
    //   await insertOrReplaceToTable(groupUserTableName(),data)
    // }else {
    //   throw error
    // }
  }
}

/**
 * 异步从群组用户表中获取指定用户的群组信息。
 * @param {string} userId 用户的唯一标识ID。
 * @returns {Promise} 返回一个Promise对象，成功时携带从表中获取的数据。
 */
export function getGroupUserByGroupIdAndUserIdFromTable(userId, groupId) {
  const conditionList = [{ key: 'groupId', value: groupId }]
  return getMultipleDataFromTable(groupUserTableName(), 'userId', userId, conditionList)

}

export function getGroupUserByGroupIdFromTable(groupId) {
  return getDataFromTable(groupUserTableName(), 'groupId', groupId)

}


/**
 * 插入一列到群用户表中
 */
export function insertColumnGroupUserToTable(key, type) {
  return insertColumnToTable(groupUserTableName(), key, type);
}