import { checkAndAddColumnsIfNeeded, getDatabaseConnection } from "./SQLiteUtils";
// 原本私聊字段
/**
  *   createChatTable     创建聊天表,每一位好友都有一个聊天表
  * @param {string} friendID 朋友的ID，用于在表名中标识不同的朋友。

  *   ID                 主键
  *   clientMsgID        客户端发送时自己生成的id
  *   serverMsgID
  *   senderID           谁发送的这条消息，就是谁的id
  *   msgBelong          谁发送的   0 自己  1 朋友  2 提醒消息
  *   msgType 0          0  文本消息  1 图片   2 语音  4 红包   5 文件   6 个人名片  13 视频
  *   msgState           消息状态  0原生  1  发送中  2 成功  3 失败
  *   msgTime            消息时间
  *   msgRiskInfo        消息风险信息 存储该消息是否有风险和风险等级，提示语等数据，格式json字符串

  *   msgContent         消息内容（文本）
  *   withdrawText       撤回的消息文本内容（文本）

  *   picOriginalURL     原图地址
  *   picWidth           原图宽
  *   picHeight          原图高
  *   picSuffix          图片类型；后缀名
  *   thumbURL           缩略图
  *   thumbName          缩略图名称
  *   thumbWidth         缩略图宽
  *   thumbHeight        缩略图高
  *   picName            图片的名称  （存放的是本地名字，获取时拼接本地路径得到图片的本地绝对路径）

  *   voiceURL           语音地址
  *   voiceTime          语音时间
  *   voiceName          语音名称
  *   voiceSize          语音大小
  *   voiceSuffix        语音 后缀名

  *   fileURL            文件地址
  *   fileName           文件名     （存放的是本地名字，获取时拼接本地路径得到图片的本地绝对路径）
  *   fileSize           文件大小
  *   fileType           文件类型    0-图片，1-语音，2-word，3-excel，4-pdf，5-其他，6-视频，7-压缩包
  *   fileSuffix         文件后缀
  *   filePayPrice       文件价值
  *   filePayCurrency    文件收费货币类型
  *   fileState          文件状态    0 未下载  1 下载
  *   fileIsPay          是否付费

  *   cardNick           名片昵称
  *   cardName           名片用户名
  *   cardAvatarURL      名片头像
  *   cardID             名片Id
  *   cardAccount

  *   redPacketPrice     红包价值
  *   redPacketCurrency  货币种类
  *   redPacketDesc      红包文字
  *   redPacketState     红包状态   0 未领取  1 领取
  
  *   quoteData          引用

  *   articleContent     文章内容
  *   messageTranslateContent 翻译内容
  *   messageTranslateStatus 翻译状态
 */
// 原本群字段
/**
  *   createGroupChatTable     创建群聊天表,每一个群都有一个表

  *   ID                 主键
  *   clientMsgID        客户端发送时自己生成的id，服务端是 clientMessageId
  *   serverMsgID
  *   senderID           谁发送的这条消息，就是谁的id
  *   msgBelong          谁发送的
  *   msgType 0          消息类型
  *   msgState           消息状态  0原生  1  发送中  2 成功  3 失败
  *   msgTime            消息时间
  *   userPic            发消息人的头像
  *   userName           发消息人的昵称

  *   msgContent         消息内容（文本）
  *   withdrawText       撤回消息内容（文本）

  *   picOriginalURL     原图地址
  *   picWidth           原图宽
  *   picHeight          原图高
  *   picSuffix          图片类型；后缀名
  *   thumbURL           缩略图
  *   thumbWidth         缩略图宽
  *   thumbHeight        缩略图高
  *   picName            图片的名称
  *   thumbName          缩略图片的名称

  *   voiceURL           语音地址
  *   voiceTime          语音时间
  *   voiceName          语音名称
  *   voiceSize          语音大小
  *   voiceSuffix        语音 后缀名

  *   fileURL            文件地址
  *   fileName           文件名
  *   fileSize           文件大小
  *   fileType           文件类型
  *   fileSuffix         文件后缀
  *   filePayPrice       文件价值
  *   filePayCurrency    文件收费货币类型
  *   fileState          文件状态
  *   fileIsPay          是否付费

  *   redPacketPrice     红包价值
  *   redPacketCurrency  货币种类
  *   redPacketDesc      红包文字
  *   redPacketState     红包状态 1 已领取  0 未领取
  *   redPacketCount     红包数量（群红包）
  *   redbagId           红包ID

  *   cardNick           名片昵称
  *   cardName           名片用户名
  *   cardAvatarURL      名片头像
  *   cardID             名片Id
  *   cardAccount        名片账号

  *   quoteData          引用

  *   articleContent     文章内容
  *   groupID            群ID
  *   groupAvatarURL     群头像
  *   groupName          群名称
  *   groupDes           群简介
  *   callIdList         群中被@的人的id列表
  *   messageTranslateContent 翻译内容
  *   messageTranslateStatus 翻译状态
 */
