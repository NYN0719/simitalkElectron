
import { createTable, insertDataToTable, getDataFromTable, deleteDataFromTable, updateDataInTable, selectTable, insertOrReplaceToTable, addColumnToTable } from './SQLiteUtils'
import { getLastItemChatFromTable } from './chatSQLiteManager'
import { getLastItemGroupChatFromTable } from './groupChatSQLiteManager'

function createTableName() {
  return `sessionList`
}

/**
 * [createSessionTable 创建会话表]
 *
 * {[ID]}                 [主键]
 * {[thirdID]}            [会话人ID]
 * {[thirdType]}          [好友类型  0单聊   1群聊  CSR(客服) 放第一3  marketing channel(客服) 放第二 4]
 * {[sessionPic]}         [会话人头像地址]
 * {[sessionName]}        [会话人昵称]
 * {[isTop]}              [是否置顶  0 不置顶  1 置顶]
 * {[sessionContent]}     [会话内容]
 * {[sessionTime]}        [会话时间戳]
 * {[unreadNum]}          [未读消息条数]
 * {[show]}               []
 */
async function createSessionTable() {
  let sql = `CREATE TABLE IF NOT EXISTS ${createTableName()}(
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    thirdID INTEGER,
    thirdType INTEGER,
    sessionPic VARCHAR,
    sessionName VARCHAR,
    isTop INTEGER,
    sessionContent VARCHAR,
    sessionTime INTEGER,
    unreadNum INTEGER,
    show INTEGER,
    disturbSetting VARCHAR,
    CONSTRAINT isunone UNIQUE (thirdID,thirdType))`

  await createTable(sql)
}

/**
 * 异步将会话信息插入到表中。
 * @param {Object} sessionInfo - 包含会话信息的对象。
 */
async function insertSessionToTable(sessionInfo) {
  return new Promise((resolve, reject) => {
    insertDataToTable(createTableName(), sessionInfo)
      .then(() => {
        resolve({ type: 1, msg: '会话列表插入成功' })
      })
      .catch(error => {
        reject(error)
      })
  })
}

/**
 * 异步删除特定会话人ID的会话数据从表中
 * @param {string} thirdID - 需要删除的会话的会话人ID。
 * 不返回任何内容，操作结果直接通过数据库操作的 success/failure 表现。
 */
async function deleteSessionFromTable(thirdID) {
  console.log('删除会话', thirdID)
  deleteDataFromTable(createTableName(), 'thirdID', thirdID)
}

/**
 * 异步更新会话信息到表格中。
 * @param {Object} sessionInfo - 包含会话信息的对象。
 *   其中必须包含thirdID作为键值对的一部分。
 * @returns {Promise} - 表示异步操作完成的Promise对象。
 */
async function updateSessionToTable(sessionInfo) {
  return new Promise((resolve, reject) => {
    updateDataInTable(createTableName(), sessionInfo, 'thirdID', sessionInfo.thirdID)
      .then((res) => {
        resolve(res)
      })
      .catch(error => {
        reject(error)
      })
  })
}
async function updateSessionToTable2(sessionInfo) {
  return new Promise(async (resolve, reject) => {
    await addColumnToTable(createTableName(), 'disturbSetting', 'VARCHAR')
    updateDataInTable(createTableName(), sessionInfo, 'thirdID', sessionInfo.thirdID)
      .then((res) => {
        resolve(res)
      })
      .catch(error => {
        reject(error)
      })
  })
}

async function addSessionColumn(data) {
  await addColumnToTable(createTableName(), data.name, data.type)
}

async function insertOrReplaceSessionToTable(sessionInfo) {
  return new Promise((resolve, reject) => {
    insertOrReplaceToTable(createTableName(), sessionInfo)
      .then((res) => {
        resolve(res)
      })
      .catch((error) => {
        reject(error)
      })
  })
}

/**
 * 根据thirdID从表中获取会话数据
 * @param {string} thirdID - 第三方标识ID，用于查询会话数据
 * @returns {Promise} - 返回一个Promise对象，成功时返回会话数据，失败时返回错误信息
 */
async function getSessionFromTable(thirdID) {
  return new Promise((resolve, reject) => {
    getDataFromTable(createTableName(), 'thirdID', thirdID)
      .then(data => {
        resolve(data)
      })
      .catch(error => {
        reject(error)
      })
  })
}
/**
 * 获取会话表
 * @returns {Promise} - 返回一个Promise对象，成功时返回会话数据，失败时返回错误信息
 * @returns {Object} - 返回一个对象，code为状态码
 * @returns {Object} - 返回一个对象，content为会话数据
 */
async function getSessionTable() {
  let data = {
    code: 200,
    content: '',
  }
  try {
    const content = await selectTable(createTableName(), 'sessionTime', 'DESC')
    content.forEach(async (item) => {
      if (!item.sessionContent) {
        if (item.thirdType === 0) {
          const data = await getLastItemChatFromTable(item.thirdID)
          if (data.code === 200) {
            if (data && data.content && data.content.msgContent) {
              item.sessionContent = data.content.msgContent
              await insertOrReplaceSessionToTable(item)
            }

          } else if (data.code === 500) {
            console.log('getSessionTableerr', data.content)
          }

        } else if (item.thirdType === 1) {
          const data = await getLastItemGroupChatFromTable(item.thirdID)
          console.log('---data---', data)
          if (data.code === 200) {
            if (data && data.content && data.content.msgContent) {
              item.sessionContent = data.content.msgContent
              console.log('---item---', item)
              await insertOrReplaceSessionToTable(item)
            }
          } else if (data.code === 500) {
            console.log('getSessionTableerr', data.content)
          }
        }
      }
    })
    data.content = content

  } catch (error) {
    data.code = 500
    data.content = error
  }
  return data
}
/**
 * 异步删除特定会话人ID的会话数据从表中
 * @param {string} thirdID - 需要删除的会话的会话人ID。
 * 不返回任何内容，操作结果直接通过数据库操作的 success/failure 表现。
 */

async function deleSessionTable(thirdID) {
  return new Promise((resolve, reject) => {
    deleteDataFromTable(createTableName(), 'thirdID', thirdID)
      .then(data => {
        resolve(data)
      })
      .catch(error => {
        reject(error)
      })
  })
}
export {
  createSessionTable, insertSessionToTable, deleteSessionFromTable, updateSessionToTable,
  updateSessionToTable2,
  getSessionFromTable, getSessionTable, insertOrReplaceSessionToTable, deleSessionTable,
  // 添加session表字段
  addSessionColumn
}
