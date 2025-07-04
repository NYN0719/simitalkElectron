import { getDatabaseConnection } from "./SQLiteUtils";

interface ChatDataStruct{
    clientMsgID: string,
    serverMsgID: string,
    senderID: string,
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
    msgContent: string,
}

class ChatManager {
    private tableName: String;

    constructor(type: 0|1, id: number | string) {
        if(type == 0){
            this.tableName = `friend_msg_${id}`;
        }else{
            this.tableName = `groupChatTable_${id}`;
        }
        
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            clientMsgID VARCHAR UNIQUE,
            serverMsgID VARCHAR,
            senderID INTEGER,
            msgBelong INTEGER,
            msgType INTEGER,
            msgState INTEGER,
            msgTime INTEGER,
            msgRiskInfo VARCHAR,
            msgContent VARCHAR)`;
        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db.run(sql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async insertChatData(item:ChatDataStruct): Promise<void> {
        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            const sql = `INSERT OR REPLACE INTO ${this.tableName} 
                (clientMsgID, serverMsgID, senderID, msgBelong, msgType, msgState, msgTime, msgContent) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
            const params = [
                item.clientMsgID,
                item.serverMsgID,
                item.senderID,
                item.msgBelong,
                item.msgType,
                item.msgState,
                item.msgTime,
                item.msgContent
            ];
            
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
        const db = getDatabaseConnection();
        const fields = Object.keys(data) as (keyof ChatDataStruct)[];
        if (fields.length === 0) {
            return Promise.resolve();
        }

        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = fields.map(key => data[key]);
        params.push(clientMsgID);

        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE clientMsgID = ?`;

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

    async deleteChatData(clientMsgID: string): Promise<void> {
        const db = getDatabaseConnection();
        const sql = `DELETE FROM ${this.tableName} WHERE clientMsgID = ?`;

        return new Promise<void>((resolve, reject) => {
            db.run(sql, [clientMsgID], function(err) {
                if (err) {
                    console.error("deleteChatData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async queryChatData(page: number, pageSize: number): Promise<ChatDataStruct[]> {
        const db = getDatabaseConnection();
        const offset = (page - 1) * pageSize;
        const sql = `SELECT * FROM ${this.tableName} ORDER BY msgTime DESC LIMIT ? OFFSET ?`;

        return new Promise<ChatDataStruct[]>((resolve, reject) => {
            db.all(sql, [pageSize, offset], (err, rows: ChatDataStruct[]) => {
                if (err) {
                    console.error("queryChatData error:", err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async getChatDataByClientMsgID(clientMsgID: string): Promise<ChatDataStruct | null> {
        const db = getDatabaseConnection();
        const sql = `SELECT * FROM ${this.tableName} WHERE clientMsgID = ?`;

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
}

export default ChatManager;
