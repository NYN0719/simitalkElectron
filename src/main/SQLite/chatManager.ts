import { getDatabaseConnection } from "./SQLiteUtils";

interface ChatDataStruct{
    ID?: number,
    // 消息所属会话id
    sessionID: number,
    chatType: 0 | 1,//0 单聊 1 群聊
    clientMsgID: string,
    serverMsgID: string,
    senderID: number,
    /**
     * 谁发送的   0 自己  1 朋友  2 提醒消息
     */
    msgBelong: 0 | 1, 
    msgType: number,
    /**
     * 消息状态  0原生  1  发送中  2 成功  3 失败
     */
    msgState: 0 | 1 | 2 | 3, 
    msgTime: number,
    msgContent?: string,
    messageTranslateContent?: string,
    messageTranslateStatus?: number,
    callIdList?: string,
    isUnread: number, // 是否未读
}

class ChatManager {
    private tableName: String = "msgTable";
    private static instance: ChatManager;
    constructor() {
        
    }
    static getInstance() {
        if (!ChatManager.instance) {
            ChatManager.instance = new ChatManager();
        }
        return ChatManager.instance;
    }
    async createTable() {
        // await this.deleteTable()
        // 创建表
        const createTableSql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            sessionID INTEGER,
            chatType INTEGER,
            clientMsgID VARCHAR,
            serverMsgID VARCHAR,
            senderID INTEGER,
            msgBelong INTEGER,
            msgType INTEGER,
            msgState INTEGER,   
            msgTime INTEGER,
            msgRiskInfo VARCHAR,
            msgContent VARCHAR,
            messageTranslateContent VARCHAR,
            messageTranslateStatus INTEGER,
            callIdList TEXT,
            isUnread INTEGER
        )`;
        // 需要创建的索引
        const indexSqls = [
            `CREATE INDEX IF NOT EXISTS idx_session_id ON ${this.tableName}(sessionID)`,
            `CREATE INDEX IF NOT EXISTS idx_chat_type ON ${this.tableName}(chatType)`,
            `CREATE INDEX IF NOT EXISTS idx_client_msg ON ${this.tableName}(clientMsgID)`,
            `CREATE INDEX IF NOT EXISTS idx_sender ON ${this.tableName}(senderID)`,
            `CREATE INDEX IF NOT EXISTS idx_msg_belong ON ${this.tableName}(msgBelong)`,
            `CREATE INDEX IF NOT EXISTS idx_msg_time ON ${this.tableName}(msgTime)`,
            `CREATE INDEX IF NOT EXISTS idx_msg_type ON ${this.tableName}(msgType)`
        ];
        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db.run(createTableSql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    // 顺序创建索引
                    let idx = 0;
                    const next = () => {
                        if (idx >= indexSqls.length) {
                            resolve();
                            return;
                        }
                        db.run(indexSqls[idx], (err2) => {
                            if (err2) {
                                reject(err2);
                            } else {
                                idx++;
                                next();
                            }
                        });
                    };
                    next();
                }
            });
        });
    }

    async checkAndAddColumnsIfNeeded(columns: string[]) {
        const db = getDatabaseConnection();
        // 查询表结构，获取已有字段
        const getColumnsSql = `PRAGMA table_info(${this.tableName})`;
        const existingColumns: string[] = await new Promise((resolve, reject) => {
            db.all(getColumnsSql, (err, rows) => {
                if (err) {
                    console.error('checkAndAddColumnsIfNeeded PRAGMA error:', err);
                    reject(err);
                } else {
                    resolve(rows.map((row: any) => row.name));
                }
            });
        });

        for (const column of columns) {
            if (existingColumns.includes(column)) {
                continue; // 已存在则跳过
            }
            const sql = `ALTER TABLE ${this.tableName} ADD COLUMN ${column} BOOLEAN DEFAULT FALSE`;
            await new Promise<void>((resolve, reject) => {
                db.run(sql, (err) => {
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
    
    async insertChatData(item:ChatDataStruct): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            const sql = `INSERT OR REPLACE INTO ${this.tableName} 
                (sessionID,chatType,clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgContent,messageTranslateContent,messageTranslateStatus,callIdList,isUnread) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
            const params = [
                item.sessionID,
                item.chatType,
                item.clientMsgID,
                item.serverMsgID,
                item.senderID,
                item.msgBelong,
                item.msgType,
                item.msgState,
                item.msgTime,
                item.msgContent,
                item.messageTranslateContent,
                item.messageTranslateStatus,
                item.callIdList || '',
                item?.isUnread || 0
            ];
            const db = getDatabaseConnection()
            db.run(sql, params, function(err) {
                if (err) {
                    console.error("insertChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async updateChatData(clientMsgID: string, data: Partial<ChatDataStruct>): Promise<void> {
        const fields = Object.keys(data) as (keyof ChatDataStruct)[];
        if (fields.length === 0) {
            return Promise.resolve();
        }

        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = fields.map(key => data[key]);
        params.push(sessionID);
        params.push(clientMsgID);

        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE sessionID = ? AND clientMsgID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) {
                    console.error("updateChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async deleteChatData(sessionId: number,clientMsgID: string): Promise<void> {
        const sql = `DELETE FROM ${this.tableName} WHERE sessionId = ? AND clientMsgID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, [sessionId,clientMsgID], function(err) {
                if (err) {
                    console.error("deleteChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 单条数据
    async getChatDataByClientMsgID(clientMsgID: string): Promise<ChatDataStruct | null> {
        let sql = `SELECT * FROM ${this.tableName} WHERE clientMsgID = ?`;
        
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct | null>((resolve, reject) => {
            db.get(sql, [clientMsgID], (err, row: ChatDataStruct) => {
                if (err) {
                    console.error("getChatDataByClientMsgID error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }
    // 获取最新消息
    async getChatTableLatest({pageSize = 20,sessionID,chatType}) {
        const db = getDatabaseConnection()
        return new Promise((resolve) => {
          let sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ${sessionID} ORDER BY msgTime DESC LIMIT ${pageSize}`;
          if(chatType===0){
            sql = `SELECT 
            msg.*,
            fr.userHeadUrl,
            fr.userNick,
            fr.markName
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            friendTable fr ON msg.senderID = fr.userId AND fr.userId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType}
            ORDER BY msgTime DESC
            LIMIT ${pageSize}`
          }else if(chatType===1){
            sql = `SELECT 
            msg.*,
            gu.userHeadUrl,
            gu.userNick,
            gu.userMarkName,
            gu.isDeputyGroupMaster,
            gu.isGroupMaster,
            gu.userName,
            gu.userGroupNick
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            groupUserTable gu ON msg.senderID = gu.userId AND gu.groupId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType}
            ORDER BY msgTime DESC
            LIMIT ${pageSize}`
          }
          db.all(sql, (err, rows) => {
            if (err) {
              console.log('SQLiteUtils getChatTableLatest error', err);
              resolve([]);
            } else {
              // 数据进行翻转
              const newRows = rows.reverse()
              resolve(newRows);
            }
          })
        })
      }
    // 向下获取数据
    async getChatInfoTableAfter({pageSize = 20,chatType,msgTime = new Date().getTime(),sessionID}){
        const db = getDatabaseConnection()
        return new Promise((resolve) => {
        //获取当前时间戳
        let sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ${sessionID} AND msgTime > ${msgTime} ORDER BY msgTime ASC LIMIT ${pageSize} `;
        if(chatType===0){
            sql = `SELECT 
            msg.*,
            fr.userHeadUrl,
            fr.userNick,
            fr.markName
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            friendTable fr ON msg.senderID = fr.userId AND fr.userId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType} AND msg.msgTime > ${msgTime} ORDER BY msgTime ASC LIMIT ${pageSize} `;
        }else if(chatType===1){
            sql = `SELECT 
            msg.*,
            gu.userHeadUrl,
            gu.userNick,
            gu.userMarkName,
            gu.isDeputyGroupMaster,
            gu.isGroupMaster,
            gu.userName,
            gu.userGroupNick
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            groupUserTable gu ON msg.senderID = gu.userId AND gu.groupId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType} AND msg.msgTime > ${msgTime} ORDER BY msgTime ASC LIMIT ${pageSize} `;
        }
        db.all(sql, (err, rows) => {
            if (err) {
            console.log('SQLiteUtils getChatInfoTableAfter error', err);
            resolve([]);
            } else {
            resolve(rows)
            }
        })
        })
    }
    // 向上获取数据
    async getChatInfoTable({pageSize = 20,chatType,msgTime = new Date().getTime(),sessionID}){
        const db = getDatabaseConnection()
        return new Promise((resolve) => {
        //获取当前时间戳
        let sql = ``;
        if(chatType===0){
            sql = `SELECT 
            msg.*,
            fr.userHeadUrl,
            fr.userNick,
            fr.markName
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            friendTable fr ON msg.senderID = fr.userId AND fr.userId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType} AND msg.msgTime < ${msgTime}
            ORDER BY msgTime DESC 
            LIMIT ${pageSize} `;
        }else if(chatType===1){
            sql = `SELECT 
            msg.*,
            gu.userHeadUrl,
            gu.userNick,
            gu.userMarkName,
            gu.isDeputyGroupMaster,
            gu.isGroupMaster,
            gu.userName,
            gu.userGroupNick
            FROM 
            ${this.tableName} msg 
            LEFT JOIN 
            groupUserTable gu ON msg.senderID = gu.userId AND gu.groupId = ${sessionID} 
            WHERE msg.sessionID = ${sessionID} AND msg.chatType = ${chatType} AND msg.msgTime < ${msgTime} 
            ORDER BY msgTime DESC 
            LIMIT ${pageSize} `;
        }
        
        db.all(sql, (err, rows) => {
            if (err) {
            console.log('SQLiteUtils getChatInfoTable error', err);
            resolve([]);
            } else {
            resolve(rows)
            }
        })
        })
    }
    // 获取locateMsgId 上下5条消息
    async getChatInfoByLocateMsgID({clientMsgID,sessionID,chatType}){
        const db = getDatabaseConnection()
        return new Promise((resolve, reject) => {
        // 首先获取指定ID消息的时间戳
        db.get(`SELECT * FROM ${this.tableName} WHERE clientMsgID = ? AND sessionID = ?`, [clientMsgID,sessionID], (err, targetMsg) => {
            if (err || !targetMsg) {
            resolve([]);
            return;
            }
            let sql = ''
            if(chatType===0){
                sql = `
                SELECT * FROM (
                    SELECT 
                    msg.*,
                    fr.userHeadUrl,
                    fr.userNick,
                    fr.markName
                    FROM 
                    ${this.tableName} msg 
                    LEFT JOIN 
                    friendTable fr ON msg.senderID = fr.userId AND fr.userId = ${sessionID}
                    WHERE msg.sessionID = ${sessionID} AND msg.msgTime <= ${targetMsg.msgTime}
                    ORDER BY msg.msgTime DESC 
                    LIMIT 10
                )
                UNION ALL
                SELECT * FROM (
                    SELECT 
                    msg.*,
                    fr.userHeadUrl,
                    fr.userNick,
                    fr.markName
                    FROM 
                    ${this.tableName} msg 
                    LEFT JOIN 
                    friendTable fr ON msg.senderID = fr.userId AND fr.userId = ${sessionID}
                    WHERE msg.sessionID = ${sessionID} AND msg.msgTime > ${targetMsg.msgTime}
                    ORDER BY msg.msgTime ASC 
                    LIMIT 10
                )
                ORDER BY msgTime ASC
                `;
            }else if(chatType===1){
                sql = `
                SELECT * FROM (
                    SELECT 
                    msg.*,
                    gu.userHeadUrl,
                    gu.userNick,
                    gu.userMarkName,
                    gu.isDeputyGroupMaster,
                    gu.isGroupMaster,
                    gu.userName,
                    gu.userGroupNick
                    FROM 
                    ${this.tableName} msg 
                    LEFT JOIN 
                    groupUserTable gu ON msg.senderID = gu.userId AND gu.groupId = ${sessionID} 
                    WHERE msg.sessionID = ${sessionID} AND msg.msgTime <= ${targetMsg.msgTime}
                    ORDER BY msg.msgTime DESC 
                    LIMIT 10
                )
                UNION ALL
                SELECT * FROM (
                    SELECT 
                    msg.*,
                    gu.userHeadUrl,
                    gu.userNick,
                    gu.userMarkName,
                    gu.isDeputyGroupMaster,
                    gu.isGroupMaster,
                    gu.userName,
                    gu.userGroupNick
                    FROM 
                    ${this.tableName} msg 
                    LEFT JOIN 
                    groupUserTable gu ON msg.senderID = gu.userId AND gu.groupId = ${sessionID} 
                    WHERE msg.sessionID = ${sessionID} AND msg.msgTime > ${targetMsg.msgTime}
                    ORDER BY msg.msgTime ASC 
                    LIMIT 10
                )
                ORDER BY msgTime ASC
                `;
            }
            db.all(sql, (err, rows) => {
                if (err) {
                    console.error('获取上下文消息失败:', err);
                    resolve([]);
                } else {
                    resolve(rows);
                }
            });
        });
        });
    }
    // 获取会话的最后一条数据
    async getLastItemChatData(sessionID: number,chatType: 0 | 1){
        const sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ? AND chatType = ? ORDER BY msgTime DESC LIMIT 1`;
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct | null>((resolve, reject) => {
            db.get(sql, [sessionID,chatType], (err, row: ChatDataStruct) => {
                if (err) {
                    console.error("getLastItemChatData error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }
    // 更新数据表中所有数据指定字段值
    async updateChatDataAllColumnValueBySessionID(sessionID: number,columnName: string,columnValue: string){
        const sql = `UPDATE ${this.tableName} SET ${columnName} = ? WHERE sessionID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, [columnValue,sessionID], (err) => {
                if (err) {
                    console.error("updateChatDataAllColumnValue error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }    
    // 更新数据表中所有数据指定字段值
    async updateChatDataAllColumnValue(columnName: string,columnValue: string){
        const sql = `UPDATE ${this.tableName} SET ${columnName} = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, [columnValue], (err) => {
                if (err) {
                    console.error("updateChatDataAllColumnValue error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    } 
    async clearChatData(){
        const sql = `DELETE FROM ${this.tableName}`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, (err) => {
                if (err) {
                    console.error("clearChatData error:", err); 
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 删除会话的全部数据
    async deleteSessionChatData(sessionID: number,chatType: 0 | 1){
        const sql = `DELETE FROM ${this.tableName} WHERE sessionID = ? AND chatType = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.run(sql, [sessionID,chatType], (err) => {
                if (err) {
                    console.error("deleteSessionChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 删除表
    async deleteTable(){
        return new Promise<void>((resolve, reject) => {
            const sql = `DROP TABLE IF EXISTS ${this.tableName}`;
            const db = getDatabaseConnection()
            db.run(sql, (err) => {
                if (err) {
                    console.error("deleteTable error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        })
    }

}

export default ChatManager.getInstance();
