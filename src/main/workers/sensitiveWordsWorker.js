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

parentPort.on("message", async (data) => {
  if (data.type === "initDB") {
    db = initDB(data.userDataPath);
  }
  if (data.type === "insertSensitiveWords") {
    try {
      const { words } = data;
      for (let i = 0; i < words.length; i++) {
        await insertSensitiveWordsToTable(words[i]);
      }
      parentPort.postMessage({ success: true, text: "敏感词更新成功" });
    } catch (error) {
      console.error("Worker error:", error);
      parentPort.postMessage({ success: false, error: error.message });
    }
  }
});
