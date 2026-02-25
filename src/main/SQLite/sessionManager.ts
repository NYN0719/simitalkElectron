import {getDatabaseConnection,checkAndAddColumnsIfNeeded} from "./SQLiteUtils";
import ChatManager from "./chatManager";
import { getSessionContent } from "../utils";
import { store } from "../ele-store";
/**
 * [createSessionTable 创建会话表]
 *
 * {[ID]}                 [主键]
 * {[thirdID]}            [会话人ID]
 * {[thirdType]}          [好友类型  0单聊   1群聊  CSR(客服) 放第一3  marketing channel(客服) 放第二 4]
 * {[sessionPic]}         [会话人头像地址]
 * {[sessionName]}        [会话人昵称]
 * {[isTop]}              [是否置顶  0 不置顶  1 置顶]
 * {[sessionContent]}     [会话内容]
 * {[sessionTime]}        [会话时间戳]
 * {[unreadNum]}          [未读消息条数]
 * {[show]}               []
 */
class SessionManager {
    tableName = "sessionList";
    private static instance: SessionManager;
    fieldsMap = {
        "ID": "INTEGER PRIMARY KEY AUTOINCREMENT",
        "thirdID": "INTEGER",
        "thirdType": "INTEGER",
        "sessionPic": "VARCHAR",
        "sessionName": "VARCHAR",
        "isTop": "INTEGER",
        "isSpecial": "INTEGER",
        "sessionContent": "VARCHAR",
        "sessionTime": "INTEGER",
        "unreadNum": "INTEGER",
        "show": "INTEGER",
        "disturbSetting": "VARCHAR",
    }

    static getInstance() {
        if (!SessionManager.instance) {
            SessionManager.instance = new SessionManager();
        }
        return SessionManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}
        (
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            thirdID INTEGER,
            thirdType INTEGER,
            sessionPic VARCHAR,
            sessionName VARCHAR,
            isTop INTEGER,
            isSpecial INTEGER,
            sessionContent VARCHAR,
            sessionTime INTEGER,
            unreadNum INTEGER,
            show INTEGER,
            disturbSetting VARCHAR,
            CONSTRAINT isunone UNIQUE (thirdID,thirdType)
        )`;
        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                    checkAndAddColumnsIfNeeded(this.tableName,this.fieldsMap);
                }
            });
        });
    }

    async getAllSessionsFromTable():Promise<any[]> {
        const db = getDatabaseConnection();
        return new Promise((resolve, reject) => {
            db?.all(
                `SELECT * FROM ${this.tableName} ORDER BY sessionTime DESC`,
                function (err, row) {
                    if (err) {
                        console.error("Error in getAllSessionsFromTable:", err.message);
                        reject(err);
                    } else {
                        resolve(row || []);
                    }
                }
            );
        });
    }

    async insertSessionToTable(data:any){
        const db = getDatabaseConnection();
        // isCallAll 是前端展示用的派生字段，不应落库
        if (data && Object.prototype.hasOwnProperty.call(data, 'isCallAll')) {
            delete data.isCallAll;
        }
        return new Promise<void>((resolve, reject) => {
            const keys = Object.keys(data);
            const values = Object.values(data);
            const sql = `INSERT OR REPLACE INTO ${this.tableName} (${keys.join(",")}) VALUES (${values.map((v) => "?").join(",")})`;
            db?.run(sql, values, function (err) {
              if (err) {
                reject(err);
              } else {
                resolve();
              }
            });
          });
    }

    async batchInsertOrUpdateSessions(sessions): Promise<void> {
        if (!sessions.length) return;

        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db?.serialize(() => {
                db?.run("BEGIN TRANSACTION");

                try {
                    const stmt = db?.prepare(
                        `INSERT OR REPLACE INTO ${this.tableName} 
                        ( thirdID, thirdType, sessionPic, sessionName, isTop, isSpecial, sessionContent, sessionTime, unreadNum, show, disturbSetting)
                        VALUES
                        ( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    );

                    for (const session of sessions) {
                        stmt.run([
                            session.thirdID,
                            session.thirdType,
                            session.sessionPic || null,
                            session.sessionName || null,
                            session.isTop || null,
                            session.unreadNum == 0 ? 0 : session.isSpecial || null,
                            session.sessionContent || null,
                            session.sessionTime || null,
                            session.unreadNum || 0,
                            session.show || null,
                            session.disturbSetting || null
                        ]);
                    }

