import { app } from "electron";
import sqlite from "sqlite3";
import { store } from "../ele-store.js";
import { resolve } from "path";
import { createSessionTable } from "./sessionSQLiteManager.js";
import { createGroupUserTable } from "./groupUserManager.js";
import oneTimeJobs from "../utils/oneTimeJobs.js";
const sqlite3 = sqlite.verbose();
let db = undefined;
/**
 * [initDB 创建数据库]
 * @param  {type} userID 用户id，每一个用户独立对应一个数据库
 */
function initDB(event, userId) {
  let userid = userId || store.get(`state.userInfo.id`);
  // 获取应用缓存目录
  const userDataPath = app.getPath("userData");
  const dbPath = resolve(userDataPath, `im_${userid}.sqlite`);
  // 连接到数据库，如果不存在将会自动创建
  db = new sqlite3.Database(dbPath, async (err) => {
    if (err) {
      console.error("Failed to create/open database:", err.message);
    } else {
      // console.log("Connected to the SQLite database:", dbPath);
      //创建数据库成功后 创建必要表
      //会话表
      createSessionTable();
      //群成员表
      await createGroupUserTable();
      const currentVersion = store.get("appVersion");
      if(store.get("oneTimeJob") != currentVersion){
        store.set("oneTimeJob",currentVersion);
        oneTimeJobs[currentVersion] && oneTimeJobs[currentVersion](db);
      }
    }
  });
}

export function getDatabaseConnection(){
  return db;
}

/**
 * 关闭数据库连接。
 * 无参数。
 * 没有返回值。
 */
function closeDB() {
  try {
    if (!db) {
      console.log("No active database connection to close.");
      return;
  }
  db.close((err) => {
    if (err) {
      console.error("Failed to close database:", err.message);
    } else {
      console.log("Closed the SQLite database connection.");
      db = undefined;
    }
  })
  } catch (error) {
    console.error("Error in closeDB:", error.message);
    db = undefined;
  }
}

/**
 * [createTable 创建表]
 * @param  {string} sql sql语句
 */
function createTable(sql) {
  return new Promise((resolve, reject) => {
    db.run(sql, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  })
}

/**
 * 将数据插入到指定的数据库表中。
 * @param {string} tableName 要插入数据的表名。
 * @param {Object} data 要插入的数据对象，键值对形式表示。
 * @param {function} callback 回调方法。
 */
async function insertDataToTable(tableName, data) {
  await addColumnsIfNotExist(tableName, [{field: 'msgRiskInfo', type: 'VARCHAR'}])
  return new Promise((resolve, reject) => {
    // 获取数据对象中的所有键
    const keys = Object.keys(data);
    // 获取数据对象中的所有值
    const values = Object.values(data);
    // 构造SQL语句
    const sql = `INSERT INTO ${tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
    // 执行SQL语句
    db.run(sql, values, function (err) {
      if (err) {
        reject(err)
      } else {
        resolve();
      }
    });
  });
}

/**
 * 从指定表中删除满足条件的数据行
 * @param {string} tableName 要操作的表名
 * @param {string} key 删除条件中的键名
 * @param {any} value 删除条件中的键值
 * @returns {void} 不返回任何内容
 */
function deleteDataFromTable(tableName, key, value) {
  return new Promise((resolve, reject) => {
    db.run(
      `DELETE FROM ${tableName} WHERE ${key} = ?`,
      [value],
      function (err) {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      }
    );
  });
}

/**
 * 更新表格中的数据
 * @param {string} tableName 表格名称
 * @param {Object} data 要更新的数据对象，键值对形式
 * @param {string} key 更新数据时使用的查询键
 * @param {any} value 更新数据时使用的查询值
 */
async function updateDataToTable(tableName, data, key, value) {
  return new Promise((resolve, reject) => {
    // 获取数据对象中的所有键
    const keys = Object.keys(data);
    // 获取数据对象中的所有值
    const values = Object.values(data);
    // 构造SQL语句，使用占位符以防止SQL注入
    const sql = `UPDATE ${tableName} SET ${keys.map((k) => `${k} = ?`).join(",")} WHERE ${key} = ?`;
    // 执行SQL语句
    db.run(sql, [...values, value], function (err) {
      if (err) {
        // 如果有错误，打印错误信息
        console.error('updateDataToTable', err.message);
        reject(err);
      } else {
        // 如果没有错误，执行的SQL语句会更新对应的行数据
        resolve();
      }
    });
  });
}

async function insertColumnToTable(tableName, columnName, columnType) {
  return new Promise((resolve, reject) => {
    db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}`, function (err) {
      if (err) {
        reject(err);
      } else {
        console.log(`Column ${columnName} added to table ${tableName}`);
        resolve();
      }
    });
  })
}



