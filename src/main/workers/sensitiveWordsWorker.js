const { parentPort } = require("worker_threads");
import { sensitiveWordsDbName } from "../SQLite/sensitiveWordsSQLiteManager";
import sqlite from "sqlite3";
import { resolve } from "path";
import { createTableName } from "../SQLite/sensitiveWordsSQLiteManager";
const sqlite3 = sqlite.verbose();
let db = undefined;
/**
 * [initDB 创建数据库]
 * @param  {type} userID 用户id，每一个用户独立对应一个数据库
 */
function initDB(userDataPath) {
  // 获取应用缓存目录
  const dbPath = resolve(userDataPath, `${sensitiveWordsDbName}.sqlite`);
  // 连接到数据库，如果不存在将会自动创建
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error("Failed to create/open database:", err.message);
    } else {
      console.log("数据库连接成功");
      // createSensitiveWordsTable();
    }
  });
  return db;
}

async function insertSensitiveWordsToTable(data) {
  const tableName = createTableName();
  return new Promise((resolve, reject) => {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const sql = `INSERT INTO ${tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
    db.run(sql, values, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}
// 批量插入敏感词
async function insertSensitiveWordsToTableBatch(data) {
  const tableName = createTableName();
  return new Promise((resolve, reject) => {
    if(data.length > 0){
      // 开始事务
      db.run('BEGIN TRANSACTION', (err) => {
        if (err) {
          reject(err);
          return;
        }

        const keys = Object.keys(data[0])
        const stmt = db.prepare(`INSERT INTO ${tableName} (${keys.join(",")}) VALUES (${keys.map((v) => "?").join(",")})`);
        
        try {
          data.forEach((value) => {
            stmt.run(Object.values(value))
          })
          stmt.finalize()
          
          // 提交事务
          db.run('COMMIT', (err) => {
            if(err){
              reject(err)
            }else{
              resolve()
            }
          })
        } catch (error) {
          // 如果发生错误，回滚事务
          db.run('ROLLBACK', () => {
            reject(error)
          })
        }
      })
    }else{
      resolve()
    }
  });
}

parentPort.on("message", async (data) => {
  if (data.type === "initDB") {
    db = initDB(data.userDataPath);
    console.log('initDB初始化敏感词数据库',db)
  }
  if (data.type === "insertSensitiveWords") {
    try {
      const { words } = data;
      // for (let i = 0; i < words.length; i++) {
      //   await insertSensitiveWordsToTable(words[i]);
      // }
      await insertSensitiveWordsToTableBatch(words)
      parentPort.postMessage({ success: true, text: "敏感词更新成功" });
    } catch (error) {
      console.error("Worker error:", error);
      parentPort.postMessage({ success: false, error: error.message });
    }
  }
});
