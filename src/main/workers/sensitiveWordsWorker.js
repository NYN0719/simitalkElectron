const { parentPort } = require("worker_threads");
import sqlite from "sqlite3";
import { resolve as pathResolve } from "path";
const sqlite3 = sqlite.verbose();
let db = undefined;

const dbName = 'sensitiveWords'
const tableName = 'sensitiveWords'

// 添加重试机制
async function withRetry(operation, maxRetries = 3, delay = 1000) {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (error.message.includes('database is locked')) {
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

async function initDB(userDataPath) {
  return new Promise((resolve, reject) => {
    const dbPath = pathResolve(userDataPath, `${dbName}.sqlite`);
    db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,async (err) => {
      if (err) {
        console.error("Failed to create/open database:", err.message);
        reject(err);
      } else {
        // 设置繁忙超时
        db.configure("busyTimeout", 5000);
        await createSensitiveWordsTable();
        resolve(db);
      }
    });
  });
}
// 创建敏感词表
export async function createSensitiveWordsTable() {
  return new Promise((resolve, reject) => {
    let sql = `CREATE TABLE IF NOT EXISTS ${tableName}(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word VARCHAR,
    typeId INTEGER,
    typeName VARCHAR,
    equalsType INTEGER,
    warnLevel INTEGER,
    threshold INTEGER,
    state INTEGER,
    CONSTRAINT isunone UNIQUE (id))`;

  db.run(sql,(err)=>{
    if(err){
      console.error("Failed to create/open database:", err.message);
      reject(err);
    }else{
      resolve();
    }
  });
})   
}
// 插入敏感词
async function insertSensitiveWordsToTable(data) {
  return withRetry(async () => {
    return new Promise((resolve, reject) => {
      if (data.length > 0) {
        db.serialize(() => {
          db.run("BEGIN IMMEDIATE TRANSACTION", (err) => {
            if (err) {
              console.error("Failed to begin transaction:", err);
              reject(err);
              return;
            }

            const keys = Object.keys(data[0]);
            const stmt = db.prepare(
              `INSERT INTO ${tableName} (${keys.join(",")}) VALUES (${keys.map((v) => "?").join(",")})`
            );

            let hasError = false;
            data.forEach((value) => {
              if (!hasError) {
                stmt.run(Object.values(value), (err) => {
                  if (err) {
                    console.error("Failed to insert data:", err);
                    hasError = true;
                    db.run("ROLLBACK", () => {
                      stmt.finalize();
                      reject(err);
                    });
                  }
                });
              }
            });

            if (!hasError) {
              stmt.finalize((err) => {
                if (err) {
                  console.error("Failed to finalize statement:", err);
                  db.run("ROLLBACK", () => {
                    reject(err);
                  });
                } else {
                  db.run("COMMIT", (err) => {
                    if (err) {
                      console.error("Failed to commit transaction:", err);
                      reject(err);
                    } else {
                      console.log("Transaction committed successfully");
                      resolve();
                    }
                  });
                }
              });
            }
          });
        });
      } else {
        resolve();
      }
    });
  });
}
// 清空敏感词表
export function clearSensitiveWordsTable() {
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
parentPort.on("message", async (data) => {
  try {
    await initDB(data.userDataPath);
    await clearSensitiveWordsTable();
    const { words } = data;
    await insertSensitiveWordsToTable(words);
    parentPort.postMessage({ success: true, text: "敏感词更新成功" });
  } catch (error) {
    console.error("Worker error:", error);
    parentPort.postMessage({ success: false, error: error.message });
  } finally {
    if (db) {
      db.close((err) => {
        if (err) {
          console.error("Failed to close database:", err);
        } else {
          console.log("Database connection closed");
        }
      });
    }
  }
});
