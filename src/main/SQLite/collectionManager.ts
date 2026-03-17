import {
  checkAndAddColumnsIfNeeded,
  getDatabaseConnection,
} from "./SQLiteUtils";

interface CollectionDataStruct {
  id?: number;
  sendUserId: number; // 发送者用户ID
  userId: number; // 收藏者用户ID
  fileName: string; // 文件名
  fileType: string; // 文件类型
  fileSizeStr: string; // 文件大小字符串
  fileSize?: number; // 文件大小
  oriFileUrl: string; // 原始文件URL
  fileUrl?: string; // 文件URL
  linkIconUrl?: string; // 链接图标URL
  content?: string; // 内容
  width?: string; // 宽度
  height?: string; // 高度
  createTime: string; // 创建时间
  operateTime?: string; // 操作时间
  sendUserName: string; // 发送者用户名
  extractChatContent?: string; // 提取的聊天内容
  extractUserName?: string; // 提取的用户名
  chatContent?:string;
  firstChatMessage?: string; // 第一条聊天消息
  iconType?: string; // 图标类型
  isDeleted: boolean; // 是否删除
  messageOrigin?: string | null; // 转发来源作者（JSON字符串）
}

class CollectionManager {
  private tableName: string = "collectionTable";
  private static instance: CollectionManager;

  // 表的字段
  fieldsMap = {
    id: "INTEGER",
    sendUserId: "INTEGER",
    userId: "INTEGER",
    fileName: "VARCHAR",
    fileType: "VARCHAR",
    fileSizeStr: "VARCHAR",
    fileSize: "INTEGER",
    oriFileUrl: "TEXT",
    fileUrl: "TEXT",
    linkIconUrl: "TEXT",
    content: "TEXT",
    width: "VARCHAR",
    height: "VARCHAR",
    createTime: "VARCHAR",
    operateTime: "VARCHAR",
    sendUserName: "VARCHAR",
    extractChatContent: "TEXT",
    extractUserName: "VARCHAR",
    chatContent:"VARCHAR",
    firstChatMessage: "TEXT",
    iconType: "VARCHAR",
    isDeleted: "INTEGER",
    videoImageLocalUrl: "VARCHAR", //以下是新增字段
    videoImageDownloadStatus: "VARCHAR",
    localUrl: "VARCHAR",
    downloadStatus: "VARCHAR",
    messageOrigin: "TEXT",
  };

  constructor() {}

  static getInstance() {
    if (!CollectionManager.instance) {
      CollectionManager.instance = new CollectionManager();
    }
    return CollectionManager.instance;
  }

  async createTable() {
    const createTableSql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
      id INTEGER PRIMARY KEY UNIQUE,
      sendUserId INTEGER,
      userId INTEGER,
      fileName VARCHAR,
      fileType VARCHAR,
      fileSizeStr VARCHAR,
      fileSize INTEGER,
      oriFileUrl TEXT,
      fileUrl TEXT,
      linkIconUrl TEXT,
      content TEXT,
      width VARCHAR,
      height VARCHAR,
      createTime VARCHAR,
      operateTime VARCHAR,
      sendUserName VARCHAR,
      extractChatContent TEXT,
      extractUserName VARCHAR,
      chatContent VARCHAR,
      firstChatMessage TEXT,
      iconType VARCHAR,
      isDeleted INTEGER DEFAULT 0,
      videoImageLocalUrl VARCHAR,
      videoImageDownloadStatus VARCHAR,
      localUrl VARCHAR,
      downloadStatus VARCHAR
    )`;

    const db = getDatabaseConnection();
    return new Promise<void>((resolve, reject) => {
      db?.run(createTableSql, (err) => {
        if (err) {
          reject(err);
        } else {
          checkAndAddColumnsIfNeeded(this.tableName, this.fieldsMap);
          resolve();
        }
      });
    });
  }

  // 添加收藏
  async addCollection(item: CollectionDataStruct): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const sql = `INSERT OR REPLACE INTO ${this.tableName} 
        (id,sendUserId, userId, fileName, fileType, fileSizeStr, fileSize, oriFileUrl, fileUrl, linkIconUrl, content, width, height, createTime, operateTime, sendUserName, extractChatContent, extractUserName,chatContent, firstChatMessage, iconType, isDeleted, downloadStatus, messageOrigin) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