/**
 * 更新数据库表中多条记录的特定字段值。
 * @param {string} tableName 表名。
 * @param {string} key 需要更新的字段名。
 * @param {string} value 更新后的值。
 * @param {string} field 用于筛选记录的字段名。
 * @param {Array} fieldvaluelist 用于筛选记录的字段值列表。
 *
 * 注意：该函数不返回任何值，直接在控制台输出错误或成功信息。
 */
async function updateMultipleDataInTable(
  tableName,
  key,
  value,
  field,
  fieldvaluelist
) {
  return new Promise((resolve, reject) => {
    // 验证输入，确保它们是预期的类型和格式。
    if (
      typeof tableName !== "string" ||
      typeof key !== "string" ||
      typeof value !== "string" ||
      typeof field !== "string" ||
      !Array.isArray(fieldvaluelist)
    ) {
      console.error("Invalid input types");
      reject(new Error("Invalid input types"));
      return;
    }

    // 使用参数化查询，防止SQL注入
    // 由于fieldvaluelist是多个值，而参数化查询通常一个占位符对应一个值，我们需要构造一个参数数组
    const params = [value, ...fieldvaluelist];

    //构造参数化查询的SQL语句
    const sql = `UPDATE ${tableName} SET ${key} = ? WHERE ${field} IN (?)`;

    // 执行数据库操作
    db.run(sql, params, function (err) {
      if (err) {
        // 错误处理：在控制台打印错误信息，并考虑将错误信息发送到错误监控系统
        console.error(err.message);
        // 这里可以添加错误上报逻辑
        reject(err);
        return;
      }

      // 操作成功，可以添加日志记录逻辑，记录关键操作的成功
      console.log(`Successfully updated data in table ${tableName}`);
      resolve();
    });
  });
}

/**
 * 从指定表格中根据键值对获取数据
 * @param {string} tableName 表格名称
 * @param {string} key 键名
 * @param {string} value 键对应的值
 * @returns {Promise} 返回一个Promise对象，成功时解析为查询到的行数据数组，失败时reject错误对象
 */
async function getDataFromTable(tableName, key, value) {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM ${tableName} WHERE ${key} = ?`, [value], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);

    });
  });
}

async function getDataFromTableRow(tableName, key, value) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM ${tableName} WHERE ${key} = ?`, value, (err, result) => {
      if (err) {
        console.log(err);
        resolve([])
      } else {
        resolve(result ? [result] : []);
      }
    })
  })
}


/**
 * 异步从数据库表中根据多个条件获取数据
 * @param {string} tableName - 表格名称
 * @param {string} key1 - 第一个查询键名
 * @param {any} value1 - 第一个查询键对应的值
 * @param {Array} conditionList - 包含查询条件的数组，每个条件是一个对象，有key和value属性
 * @returns {Promise<Array>} 返回查询结果的数组
 */
