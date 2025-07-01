import {
  createTable,
  insertDataToTable,
  deleteDataFromTable,
  updateDataToTable,
  selectTable,
  insertOrReplaceToTable,
  insertColumnToTable,
  getDataFromTableRow,
} from "./SQLiteUtils";
import { getLastItemChatFromTable } from "./chatSQLiteManager";
import { getLastItemGroupChatFromTable } from "./groupChatSQLiteManager";
import { getSessionContent } from "../utils";
import { store } from "../ele-store";
import {getDatabaseConnection} from './SQLiteUtils';
import sessionManager from "./sessionManager.ts";

export function createTableName() {
  return `sessionList`;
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
export async function createSessionTable() {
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
    CONSTRAINT isunone UNIQUE (thirdID,thirdType))`;

  await createTable(sql);
}

/**
 * 异步将会话信息插入到表中。
 * @param {Object} sessionInfo - 包含会话信息的对象。
 */
export function insertSessionToTable(sessionInfo) {
  return insertDataToTable(createTableName(), sessionInfo)
}

/**
 * 异步删除特定会话人ID的会话数据从表中
 * @param {string} thirdID - 需要删除的会话的会话人ID。
 * 不返回任何内容，操作结果直接通过数据库操作的 success/failure 表现。
 */
export async function deleteSessionFromTable(thirdID) {
  return deleteDataFromTable(createTableName(), "thirdID", thirdID);
}

/**
 * 异步更新会话信息到表格中。
 * @param {Object} sessionInfo - 包含会话信息的对象。
 *   其中必须包含thirdID作为键值对的一部分。
 * @returns {Promise} - 表示异步操作完成的Promise对象。
 */
export async function updateSessionToTable(sessionInfo) {
  return updateDataToTable(createTableName(), sessionInfo, "thirdID", sessionInfo.thirdID)
}


export async function updateSessionToTable2(sessionInfo) {
  try {
    await insertColumnToTable(createTableName(), "disturbSetting", "VARCHAR");
  } catch (error) {
    
  }

  return updateDataToTable(createTableName(), sessionInfo, "thirdID", sessionInfo.thirdID)
}



export async function addSessionColumn(data) {
  await insertColumnToTable(createTableName(), data.name, data.type);
}

/*
* 插入session
*/
export async function insertOrReplaceSessionToTable(sessionInfo) {
  return insertOrReplaceToTable(createTableName(), sessionInfo)
}

/**
 * 根据thirdID从表中获取会话数据
 * @param {string} thirdID - 第三方标识ID，用于查询会话数据
 * @returns {Promise} - 返回一个Promise对象，成功时返回会话数据，失败时返回错误信息
 */
export async function getSessionByThirIdFromTable(thirdID) {
  return getDataFromTableRow(createTableName(), "thirdID", thirdID)
}

/**
 * 根据thirdIDs批量查询会话
 * @param {Array} thirdIDs 会话id
 */
export async function getSessionsByThirIds(thirdIDs) {
  const db = await getDatabaseConnection();
  // 使用 getDataFromTable 函数查询多个 thirdID 对应的会话
  const placeholders = thirdIDs.map(() => '?').join(',');
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM ${createTableName()} WHERE thirdID IN (${placeholders})`, thirdIDs, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

/**
 * 获取会话表
 * @returns {Promise} - 返回一个Promise对象，成功时返回会话数据，失败时返回错误信息
 * @returns {Object} - 返回一个对象，code为状态码
 * @returns {Object} - 返回一个对象，content为会话数据
 */
export async function getSessionAllFromTable() {
  //获取到所有会话
  let content = await selectTable(createTableName(), 'sessionTime', "DESC");
  content = content.filter(item => (item.thirdID !== null && item.sessionPic != ''));

  // 只能用循环遍历不然会提前返回
  for (let i = 0; i < content.length; i++) {
    if (content[i].thirdType === 0) {
      try {
        const data = await getLastItemChatFromTable(content[i].thirdID);
        if (data && data.msgContent) {
          content[i].sessionContent = await getSessionContent(
            data,
            content[i]
          );
          // 更新会话时间
          content[i].sessionTime = data.msgTime
          try {
            // await insertOrReplaceSessionToTable(content[i]);
          } catch (error) {
            console.error('getSessionAllFromTable insertOrReplaceSessionToTable error', error)
          }
        }
      } catch (error) {
        console.error("getSessionAllFromTable  getLastItemChatFromTable error", error);
      }
    } else if (content[i].thirdType === 1) {
      // 最后一条消息
      try {
        const data = await getLastItemGroupChatFromTable(content[i].thirdID);
        if (data && data && data.msgContent) {
          //获取内容
          content[i].sessionContent = await getSessionContent(
            data,
            content[i]
          );
          // 更新会话时间
          content[i].sessionTime = data.msgTime
          try {
            // await insertOrReplaceSessionToTable(content[i]);
          } catch (error) {
            console.error('getSessionAllFromTable error', error)
          }
          if (data.callIDList) {
            content[i].isCallShow = false;
            if (content[i].unreadNum != 0) {
              try {
                const userInfo = store.get(`state.userInfo`);
                const callIDList = JSON.parse(data.callIDList);
                if (
                  callIDList.some(
                    (item) => typeof item === 'string' && item.includes("isCallAll") || item === userInfo.id
                  )
                ) {
                  content[i].isCallShow = true;
                }
              } catch (error) { }
            }
          }
        }

      } catch (error) {
        console.error('getLastItemGroupChatFromTable error', error)
      }



    }
  }

  await sessionManager.batchInsertOrUpdateSessions(content);
  return content;
}

/** 查询所有的数据 */
export async function getAllSessionData(){
  const db = await getDatabaseConnection();
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM ${createTableName()}`, [], (err, rows) => {
      if (err) {
        console.error('getAllSessionData error:', err);
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });

}


export async function updateSessionsToTable(sessions) {
    for (const session of sessions) {
      await updateDataToTable(createTableName(), session, 'thirdID', session.thirdID);
    }
}