      const params = [
        item.id || null,
        item.sendUserId,
        item.userId,
        item.fileName || "",
        item.fileType || "",
        item.fileSizeStr || "",
        item.fileSize || null,
        item.oriFileUrl || "",
        item.fileUrl || "",
        item.linkIconUrl || "",
        item.content || "",
        item.width || "",
        item.height || "",
        item.createTime,
        item.operateTime || null,
        item.sendUserName,
        item.extractChatContent || null,
        item.extractUserName || null,
        item.chatContent || null,
        item.firstChatMessage || null,
        item.iconType || null,
        item.isDeleted ? 1 : 0,
        "silence",
        item.messageOrigin || null,
      ];

      const db = getDatabaseConnection();
      db?.run(sql, params, function (err) {
        if (err) {
          console.error("addCollection error:", err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
  // 批量插入
  async batchAddCollection(items: CollectionDataStruct[]): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const db = getDatabaseConnection();
      db?.serialize(() => {
        // 使用 UPSERT 语法，保留指定字段的原值
        const upsertSql = `INSERT INTO ${this.tableName} 
          (id, sendUserId, userId, fileName, fileType, fileSizeStr, fileSize, oriFileUrl, fileUrl, linkIconUrl, content, width, height, createTime, operateTime, sendUserName, extractChatContent, extractUserName,chatContent, firstChatMessage, iconType, isDeleted, messageOrigin)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            sendUserId = excluded.sendUserId,
            userId = excluded.userId,
            fileName = excluded.fileName,
            fileType = excluded.fileType,
            fileSizeStr = excluded.fileSizeStr,
            fileSize = excluded.fileSize,
            oriFileUrl = excluded.oriFileUrl,
            fileUrl = excluded.fileUrl,
            linkIconUrl = excluded.linkIconUrl,
            content = excluded.content,
            width = excluded.width,
            height = excluded.height,
            createTime = excluded.createTime,
            operateTime = excluded.operateTime,
            sendUserName = excluded.sendUserName,
            extractChatContent = excluded.extractChatContent,
            extractUserName = excluded.extractUserName,
            firstChatMessage = excluded.firstChatMessage,
            iconType = excluded.iconType,
            isDeleted = excluded.isDeleted,
            messageOrigin = COALESCE(excluded.messageOrigin, messageOrigin)`;

        let completedCount = 0;
        const totalCount = items.length;

        items.forEach((item) => {
          const params = [
            item.id || null,
            item.sendUserId,
            item.userId,
            item.fileName || "",
            item.fileType || "",
            item.fileSizeStr || "",
            item.fileSize || null,
            item.oriFileUrl || "",
            item.fileUrl || "",
            item.linkIconUrl || "",
            item.content || "",
            item.width || "",
            item.height || "",
            item.createTime,
            item.operateTime || null,
            item.sendUserName,
            item.extractChatContent || null,
            item.extractUserName || null,
            item.chatContent || null,
            item.firstChatMessage || null,
            item.iconType || null,
            item.isDeleted ? 1 : 0,
            item.messageOrigin || null,
          ];

          db?.run(upsertSql, params, function (err) {
            if (err) {
              console.error("batchAddCollection error:", err);
              reject(err);
              return;
            }

            completedCount++;
            if (completedCount === totalCount) {
              resolve();
            }
          });
        });

        // 如果没有数据需要处理，直接resolve
        if (totalCount === 0) {
          resolve();
        }
      });
    });
  }

  // 删除收藏
  async removeCollection(id: number): Promise<void> {
    const sql = `UPDATE ${this.tableName} SET isDeleted = 1 WHERE id = ?`;
    const db = getDatabaseConnection();
    return new Promise<void>((resolve, reject) => {
      db?.run(sql, [id], function (err) {
        if (err) {
          console.error("removeCollection error:", err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  // 获取收藏列表
  async getCollectionListByType(
    fileType: string = "all"
  ): Promise<CollectionDataStruct[]> {
    let whereClause = "WHERE isDeleted = 0";
    const queryParams: any[] = [];

    // 按文件类型筛选
    if (fileType && fileType != "all") {
      // 第一版逻辑，按照微信 最近使用，判断逻辑operateTime和createTime 都存在且不相等 
      // 第二版逻辑，最近使用的时间是createTime和operateTime中最大的那个，渲染进程处理
      if (fileType == "recent") {
        // whereClause +=
        //   " AND (operateTime IS NOT NULL AND createTime IS NOT NULL AND operateTime != createTime)";
      } else if(fileType == "message"){
        // 9 和 10 类型
        whereClause += " AND (fileType = '9' OR fileType = '10')";
      } else if(fileType == "7"){
        whereClause += " AND (fileType = '0' OR fileType = '1' OR fileType = '2' OR fileType = '3' OR fileType = '4' OR fileType = '5' OR fileType = '7')";
      } else {
        if (fileType == "6") {
          // 图片与视频包含类型6和12
          whereClause += " AND (fileType = '6' OR fileType = '12')";
        } else {
          whereClause += " AND fileType = ?";
          queryParams.push(fileType);
        }
      }
    }

    const sql = `SELECT * FROM ${this.tableName} ${whereClause} ORDER BY 
      CASE WHEN operateTime IS NOT NULL THEN operateTime ELSE createTime END DESC`;

    const db = getDatabaseConnection();

    return new Promise((resolve, reject) => {
      db?.all(sql, queryParams, (err, rows: any[]) => {
        if (err) {
          console.error("getCollectionList error:", err);
          reject(err);
        } else {
          // 转换数据类型
          const collections = rows.map((row) => ({
            ...row,
            isDeleted: row.isDeleted === 1,
          }));
          resolve(collections);
        }
      });
    });
  }

  // 更新操作时间
  async updateOperateTime(id: number): Promise<void> {
    const operateTime = new Date()
      .toISOString()
      .replace("T", " ")
      .substring(0, 19);
    const sql = `UPDATE ${this.tableName} SET operateTime = ? WHERE id = ? AND isDeleted = 0`;
    const db = getDatabaseConnection();

    return new Promise<void>((resolve, reject) => {
      db?.run(sql, [operateTime, id], function (err) {
        if (err) {
          console.error("updateOperateTime error:", err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  // 更新数据根据id
  async updateCollectionById(
    id: number,
    data: CollectionDataStruct
  ): Promise<void> {
    const keys = Object.keys(this.fieldsMap);
    const updateObj = {};
    Object.keys(data).forEach((key) => {
      if (keys.includes(key)) {
        updateObj[key] = data[key];
      }
    });
    const sql = `UPDATE ${this.tableName} SET ${Object.keys(updateObj)
      .map((key) => `${key} = ?`)
      .join(",")} WHERE id = ?`;
    const db = getDatabaseConnection();
    return new Promise<void>((resolve, reject) => {
      db?.run(sql, [...Object.values(updateObj), id], function (err) {
        if (err) {
          console.error("updateCollectionById error:", err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
  // 获取type 6 和 12 的数据
  async getMediaList(){
    const sql = `SELECT * FROM ${this.tableName} WHERE fileType IN ('6', '12') AND isDeleted = 0 ORDER BY
      CASE WHEN operateTime IS NOT NULL THEN operateTime ELSE createTime END DESC`;
    const db = getDatabaseConnection();
    return new Promise((resolve, reject) => {
      db?.all(sql, (err, rows: any[]) => {
        if (err) {
          console.error("getMediaList error:", err);
          reject(err);
        } else {
          // 转换数据类型
          const collections = rows.map((row) => ({
            ...row,
            isDeleted: row.isDeleted === 1,
          }));
          resolve(collections);
        }
      });
    });
  }

  // 根据ID获取单个收藏记录
  async getCollectionById(id: number): Promise<CollectionDataStruct | null> {
    const sql = `SELECT * FROM ${this.tableName} WHERE id = ? AND isDeleted = 0`;
    const db = getDatabaseConnection();
    
    return new Promise((resolve, reject) => {
      db?.get(sql, [id], (err, row: any) => {
        if (err) {
          console.error("getCollectionById error:", err);
          reject(err);
        } else {
          if (row) {
            // 转换数据类型
            const collection = {
              ...row,
              isDeleted: row.isDeleted === 1,
            };
            resolve(collection);
          } else {
            resolve(null);
          }
        }
      });
    });
  }
  // 获取全部数据 未删除的数据
  async getAllCollectionList(){
    const sql = `SELECT * FROM ${this.tableName} WHERE isDeleted = 0 ORDER BY
      CASE WHEN operateTime IS NOT NULL THEN operateTime ELSE createTime END DESC`;
    const db = getDatabaseConnection();
    return new Promise((resolve, reject) => {
      db?.all(sql, (err, rows: any[]) => {
        if (err) {
          console.error("getAllCollectionList error:", err);
          reject(err);
        } else {
          // 转换数据类型
          const collections = rows.map((row) => ({
            ...row,
            isDeleted: row.isDeleted === 1,
          }));
          resolve(collections);
        }
      });
    });
  }
}

export default CollectionManager.getInstance();
export type { CollectionDataStruct };
