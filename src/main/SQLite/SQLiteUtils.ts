import { app } from "electron";
import sqlite from "sqlite3";
import { store } from "../ele-store.js";
import { resolve } from "path";
import { copyFileSync, unlinkSync, existsSync } from "fs";
import FriendManager from "./friendManager";
import GroupManager from "./groupManager";
import GroupUserManager from "./groupUserManager";
import SessionManager from "./sessionManager";
import VersionManager from "./versionManager";
import CollectionManager from "./collectionManager";

// import {mockInsertData} from './mockData'
import BlacklistManager from "./blacklistManager";
import oneTimeJobs from "../utils/oneTimeJobs.js";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";
import { updateSessionList } from "../trayUtils";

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
      event.sender.send("initDB-complete", {
        success: false,
        error: err.message,
      });
      updateSessionList();
    } else {
      try {
        console.log("数据库链接成功");
        let backupPath = "";
        console.time("Database initialization");
        const hasMsgTable = await checkHasMsgTable();
        console.log("hasMsgTable", hasMsgTable);
        // 没有hasMsgTable，需要迁移
        await notifyRenderer("checkMigrationNeeded", !hasMsgTable);
        // 删除空表
        await deleteEmptyTablesOptimized();
        // 创建必要表
        await Promise.all([
          SessionManager.createTable(),
          GroupUserManager.createTable(),
          ChatManager.createTable(),
          FriendManager.createTable(),
          BlacklistManager.createTable(),
          GroupManager.createTable(),
          VersionManager.createTable(),
          CollectionManager.createTable(),
        ]);

        const version = await VersionManager.getCurrentVersion();
        if (!version) {
          VersionManager.setVersion(
            "2.0",
            `
            1、将旧的数据迁移到msgTable
            2、删除原本每个用户和群建的表
            3、新增versionTable管理数据库版本
            `
          );
        }
        const oldTables = await getAllOldChatTableNames();
        if (oldTables.length) {
          try {
            backupPath = backupDatabase(dbPath);
          } catch (backupError) {
            console.error("❌ 数据库备份失败，跳过迁移:", backupError);
            return;
          }
          console.time("表迁移时间");
          let migrationSuccess = false;
          try {
            console.log(`开始迁移旧数据用户${userid}'`);
            // 使用智能迁移助手
            const { performSmartMigration } = await import("./tableMigration");
            const result: any = await performSmartMigration();
            console.log("迁移结果", result.message);
            console.log(`用户${userid} ✅迁移旧数据完成`);
            if (!result.success && result.errors.length > 0) {
              console.warn("迁移错误详情:", result.errors.slice(0, 3));
            }
            migrationSuccess = result.success;
          } catch (migrationError) {
            console.error("❌ 智能迁移失败:", migrationError);
            migrationSuccess = false;
          }
          notifyRenderer("data-update-percentage", 100);
          console.timeEnd("表迁移时间");

          // 迁移成功后删除备份
          if (migrationSuccess && backupPath) {
            // deleteBackup(backupPath);
          } else if (backupPath) {
            console.log(`⚠️ 迁移未完全成功，保留备份文件: ${backupPath}`);
          }
        } else {
          console.log("✅无需迁移旧数据");
          const isNeedRebuildMsgTable = await ChatManager.checkClientMsgIsUnique()
          console.log("检查是否需要重构新表",isNeedRebuildMsgTable);
          if(isNeedRebuildMsgTable){
            backupPath = backupDatabase(dbPath);
            await ChatManager.rebuildMsgTable()
          }
        }
        // 清洗之前错误的文件数据
        await ChatManager.cleanFileData()
        // 回填文章消息的 msgTime（历史数据可能为空）
        await ChatManager.backfillArticleMsgTime()
        // 版本检查和一次性任务
        const currentVersion = store.get("appVersion");
        if (store.get("oneTimeJob") != currentVersion) {
          store.set("oneTimeJob", currentVersion);
          oneTimeJobs[currentVersion] && oneTimeJobs[currentVersion](db);
        }
        console.timeEnd("Database initialization");
        // await mockInsertData()
        // 发送初始化完成事件
        event.sender.send("initDB-complete", { success: true });
      } catch (error: any) {
        console.error("Database initialization error:", error);
        event.sender.send("initDB-complete", {
          success: false,
          error: error.message,
        });
      }
    }
  });
}

