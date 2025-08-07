import { app } from "electron";
import sqlite from "sqlite3";
import { store } from "../ele-store.js";
import { resolve } from "path";
import { createSessionTable } from "./sessionSQLiteManager.js";
import FriendManager from "./friendManager";
import GroupManager from "./groupManager";
import GroupUserManager from "./groupUserManager";
import oneTimeJobs from "../utils/oneTimeJobs.js";
import { userStore } from '../ipcMain/ipcMainUserStore.js'

const sqlite3 = sqlite.verbose();
import ChatManager from "./chatManager.js";
let db: sqlite.Database | undefined = undefined;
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
      event.sender.send('initDB-complete', { success: false, error: err.message });
    } else {
      try {
        console.time('Database initialization'); 
        // 创建必要表
        await Promise.all([
          createSessionTable(),
          GroupUserManager.createTable(),
          ChatManager.createTable(),
          FriendManager.createTable(),
          GroupManager.createTable(),
        ]);
        // await ChatManager.rebuildMsgTableWithUnique();
        const tansformTableStatus = userStore.getState("tansformTableStatus") || 0;
        if(tansformTableStatus == 0){
          console.time('表迁移时间')
          await importAllChatTablesToMsgTable()
          console.timeEnd('表迁移时间')
          console.log('表迁移成功')
        }
        userStore.updateState("tansformTableStatus",1);
        // 版本检查和一次性任务
        const currentVersion = store.get("appVersion");
        if(store.get("oneTimeJob") != currentVersion){
          store.set("oneTimeJob",currentVersion);
          oneTimeJobs[currentVersion] && oneTimeJobs[currentVersion](db);
        }
        console.timeEnd('Database initialization'); 
        // 发送初始化完成事件
        event.sender.send('initDB-complete', { success: true });
      } catch (error:any) {
        console.error('Database initialization error:', error);
        event.sender.send('initDB-complete', { success: false, error: error.message });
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
  } catch (error:any) {
    console.error("Error in closeDB:", error.message);
    db = undefined;
  }
}

/**
 * [createTable 创建表]
 * @param  {string} sql sql语句
 */
