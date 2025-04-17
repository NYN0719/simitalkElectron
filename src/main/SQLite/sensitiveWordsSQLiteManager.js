
import sqlite from "sqlite3";
import { resolve } from "path";
import { app } from "electron";
const sqlite3 = sqlite.verbose();

export const sensitiveWordsDbName = "sensitiveWords";
export function createTableName() {
  return `sensitiveWords`;
}
let db = undefined;
// 
// {
//   "id": 16342,
//   "word": "gg",
//   "typeId": 5,
//   "typeName": "辱骂",
//   "equalsType": 0,
//   "warnLevel": 1,
//   "threshold": 2,
//   "state": 1
// }
/**
 * [createSensitiveWordsTable 创建敏感词表]
 *
 * {[id]}                 [主键]
 * {[word]}               [敏感词]
 * {[typeId]}             [类型ID]
 * {[typeName]}           [类型名称]
 * {[equalsType]}         [等于类型]
 * {[warnLevel]}          [预警级别]
 * {[threshold]}          [阈值]
 * {[state]}              [状态]    

 */

// 创建敏感词数据库
export const initSensitiveWordsDb = () => {
  const userDataPath = app.getPath("userData");
  const dbPath = resolve(userDataPath, `${sensitiveWordsDbName}.sqlite`);
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error("Failed to create/open database:", err.message);
    } else {
      createSensitiveWordsTable();
    }
  });
  return db;
}

export async function createSensitiveWordsTable() {
  let sql = `CREATE TABLE IF NOT EXISTS ${createTableName()}(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word VARCHAR,
    typeId INTEGER,
    typeName VARCHAR,
    equalsType INTEGER,
    warnLevel INTEGER,
    threshold INTEGER,
    state INTEGER,
    CONSTRAINT isunone UNIQUE (id))`;

  db.run(sql);
}

/**
 * 异步将敏感词信息插入到表中。
 * @param {Object} data - 包含 的对象。
 */
export function insertSensitiveWordsToTable(data) {
  const tableName = createTableName();
  return  new Promise((resolve, reject) => {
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

// 清空敏感词表
export function clearSensitiveWordsTable() {
  const tableName = createTableName();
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

// 获取所有敏感词
export async function getSensitiveWordsAllFromTable() {
  const tableName = createTableName();
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM ${tableName}`,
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