export function getDatabaseConnection() {
  return db;
}

/**
 * 备份数据库文件
 * @param dbPath 数据库文件路径
 * @returns 备份文件路径
 */
function backupDatabase(dbPath: string): string {
  const backupPath = `${dbPath}.backup_${Date.now()}`;
  try {
    if (existsSync(dbPath)) {
      copyFileSync(dbPath, backupPath);
      console.log(`✅ 数据库备份成功: ${backupPath}`);
      return backupPath;
    } else {
      console.warn(`⚠️ 数据库文件不存在: ${dbPath}`);
      return "";
    }
  } catch (error: any) {
    console.error(`❌ 数据库备份失败: ${error.message}`);
    throw error;
  }
}

/**
 * 删除备份文件
 * @param backupPath 备份文件路径
 */
function deleteBackup(backupPath: string): void {
  try {
    if (backupPath && existsSync(backupPath)) {
      unlinkSync(backupPath);
      console.log(`✅ 备份文件删除成功: ${backupPath}`);
    } else {
      console.warn(`⚠️ 备份文件不存在或路径为空: ${backupPath}`);
    }
  } catch (error: any) {
    console.error(`❌ 删除备份文件失败: ${error.message}`);
  }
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
    });
  } catch (error: any) {
    console.error("Error in closeDB:", error.message);
    db = undefined;
  }
}

// 获取所有聊天表名
function getAllOldChatTableNames(): Promise<string[]> {
  let sql = `SELECT name FROM sqlite_master 
       WHERE type='table' AND 
       (name LIKE 'friend_msg_%' OR name LIKE 'groupChatTable_%')`;
  return new Promise<string[]>((resolve, reject) => {
    db?.all(sql, (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map((row: any) => row.name));
    });
  });
}
// 检查是否有msgTable 表
function checkHasMsgTable() {
  return new Promise((resolve) => {
    console.time("检查msgTable耗时");
    console.log("开始查询");

    // 先尝试最简单的方法：直接查询 PRAGMA table_info
    db?.get("PRAGMA table_info(msgTable)", (err, row) => {
      console.timeEnd("检查msgTable耗时");

      if (err) {
        console.warn("检查msgTable时出现错误:", err.message);
        resolve(false);
      } else {
        const exists = !!row;
        console.log(exists ? "找到msgTable表" : "msgTable表不存在");
        resolve(exists);
      }
    });
  });
}

