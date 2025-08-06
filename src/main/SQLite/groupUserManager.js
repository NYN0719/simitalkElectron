import {
  createTable,
  insertOrReplaceToTable,
  getMultipleDataFromTable,
  getDataFromTable,
  getTableColumns
} from './SQLiteUtils'
import { insertColumnToTable,getDatabaseConnection } from './SQLiteUtils'

export function groupUserTableName() {
  return `groupUserTable`
}



/**
 * 异步将群组用户数据插入或替换到表中
 * @param {Object} data - 要插入或替换的数据对象，必须包含群组用户的相关信息。
 * @returns {Promise} - 不返回任何内容，但操作可能失败并抛出异常。
 */
export async function insertOrReplaceGroupUserToTable(data) {
  return insertOrReplaceToTable(groupUserTableName(), data)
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
