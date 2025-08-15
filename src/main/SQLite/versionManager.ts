import {
  checkAndAddColumnsIfNeeded,
  getDatabaseConnection,
} from "./SQLiteUtils";

// 版本记录接口
interface VersionRecord {
  id: number;
  version: string;
  description: string;
  applied_at: string;
}

/**
 * 数据库版本管理器
 * 用于记录和管理数据库版本信息
 */
class VersionManager {
  tableName = "dbVersionTable";
  fieldsMap = {
    id: "INTEGER PRIMARY KEY AUTOINCREMENT", // 主键，自增ID
    version: "TEXT NOT NULL", // 版本号，如 '1.0.0', '1.0.1' 等
    description: "TEXT", // 版本变更描述，说明本次变更的内容
    applied_at: "DATETIME DEFAULT CURRENT_TIMESTAMP", // 应用时间，记录何时设置了此版本
  };

  private static instance: VersionManager;
  
  static getInstance() {
    if (!VersionManager.instance) {
      VersionManager.instance = new VersionManager();
    }
    return VersionManager.instance;
  }

  /**
   * 创建版本表
   */
  async createTable() {
    const fields = Object.entries(this.fieldsMap)
      .map(([key, type]) => `${key} ${type}`)
      .join(", ");
    const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(${fields})`;
    
    return new Promise<void>((resolve, reject) => {
      const db = getDatabaseConnection();
      db?.run(sql, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
          checkAndAddColumnsIfNeeded(this.tableName, this.fieldsMap);
        }
      });
    });
  }

  /**
   * 获取当前数据库版本
   * @returns 当前版本号，如果没有版本记录则返回null
   */
  async getCurrentVersion(): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const sql = `SELECT version FROM ${this.tableName} ORDER BY applied_at DESC LIMIT 1`;
      const db = getDatabaseConnection();
      db?.get(sql, (err, row: any) => {
        if (err) {
          console.error("获取当前版本失败:", err);
          reject(err);
        } else {
            console.log(22222,row)
          resolve(row ? row.version : null);
        }
      });
    });
  }

  /**
   * 设置版本记录
   * @param version 版本号
   * @param description 版本描述
   */
  async setVersion(version: string, description: string = ""): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const applied_at = Date.now()
      const sql = `INSERT INTO ${this.tableName} (version, description, applied_at) VALUES (?, ?, ?)`;
      const db = getDatabaseConnection();
      db?.run(sql, [version, description,applied_at], (err) => {
        if (err) {
          console.error("设置版本失败:", err);
          reject(err);
        } else {
          console.log(`成功设置版本: ${version} - ${description}`);
          resolve();
        }
      });
    });
  }

  /**
   * 获取所有版本记录
   * @returns 版本记录列表
   */
  async getAllVersions(): Promise<VersionRecord[]> {
    return new Promise((resolve, reject) => {
      const sql = `SELECT * FROM ${this.tableName} ORDER BY applied_at DESC`;
      const db = getDatabaseConnection();
      db?.all(sql, (err, rows) => {
        if (err) {
          console.error("获取版本历史失败:", err);
          reject(err);
        } else {
          resolve(rows as VersionRecord[]);
        }
      });
    });
  }
}

export default VersionManager.getInstance();