async function checkAndAddColumnsIfNeeded(
  tableName: string,
  columnsMap: Record<string, string>
) {
  // 查询表结构，获取已有字段
  const getColumnsSql = `PRAGMA table_info(${tableName})`;
  const existingColumns: string[] = await new Promise((resolve, reject) => {
    db?.all(getColumnsSql, (err, rows) => {
      if (err) {
        console.error("checkAndAddColumnsIfNeeded PRAGMA error:", err);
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
}
/**
 * 快速批量删除空表 - 优化版本
 * 使用COUNT查询和批量删除，避免锁定问题
 */
async function deleteEmptyTablesOptimized() {
  console.log("开始删除旧的表");
  const tables = await getAllOldChatTableNames();
  if (!tables.length) {
    console.log("没有找到聊天表");
    console.log("结束删除旧的表");
    return { deleted: 0, errors: 0 };
  }

  console.log(`开始检查 ${tables.length} 个表...`);
  console.time("删除空表总时间");

  // 分批处理，避免长时间锁定
  const batchSize = 100;
  const batches = chunkArray(tables, batchSize);

  let totalDeleted = 0;
  let totalErrors = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(
      `处理第 ${i + 1}/${batches.length} 批，包含 ${batch.length} 个表`
    );

    const result = await processBatchForDeletion(batch);
    totalDeleted += result.deleted;
    totalErrors += result.errors;

    // 批次间短暂延迟，避免CPU占用过高
    if (i < batches.length - 1) {
      await sleep(5);
    }
  }

  // 删除完成后优化数据库
  await optimizeDatabaseAfterDeletion();

  console.timeEnd("删除空表总时间");
  console.log(`删除完成: 删除了 ${totalDeleted} 个空表，${totalErrors} 个错误`);

  return { deleted: totalDeleted, errors: totalErrors };
}
/**
 * 处理单个批次的表删除
 */
async function processBatchForDeletion(tables: string[]) {
  // 第一步：并发检查哪些表是空的
  const emptyTables = await findEmptyTablesInBatch(tables);

  if (!emptyTables.length) {
    return { deleted: 0, errors: 0 };
  }

  // 第二步：批量删除空表
  return await deleteTablesInTransaction(emptyTables);
}

/**
 * 并发检查批次中的空表
 */
async function findEmptyTablesInBatch(tables: string[]): Promise<string[]> {
  const checkPromises = tables.map((tableName) => checkIfTableEmpty(tableName));
  const results = await Promise.allSettled(checkPromises);

  const emptyTables: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value) {
      emptyTables.push(tables[index]);
    }
  });

  return emptyTables;
}

/**
 * 检查单个表是否为空 - 使用COUNT优化
 */
async function checkIfTableEmpty(tableName: string): Promise<boolean> {
  return new Promise((resolve) => {
    // 使用COUNT(1)比SELECT *更快，且只返回数量
    db?.get(
      `SELECT COUNT(1) as count FROM ${tableName} LIMIT 1`,
      (err, row: any) => {
        if (err) {
          console.warn(`检查表 ${tableName} 失败:`, err.message);
          resolve(false); // 出错时不删除
        } else {
          resolve(row.count === 0);
        }
      }
    );
  });
}

/**
 * 在事务中批量删除表
 */
async function deleteTablesInTransaction(tables: string[]) {
  if (!tables.length) return { deleted: 0, errors: 0 };

  return new Promise<{ deleted: number; errors: number }>((resolve) => {
    let deleted = 0;
    let errors = 0;

    db?.serialize(() => {
      db?.run("BEGIN IMMEDIATE TRANSACTION");

      let completed = 0;
      let hasError = false;

      const handleCompletion = (tableName: string, err?: Error) => {
        if (err) {
          console.warn(`删除表 ${tableName} 失败:`, err.message);
          errors++;
        } else {
          deleted++;
        }

        completed++;
        if (completed === tables.length) {
          if (hasError) {
            db?.run("ROLLBACK", () => {
              resolve({ deleted: 0, errors: tables.length });
            });
          } else {
            db?.run("COMMIT", (commitErr) => {
              if (commitErr) {
                console.error("删除表事务提交失败:", commitErr);
                resolve({ deleted: 0, errors: tables.length });
              } else {
                resolve({ deleted, errors });
              }
            });
          }
        }
      };

      // 批量执行删除
      tables.forEach((tableName) => {
        db?.run(`DROP TABLE IF EXISTS ${tableName}`, (err: Error) => {
          handleCompletion(tableName, err);
        });
      });
    });
  });
}

/**
 * 删除后的数据库优化
 */
async function optimizeDatabaseAfterDeletion() {
  const optimizationTasks = [
    "PRAGMA optimize",
    "VACUUM", // 回收空间
    "PRAGMA wal_checkpoint(TRUNCATE)", // 清理WAL文件
  ];

  for (const task of optimizationTasks) {
    try {
      await new Promise<void>((resolve) => {
        db?.run(task, (err) => {
          if (err) {
            console.warn(`优化任务 ${task} 失败:`, err.message);
          } else {
            console.log(`完成优化: ${task}`);
          }
          resolve();
        });
      });
    } catch (error) {
      console.warn(`优化任务异常 ${task}:`, error);
    }
  }
}

/**
 * 数组分块工具函数
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 异步延迟工具函数
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export {
  initDB,
  closeDB,
  getAllOldChatTableNames,
  checkAndAddColumnsIfNeeded,
  deleteEmptyTablesOptimized,
  backupDatabase,
  deleteBackup,
  checkHasMsgTable,
};