async function getMultipleDataFromTable(
  tableName,
  key1,
  value1,
  conditionList
) {
  // 使用提供的表格名、键名和值执行SQL查询
  return new Promise((resolve, reject) => {
    const values = [value1];
    let sql = `SELECT * FROM ${tableName} WHERE ${key1} = ?`;
    for (let i = 0; i < conditionList.length; i++) {
      const { key, value } = conditionList[i];
      sql += ` AND ${key} = ?`;
      values.push(value);
    }
    db.all(sql, values, (err, rows) => {
      if (err) {
        // 查询出错时，拒绝Promise
        reject(err);
      } else {
        // 查询成功时，解决Promise
        resolve(rows);
      }
    });
  });

}

/**
 * 查询表中所有数据
 * @param {*} tableName
 * @returns
 */
function selectTable(tableName, column, sort) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM ${tableName} ORDER BY ${column} ${sort}`,
      function (err, row) {
        if (err) {
          console.error("Error in selectTable:", err.message);
          reject(err);
        } else {
          if (row) {
            resolve(row);
          } else {
            resolve([]);
          }
        }
      }
    );
  });
}

async function deleteTable(tableName) {
  return new Promise((resolve, reject) => {
    db.run(`DROP TABLE IF EXISTS ${tableName}`, function (err) {
      if (err) {
        console.error(err.message);
        reject(err);
      } else {
        console.log(`Table ${tableName} deleted`);
        resolve();
      }
    });
  });
}

/** 
 *  清空表中所有数据
*/
async function clearTable(tableName) {
  return new Promise((resolve, reject) => {
    db.run(`DELETE FROM ${tableName}`, function (err) {
      if (err) {
        console.error(err.message);
        reject(err);
      } else {
        console.log(`Table ${tableName} cleared`);
        resolve();
      }
    });
  });
}

/**
 * 将数据插入或替换到指定的数据库表中。
 * @param {string} tableName - 要操作的表名。
 * @param {Object} data - 要插入或替换的数据对象，其键值对代表表的列和对应的值。
 * @returns {Promise} 返回一个Promise对象，成功时resolve一个包含操作类型和消息的对象，失败时reject一个错误对象。
 */
async function insertOrReplaceToTable(tableName, data) {
  await addColumnsIfNotExist(tableName, [{field: 'msgRiskInfo', type: 'VARCHAR'}])
  return new Promise((resolve, reject) => {
    // 获取数据对象中的所有键
    const keys = Object.keys(data);
    // 获取数据对象中的所有值
    const values = Object.values(data);
    const sql = `INSERT OR REPLACE INTO ${tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
    db.run(sql, values, function (err) {
      if (err) {
        // 如果有错误，打印错误信息
        reject(err);
      } else {
        // console.log('insertOrReplaceToTable success')
        resolve();
      }
    });
  });
}

