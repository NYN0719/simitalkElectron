const { parentPort } = require("worker_threads");
import { sensitiveWordsDbName } from "../SQLite/sensitiveWordsSQLiteManager";
import sqlite from "sqlite3";
import { resolve as pathResolve } from "path";
import { createTableName } from "../SQLite/sensitiveWordsSQLiteManager";
const sqlite3 = sqlite.verbose();
let db = undefined;

async function initDB(userDataPath) {
  return new Promise((resolve, reject) => {
    const dbPath = pathResolve(userDataPath, `${sensitiveWordsDbName}.sqlite`);
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error("Failed to create/open database:", err.message);
        reject(err);
      } else {
        resolve(db);
      }
    });
  });
}


// 插入敏感词
async function insertSensitiveWordsToTable(data) {
  const tableName = createTableName();
  return new Promise((resolve, reject) => {
    if (data.length > 0) {
      db.serialize(() => {
        // 开始事务
        db.run("BEGIN TRANSACTION", (err) => {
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
                // 提交事务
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
}

parentPort.on("message", async (data) => {
  try {
    await initDB(data.userDataPath);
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