                    stmt.finalize();

                    db?.run("COMMIT", (err) => {
                        if (err) {
                            console.error("Transaction commit failed:", err);
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                } catch (err) {
                    db?.run("ROLLBACK", () => {
                        console.error("Transaction rolled back due to error:", err);
                        reject(err);
                    });
                }
            });
        });
    }

    async getSessionByThirdID(thirdID: number): Promise<any | null> {
        const db = getDatabaseConnection();
        const sql = `SELECT * FROM ${this.tableName} WHERE thirdID = ?`;

        return new Promise<any | null>((resolve, reject) => {
            db?.get(sql, [thirdID], (err, row: any) => {
                if (err) {
                    console.error("getSessionByThirdID error:", err);
                    resolve([]);
                } else {
                    resolve(row ? [row] : []);
                }
            });
        });
    }

    async getSessionsByThirdIDs(thirdIDs: number[]): Promise<any[] | null> {
        const db = getDatabaseConnection();
        const placeholders = thirdIDs.map(() => '?').join(',');
        return new Promise((resolve, reject) => {
            db?.all(`SELECT * FROM ${this.tableName} WHERE thirdID IN (${placeholders})`, thirdIDs, (err, rows) => {
            if (err) {
                reject(err);
                return;
            }
            resolve(rows);
            });
        });
    }

    async updateSessionByThirdID(thirdID: number, data: any): Promise<void> {
        const db = getDatabaseConnection();
        if(data.unreadNum && data.unreadNum == 0){
            data.isSpecial = 0;
        }

        // isCallAll 是前端展示用的派生字段，不应落库
        if (data && Object.prototype.hasOwnProperty.call(data, 'isCallAll')) {
            delete data.isCallAll;
        }

        const fields = Object.keys(data || {});
        if (fields.length === 0) {
            return Promise.resolve();
        }

        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = fields.map(key => data[key]);
        params.push(thirdID);

        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE thirdID = ?`;

        return new Promise<void>((resolve, reject) => {
            db?.run(sql, params, function(err) {
                if (err) {
                    console.error("updateSessionByThirdID error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async updateSessionsToTable(list:any[]){
        for (const item of list) {
            await this.updateSessionByThirdID(item.thirdID, item);
        }
    }

    async deleteSessionByThirdID(thirdID: number): Promise<void> {
        const db = getDatabaseConnection();
        const sql = `DELETE FROM ${this.tableName} WHERE thirdID = ?`;

        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [thirdID], function(err) {
                if (err) {
                    console.error("deleteSessionByThirdID error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    async addSessionColumn(data:any){
        const db = getDatabaseConnection();
        const sql = `ALTER TABLE ${this.tableName} ADD COLUMN ${data.name} ${data.type}`;
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    async getSessionAllFromTable():Promise<any[]> {
        //获取到所有会话
        let content = await this.getAllSessionsFromTable() as any[]
        content = content.filter(item => (item.thirdID !== null && item.sessionPic != ''));
        try {
            for (let i = 0; i < content.length; i++) {
            const data = await ChatManager.getLastItemChatData(content[i].thirdID);
            if (data && data.msgContent && data.chatType !== 2) {
                content[i].sessionContent = await getSessionContent(
                data,
                content[i]
                );
                // 更新会话时间
                content[i].sessionTime = data.msgTime
                if (data.callIdList) {
                content[i].isCallShow = false;
                content[i].isCallAll = false;
                if(content[i].unreadNum === null) content[i].unreadNum = 0;
                if (content[i].unreadNum != 0) {
                    const userInfo = store.get(`state.userInfo`);
                    try {
                        const callIdList = JSON.parse(data.callIdList);
                        // 确保 callIdList 是数组
                        if (Array.isArray(callIdList) && 
                            callIdList.some(
                                (item) => typeof item === 'string' && item.includes("isCallAll") || item === userInfo.id
                            )
                        ) {
                            content[i].isCallShow = true;
                            if(callIdList.some((item) => typeof item === 'string' && item.includes("isCallAll"))) content[i].isCallAll = true;
                        }
                    } catch (parseError) {
                        console.error('解析 callIdList 失败:', parseError, 'data.callIdList:', data.callIdList);
                    }
                }
                }
            }
            }
            await this.batchInsertOrUpdateSessions(content);
        } catch (error) {
            console.log('getSessionAllFromTable error',error)
        }
        return content;
    }
}

export default SessionManager.getInstance();