function getLastItemFromTable(tableName) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM ${tableName} WHERE msgTime IS NOT NULL ORDER BY msgTime DESC LIMIT 1`, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

// page页数, pageSize每页条数
function getGroupInfoTable({
  groupId,
  pageSize = 20, // 设置默认值为 10
  //最老的时间戳
  msgTime = new Date().getTime(),
}) {
  //获取当前时间戳
  const sql = `SELECT 
  gc.*,
  gu.*
  FROM 
  groupChatTable_${groupId} gc 
  LEFT JOIN 
  groupUserTable gu ON gc.senderID = gu.userId AND gu.groupId = ${groupId} 
  WHERE gc.msgTime < ${msgTime}
  ORDER BY gc.msgTime DESC
  LIMIT ${pageSize} 
  `;
  return new Promise((resolve) => {

    db.all(sql, (err, rows) => {
      if (err) {
        console.log('SQLiteUtils getGroupInfo error', err);
        resolve([]);
      } else {
        // 数据进行翻转
        const newRows = rows.reverse()
        resolve(newRows);
      }
    })
  })
};

export function getChatGroupInfoByMsgID({groupId,clientMsgID,locateMsgId}){
  return new Promise((resolve, reject) => {
    // 首先获取指定ID消息的时间戳
    db.get(`SELECT * FROM groupChatTable_${groupId} WHERE clientMsgID = ?`, [locateMsgId], (err, targetMsg) => {
      if (err || !targetMsg) {
        resolve([]);
        return;
      }

      // 获取目标消息前后各5条消息
      const sql = `
        SELECT * FROM (
          SELECT * FROM groupChatTable_${groupId} 
          WHERE msgTime <= ? 
          ORDER BY msgTime DESC 
          LIMIT 10
        )
        UNION ALL
        SELECT * FROM (
          SELECT * FROM groupChatTable_${groupId} 
          WHERE msgTime > ? 
          ORDER BY msgTime ASC 
          LIMIT 10
        )
        ORDER BY msgTime ASC
      `;

      db.all(sql, [targetMsg.msgTime, targetMsg.msgTime], (err, rows) => {
        if (err) {
          console.error('获取上下文消息失败:', err);
          resolve([]);
        } else {
          resolve(rows);
        }
      });
    });
  });
}

export function getChatGroupInfoTableAfter({groupId,msgTime,pageSize=20}){
  return new Promise((resolve) => {
    //获取当前时间戳
    const sql = `SELECT ci.* FROM groupChatTable_${groupId} ci WHERE ci.msgTime > ${msgTime} ORDER BY ci.msgTime ASC LIMIT ${pageSize} `;
    db.all(sql, (err, rows) => {
      if (err) {
        console.log('SQLiteUtils getChatInfoTable error', err);
        resolve([]);
      } else {
        resolve(rows)
      }
    })
  })
}

function getGroupInfoByClientMsgID({
  groupId,
  clientMsgID
}) {
  // 获取当前时间戳
  const sql = `SELECT 
    gc.*,
    gu.userHeadUrl,
    gu.userMarkName,
    gu.userNick
    FROM 
    groupChatTable_${groupId} gc 
    LEFT JOIN 
    groupUserTable gu ON gc.senderID = gu.userId AND gu.groupId = ${groupId} 
    WHERE gc.clientMsgID = ? 
    LIMIT 1
  `;

  return new Promise((resolve, reject) => {
    db.all(sql, [clientMsgID], (err, rows) => {
      if (err) {
        console.log('SQLiteUtils getGroupInfoByClientMsgID error', err);
        reject(err);
      } else {
        // 如果找到记录，返回第一条记录；否则返回空数组
        resolve(rows.length > 0 ? rows : []);
      }
    });
  });
}

function getChatInfoTable({pageSize = 20,msgTime = new Date().getTime(),friendID}) {
  return new Promise((resolve) => {
    //获取当前时间戳
    const sql = `SELECT ci.* FROM friend_msg_${friendID} ci WHERE ci.msgTime < ${msgTime} ORDER BY ci.msgTime DESC LIMIT ${pageSize} `;
    db.all(sql, (err, rows) => {
      if (err) {
        console.log('SQLiteUtils getChatInfoTable error', err);
        resolve([]);
      } else {
        // 数据进行翻转
        const newRows = rows.reverse()
        resolve(newRows);
      }
    })
  })
}

export function getChatInfoTableAfter({pageSize = 20,msgTime = new Date().getTime(),friendID}){
  return new Promise((resolve) => {
    //获取当前时间戳
    const sql = `SELECT ci.* FROM friend_msg_${friendID} ci WHERE ci.msgTime > ${msgTime} ORDER BY ci.msgTime ASC LIMIT ${pageSize} `;
    db.all(sql, (err, rows) => {
      if (err) {
        console.log('SQLiteUtils getChatInfoTable error', err);
        resolve([]);
      } else {
        resolve(rows)
      }
    })
  })
}


export function getChatInfoByMsgID({locateMsgId,friendID}){
  return new Promise((resolve, reject) => {
    // 首先获取指定ID消息的时间戳
    db.get(`SELECT * FROM friend_msg_${friendID} WHERE clientMsgID = ?`, [locateMsgId], (err, targetMsg) => {
      if (err || !targetMsg) {
        resolve([]);
        return;
      }

      // 获取目标消息前后各5条消息
      const sql = `
        SELECT * FROM (
          SELECT * FROM friend_msg_${friendID} 
          WHERE msgTime <= ? 
          ORDER BY msgTime DESC 
          LIMIT 10
        )
        UNION ALL
        SELECT * FROM (
          SELECT * FROM friend_msg_${friendID} 
          WHERE msgTime > ? 
          ORDER BY msgTime ASC 
          LIMIT 10
        )
        ORDER BY msgTime ASC
      `;

      db.all(sql, [targetMsg.msgTime, targetMsg.msgTime], (err, rows) => {
        if (err) {
          console.error('获取上下文消息失败:', err);
          resolve([]);
        } else {
          resolve(rows);
        }
      });
    });
  });
}

/**
 * 检查表中是否存在列，如果不存在，则添加列
 * @param {string} tableName 表名
 * @param {Array} columns 列名和类型[{field: 'msgRiskInfo', type: 'VARCHAR'}]
 * @returns {Promise} 返回一个Promise对象，成功时resolve一个包含操作类型和消息的对象，失败时reject一个错误对象。
 */
function addColumnsIfNotExist(tableName, columns) {
  return new Promise((resolve, reject) => {
      // 检查列是否存在的 SQL 语句
      const checkColumnSql = `
          SELECT sql 
          FROM sqlite_master 
          WHERE type='table' AND name='${tableName}'
      `;

      // 执行检查列是否存在的查询
      db.get(checkColumnSql, (err, row) => {
          if (err) {
              reject(err);
              return;
          }
          if (!row) {
              reject(new Error(`Table ${tableName} does not exist.`));
              return;
          }
          const tableSql = row.sql;

          // 循环处理每个要添加的列
          let promises = columns.map((column) => {
              return new Promise((innerResolve, innerReject) => {
                  const { field, type } = column;
                  if (!tableSql.includes(field)) {
                      // 列不存在，添加列
                      const addColumnSql = `ALTER TABLE ${tableName} ADD COLUMN ${field} ${type}`;
                      db.run(addColumnSql, (err) => {
                          if (err) {
                              innerReject(err);
                          } else {
                              console.log(`Column ${field} added successfully.`);
                              innerResolve();
                          }
                      });
                  } else {
                      // console.log(`Column ${field} already exists.`);
                      innerResolve();
                  }
              });
          });

          // 等待所有列添加操作完成
          Promise.all(promises)
            .then(() => {
                  resolve();
              })
            .catch((error) => {
                  reject(error);
              });
      });
  });
}

export function getTableColumns(tableName){
  return new Promise((resolve,reject)=>{
    const sql = `PRAGMA table_info(${tableName});`;
    db.all(sql, (err, rows) => {
      if (err) reject(err);
      resolve(rows.map(row => row.name));
    });
  })
}

export function addTableColumn(tableName,columnNme,columnType = "TEXT"){
  return new Promise((resolve, reject) => {
    db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnNme} ${columnType}`, (err) => {
      if (err) reject(err);
      console.log(`${tableName} 成功添加字段 ${columnNme}`);
      resolve();
    });
  });
}

export {
  initDB,
  closeDB,
  createTable,
  insertDataToTable,
  deleteDataFromTable,
  updateDataToTable,
  insertColumnToTable,
  getMultipleDataFromTable,
  getDataFromTable,
  updateMultipleDataInTable,
  selectTable,
  deleteTable,
  insertOrReplaceToTable,
  clearTable,
  getLastItemFromTable,
  getDataFromTableRow,
  getGroupInfoTable,
  getChatInfoTable,
  getGroupInfoByClientMsgID,
  addColumnsIfNotExist
};