interface ChatDataStruct{
    ID?: number,
    // 消息所属会话id
    sessionID: number,
    chatType: 0 | 1,//0 单聊 1 群聊
    clientMsgID: string,
    serverMsgID: string|null,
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
    private tableName: string = "msgTable";
    private static instance: ChatManager;
    // 表的字段
    fieldsMap = {
        ID: "INTEGER",
        sessionID: "INTEGER",
        chatType: "INTEGER",
        clientMsgID: "VARCHAR UNIQUE",
        serverMsgID: "VARCHAR",
        senderID: "INTEGER",
        msgBelong: "INTEGER",
        msgType: "INTEGER",
        msgState: "INTEGER",
        msgTime: "INTEGER",
        msgContent: "VARCHAR",
        messageTranslateContent: "VARCHAR",
        messageTranslateStatus: "INTEGER",
        callIdList: "VARCHAR",
        isUnread: "INTEGER"
    }
    constructor() {
        
    }
    static getInstance() {
        if (!ChatManager.instance) {
            ChatManager.instance = new ChatManager();
        }
        return ChatManager.instance;
    }
    async createTable() {
        // 创建表
        const createTableSql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            sessionID INTEGER,
            chatType INTEGER,
            clientMsgID VARCHAR UNIQUE,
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
            `CREATE UNIQUE INDEX IF NOT EXISTS idx_client_msg ON ${this.tableName}(clientMsgID)`,
            `CREATE INDEX IF NOT EXISTS idx_msg_time ON ${this.tableName}(msgTime)`,
        ];
        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db?.run(createTableSql, (err) => {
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
                        db?.run(indexSqls[idx], (err2) => {
                            if (err2) {
                                reject(err2);
                            } else {
                                idx++;
                                next();
                            }
                        });
                    };
                    next();
                    checkAndAddColumnsIfNeeded(this.tableName,this.fieldsMap);
                }
            });
        });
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
            db?.run(sql, params, function(err) {
                if (err) {
                    console.error("insertChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async batchInsertChatData(items: ChatDataStruct[]): Promise<void> {
        if (items.length === 0) {
            return Promise.resolve();
        }

        const db = getDatabaseConnection();
        if (!db) {
            throw new Error("数据库连接失败");
        }

        return new Promise<void>((resolve, reject) => {
            // 开始事务
            db.serialize(() => {
                db.run("BEGIN TRANSACTION", (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    const sql = `INSERT OR REPLACE INTO ${this.tableName} 
                        (sessionID,chatType,clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgContent,messageTranslateContent,messageTranslateStatus,callIdList,isUnread) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
                    
                    const stmt = db.prepare(sql);
                    let errorOccurred = false;

                    // 批量插入数据
                    for (const item of items) {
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

                        stmt.run(params, function(err) {
                            if (err && !errorOccurred) {
                                errorOccurred = true;
                                console.error("batchInsertChatData error:", err);
                                stmt.finalize();
                                db.run("ROLLBACK", () => {
                                    reject(err);
                                });
                            }
                        });
                    }

                    stmt.finalize((err) => {
                        if (err && !errorOccurred) {
                            errorOccurred = true;
                            db.run("ROLLBACK", () => {
                                reject(err);
                            });
                            return;
                        }

                        if (!errorOccurred) {
                            // 提交事务
                            db.run("COMMIT", (commitErr) => {
                                if (commitErr) {
                                    reject(commitErr);
                                } else {
                                    resolve();
                                }
                            });
                        }
                    });
                });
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
        params.push(clientMsgID);

        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE clientMsgID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, params, function(err) {
                if (err) {
                    console.error("updateChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async deleteChatData(clientMsgID: string): Promise<void> {
        const sql = `DELETE FROM ${this.tableName} WHERE clientMsgID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [clientMsgID], function(err) {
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
            db?.get(sql, [clientMsgID], (err, row: ChatDataStruct) => {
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
          db?.all(sql, (err, rows) => {
            if (err) {
              console.log('ChatManager getChatTableLatest error', err);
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
        db?.all(sql, (err, rows) => {
            if (err) {
            console.log('ChatManager getChatInfoTableAfter error', err);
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
        
        db?.all(sql, (err, rows) => {
            if (err) {
            console.log('ChatManager getChatInfoTable error', err);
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
        db?.get(`SELECT * FROM ${this.tableName} WHERE clientMsgID = ? AND sessionID = ?`, [clientMsgID,sessionID], (err, targetMsg:ChatDataStruct) => {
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
            db?.all(sql, (err, rows) => {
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
    async getLastItemChatData(sessionID: number){
        const sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ? ORDER BY msgTime DESC LIMIT 1`;
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct | null>((resolve, reject) => {
            db?.get(sql, [sessionID], (err, row: ChatDataStruct) => {
                if (err) {
                    console.error("getLastItemChatData error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }

    async getLatestUnreadMsg(sessionID: number, chatType: number){
        const sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ? AND chatType = ? AND isUnread = 1 ORDER BY msgTime DESC LIMIT 1`;
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct | null>((resolve, reject) => {
            db?.get(sql, [sessionID, chatType], (err, row: ChatDataStruct) => {
                if (err) {
                    console.error("getLatestUnreadMsg error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }

    async getEarliestUnreadMsg(sessionID: number, chatType: number){
        const sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ? AND chatType = ? AND isUnread = 1 ORDER BY msgTime ASC LIMIT 1`;
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct | null>((resolve, reject) => {
            db?.get(sql, [sessionID, chatType], (err, row: ChatDataStruct) => {
                if (err) {
                    console.error("getEarliestUnreadMsg error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }

    async getUnreadCount(sessionID: number, chatType: number): Promise<number> {
        const sql = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE sessionID = ? AND chatType = ? AND isUnread = 1`;
        const db = getDatabaseConnection()
        return new Promise<number>((resolve, reject) => {
            db?.get(sql, [sessionID, chatType], (err, row:any) => {
                if (err) {
                    console.error("getUnreadCount error:", err);
                    reject(err);
                } else {
                    resolve(row.count || 0);
                }
            });
        });
    }

    async getUnreadCallList(sessionID: number, chatType: number, userId: number): Promise<ChatDataStruct[]> {
        const sql = `SELECT * FROM ${this.tableName} WHERE sessionID = ? AND chatType = ? AND callIdList LIKE ? ORDER BY msgTime DESC`;
        const db = getDatabaseConnection()
        return new Promise<ChatDataStruct[]>((resolve, reject) => {
            db?.all(sql, [sessionID, chatType, `%${userId}%`], (err, rows: ChatDataStruct[]) => {
                if (err) {
                    console.error("getUnreadCallList error:", err);
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    async setSessionMsgUnreadStatus(sessionID: number, chatType: number, isUnread: number): Promise<void> {
        const sql = `UPDATE ${this.tableName} SET isUnread = ? WHERE sessionID = ? AND chatType = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [isUnread, sessionID, chatType], (err) => {
                if (err) {
                    console.error("setSessionMsgUnreadStatus error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 更新数据表中所有数据指定字段值
    async updateChatDataAllColumnValueBySessionID(sessionID: number,columnName: string,columnValue: string){
        const sql = `UPDATE ${this.tableName} SET ${columnName} = ? WHERE sessionID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [columnValue,sessionID], (err) => {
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
            db?.run(sql, [columnValue], (err) => {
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
            db?.run(sql, (err) => {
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
    async deleteSessionChatData(sessionID: number){
        const sql = `DELETE FROM ${this.tableName} WHERE sessionID = ?`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [sessionID], (err) => {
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
            db?.run(sql, (err) => {
                if (err) {
                    console.error("deleteTable error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        })
    }
    // 重建msgTable表，并添加唯一索引,删除重复数据, 仅开发用，之前未加唯一索引，生产删除即可（也可以增加修改字段）
    async rebuildMsgTableWithUnique() {
        const db = getDatabaseConnection()
        // 1. 清理重复
        await new Promise<void>((resolve, reject) => {
          db?.run(`
            DELETE FROM msgTable
            WHERE rowid NOT IN (
              SELECT MIN(rowid)
              FROM msgTable
              GROUP BY clientMsgID
            );
          `, (err) => {
            if (err) {
                console.error("rebuildMsgTableWithUnique error:", err);
                reject(err);
            } else {
                resolve();
            }
          });
        });
      
        // 2. 重命名
        await new Promise<void>((resolve, reject) => {
          db?.run(`ALTER TABLE msgTable RENAME TO msgTable_old;`, err => err ? reject(err) : resolve());
        });
      
        // 3. 创建新表
        await this.createTable()
      
        // 4. 导入数据
        await new Promise<void>((resolve, reject) => {
          db?.run(`
            INSERT INTO msgTable
            (sessionID, chatType, clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgRiskInfo, msgContent, messageTranslateContent, messageTranslateStatus, callIdList, isUnread)
            SELECT sessionID, chatType, clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgRiskInfo, msgContent, messageTranslateContent, messageTranslateStatus, callIdList, isUnread
            FROM msgTable_old;
          `, err => err ? reject(err) : resolve());
        });
      
        // 5. 删除旧表
        await new Promise<void>((resolve, reject) => {
          db?.run(`DROP TABLE msgTable_old;`, err => err ? reject(err) : resolve());
        });
      }
}

export default ChatManager.getInstance();