function createTable(sql:string) {
  return new Promise<void>((resolve, reject) => {
    db?.run(sql, (err) => {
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
async function insertDataToTable(tableName:string, data:any) {
  return new Promise<void>((resolve, reject) => {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const sql = `INSERT INTO ${tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
    db?.run(sql, values, function (err) {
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
  return new Promise<void>((resolve, reject) => {
    db?.run(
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
  return new Promise<void>((resolve, reject) => {
    // 获取数据对象中的所有键
    const keys = Object.keys(data);
    // 获取数据对象中的所有值
    const values = Object.values(data);
    // 构造SQL语句，使用占位符以防止SQL注入
    const sql = `UPDATE ${tableName} SET ${keys.map((k) => `${k} = ?`).join(",")} WHERE ${key} = ?`;
    // 执行SQL语句
    db?.run(sql, [...values, value], function (err) {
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
  return new Promise<void>((resolve, reject) => {
    db?.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}`, function (err) {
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
 * 从指定表格中根据键值对获取数据
 * @param {string} tableName 表格名称
 * @param {string} key 键名
 * @param {string} value 键对应的值
 * @returns {Promise} 返回一个Promise对象，成功时解析为查询到的行数据数组，失败时reject错误对象
 */
async function getDataFromTable(tableName, key, value) {
  return new Promise((resolve, reject) => {
    db?.all(`SELECT * FROM ${tableName} WHERE ${key} = ?`, [value], (err, rows) => {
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
    db?.get(`SELECT * FROM ${tableName} WHERE ${key} = ?`, value, (err, result) => {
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
    db?.all(sql, values, (err, rows) => {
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
    db?.all(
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
  return new Promise<void>((resolve, reject) => {
    db?.run(`DROP TABLE IF EXISTS ${tableName}`, function (err) {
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
 * 将数据插入或替换到指定的数据库表中。
 * @param {string} tableName - 要操作的表名。
 * @param {Object} data - 要插入或替换的数据对象，其键值对代表表的列和对应的值。
 * @returns {Promise} 返回一个Promise对象，成功时resolve一个包含操作类型和消息的对象，失败时reject一个错误对象。
 */
async function insertOrReplaceToTable(tableName, data) {
  return new Promise<void>((resolve, reject) => {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const sql = `INSERT OR REPLACE INTO ${tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
    db?.run(sql, values, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export function getTableColumns(tableName){
  return new Promise((resolve,reject)=>{
    const sql = `PRAGMA table_info(${tableName});`;
    db?.all(sql, (err, rows) => {
      if (err) reject(err);
      resolve(rows.map((row:any) => row.name));
    });
  })
}


// 获取所有表名 type = 'all' 获取所有表名 type = 'group' 获取所有群聊表名 type = 'friend' 获取所有好友表名
function getAllChatTableNames(type = 'all'):Promise<string[]>{
  let sql = `SELECT name FROM sqlite_master 
       WHERE type='table' AND 
       (name LIKE 'friend_msg_%' OR name LIKE 'groupChatTable_%')`
  if(type == 'group'){
    sql = `SELECT name FROM sqlite_master 
       WHERE type='table' AND 
       (name LIKE 'groupChatTable_%')`
  }
  if(type == 'friend'){
    sql = `SELECT name FROM sqlite_master 
       WHERE type='table' AND 
       (name LIKE 'friend_msg_%')`
  }
  return new Promise<string[]>((resolve, reject) => {
    db?.all(
      sql,
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map((row:any) => row.name));
      }
    );
  })
}

/**
 * 将所有聊天相关表(friend_msg_xxx, groupChatTable_xxx)的数据导入到msgTable
 * 使用事务和prepare语句批量插入以提升速度
 */
async function importAllChatTablesToMsgTable() {
  const tables = await getAllChatTableNames();
  await new Promise<void>((resolve, reject) => {
    db?.serialize(() => {
      db?.run('PRAGMA synchronous = OFF');
      db?.run('BEGIN TRANSACTION');
      const stmt = db?.prepare(
        `INSERT OR IGNORE INTO msgTable (
          sessionID,chatType, clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgRiskInfo, msgContent, messageTranslateContent, messageTranslateStatus, callIdList,isUnread
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      (async () => {
        for (const table of tables) {
          let sessionID = table.split('_').pop();
          let chatType = table.includes('groupChat') ? 1 : 0;
          const rows = await new Promise<any[]>((res) => {
            db?.all(`SELECT * FROM ${table}`, (err, rows) => {
              if (err) res([]);
              else res(rows);
            });
          });

          for (const row of rows) {
            stmt?.run([
              sessionID,
              chatType,
              row.clientMsgID  || 'clientMsgID_'+new Date().getTime(),
              row.serverMsgID || null,
              row.senderID || null,
              row.msgBelong,
              row.msgType,
              row.msgState || null,
              row.msgTime || null,
              row.msgRiskInfo || null,
              row.msgContent || null,
              row.messageTranslateContent || null,
              row.messageTranslateStatus || null,
              row.callIdList || row.callIDList || null,
              0
            ]);
          }
        }
        stmt?.finalize();
        try {
          db?.run('COMMIT', resolve);
        } catch (error) {
          console.log(333,error)
        }
       
      })();
    });
  });
}

async function checkAndAddColumnsIfNeeded(tableName:string,columnsMap: Record<string, string>) {
  // 查询表结构，获取已有字段
  const getColumnsSql = `PRAGMA table_info(${tableName})`;
  const existingColumns: string[] = await new Promise((resolve, reject) => {
      db?.all(getColumnsSql, (err, rows) => {
          if (err) {
              console.error('checkAndAddColumnsIfNeeded PRAGMA error:', err);
              reject(err);
          } else {
              resolve(rows.map((row: any) => row.name));
          }
      });
  });
  for (const column in columnsMap) {
      if (existingColumns.includes(column)) {
          continue; // 已存在则跳过
      }
      const sql = `ALTER TABLE ${tableName} ADD COLUMN ${column} ${columnsMap[column]}`;
      await new Promise<void>((resolve, reject) => {
          db?.run(sql, (err) => {
              if (err) {
                  console.error(`checkAndAddColumnsIfNeeded error:`, err);
                  reject(err);
              } else {
                  resolve();
              }
          });
      });
  }
}export {
  initDB,
  closeDB,
  createTable,
  insertDataToTable,
  deleteDataFromTable,
  updateDataToTable,
  insertColumnToTable,
  getMultipleDataFromTable,
  getDataFromTable,
  selectTable,
  deleteTable,
  insertOrReplaceToTable,
  getDataFromTableRow,
  getAllChatTableNames,
  checkAndAddColumnsIfNeeded
};