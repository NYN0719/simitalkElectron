import { app } from "electron";
import sqlite from "sqlite3";
import { store } from "../ele-store.js";
import { resolve } from "path";
import oneTimeJobs from "../utils/oneTimeJobs.js";
import SessionManager from "./sessionManager";
import GroupUserManager from "./groupUserManager";
import ChatManager from "./chatManager";
const sqlite3 = sqlite.verbose();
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
         // 创建必要表
        console.time('Database initialization'); 
        await SessionManager.createTable();
        await GroupUserManager.createTable();
        await ChatManager.createTable();
       
        // 版本检查和一次性任务
        const currentVersion = store.get("appVersion");
        if(store.get("oneTimeJob") != currentVersion){
          store.set("oneTimeJob",currentVersion);
          oneTimeJobs[currentVersion] && oneTimeJobs[currentVersion](db);
        }

        console.timeEnd('Database initialization'); 
        // 发送初始化完成事件
        event.sender.send('initDB-complete', { success: true });
      } catch (error: any) {
        console.error('Database initialization error:', error);
        event.sender.send('initDB-complete', { success: false, error: error.message });
      }
    }
  });
  return db;
}
function getDatabaseConnection(): sqlite.Database {
  return db as sqlite.Database;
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
  } catch (error: any) {
    console.error("Error in closeDB:", error.message);
    db = undefined;
  }
}
export {
  initDB,
  closeDB,
  getDatabaseConnection
}