import { getDatabaseConnection,checkAndAddColumnsIfNeeded } from "./SQLiteUtils";
/**
 * 自己群表
 */
class GroupManager {
    tableName = "groupTable";
    fieldsMap = {
        id: "INTEGER",
        groupCode: "TEXT",
        groupUserId: "INTEGER",
        groupName: "TEXT",
        groupIntroduction: "TEXT",
        groupHeadUrl: "TEXT",
        groupQrcodeUrl: "TEXT",
        groupPersonLimit: "INTEGER",
        groupCurrenPersonNum: "INTEGER",
        groupPk: "TEXT",
        groupSk: "TEXT",
        isReport: "INTEGER",
        groupUserReport: "INTEGER",
        groupManage: "INTEGER",
        groupState: "INTEGER",
        groupForbiddenWords: "INTEGER",
        isDeputyGroupMasterWords: "INTEGER",
        groupIsCharge: "INTEGER",
        createTime: "TEXT",
        groupHeadIsSet: "INTEGER",
        userWordsState: "INTEGER",
        deputyMasterMaxNum: "INTEGER",
        disturbSetting: "INTEGER",
        isTopChat: "INTEGER",
        autoTranslate: "INTEGER",
        isOpen: "INTEGER",
        role: "TEXT"
    }  
    private static instance: GroupManager;
    static getInstance() {
        if (!GroupManager.instance) {
            GroupManager.instance = new GroupManager();
        }
        return GroupManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            id INTEGER UNIQUE,
            groupCode TEXT,
            groupUserId INTEGER,
            groupName TEXT,
            groupIntroduction TEXT,
            groupHeadUrl TEXT,
            groupQrcodeUrl TEXT,
            groupPersonLimit INTEGER,
            groupCurrenPersonNum INTEGER,
            groupPk TEXT,
            groupSk TEXT,
            isReport INTEGER,
            groupUserReport INTEGER,
            groupManage INTEGER,
            groupState INTEGER,
            groupForbiddenWords INTEGER,
            isDeputyGroupMasterWords INTEGER,
            groupIsCharge INTEGER,
            createTime TEXT,
            groupHeadIsSet INTEGER,
            userWordsState INTEGER,
            deputyMasterMaxNum INTEGER,
            disturbSetting INTEGER,
            isTopChat INTEGER,
            autoTranslate INTEGER,
            isOpen INTEGER,
            role TEXT
        )`;
        return new Promise<void>((resolve, reject) => {
            const db = getDatabaseConnection()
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
    async checkAndAddColumnsIfNeeded(columnsMap: Record<string, string>) {
        const db = getDatabaseConnection();
        // 查询表结构，获取已有字段
        const getColumnsSql = `PRAGMA table_info(${this.tableName})`;
        const existingColumns: string[] = await new Promise((resolve, reject) => {
            db?.all(getColumnsSql, (err, rows) => {
                if (err) {
                    console.error('checkAndAddColumnsIfNeeded PRAGMA error:', err);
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
            const sql = `ALTER TABLE ${this.tableName} ADD COLUMN ${column} ${columnsMap[column]}`;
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
    async getGroupById(id:number): Promise<any | null> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE id = ?`;
            const db = getDatabaseConnection()
            db?.all(sql, [id], (err, rows) => {
                if (err) {
                    console.error("getGroupByGroupId error:", err);
                    reject(err);
                } else {
                    if(rows.length){
                        resolve(rows[0]);   
                    }else{
                        resolve(null);
                    }
                }
            });
        });
    }
    // 清除表数据
    async clearTableData(){
        const sql = `DELETE FROM ${this.tableName}`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, (err) => {
                if (err) {  
                    console.error("clearTableData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 批量插入或更新好友
    async batchInsertOrUpdateGroups(groups:any[]): Promise<void> {
        if (!groups.length) return;
        const db = getDatabaseConnection()
        const fields = Object.keys(this.fieldsMap);
        return new Promise<void>((resolve, reject) => {
            db?.serialize(() => {
                db?.run("BEGIN TRANSACTION");
                const sql = `INSERT OR REPLACE INTO ${this.tableName} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`
                try {
                    const stmt = db?.prepare(sql);
                    for (const group of groups) {
                        stmt.run([
                            group.id,
                            group.groupCode,
                            group.groupUserId,
                            group.groupName,
                            group.groupIntroduction,
                            group.groupHeadUrl,
                            group.groupQrcodeUrl,
                            group.groupPersonLimit,
                            group.groupCurrenPersonNum,
                            group.groupPk,
                            group.groupSk,
                            group.isReport,
                            group.groupUserReport,
                            group.groupManage,
                            group.groupState,
                            group.groupForbiddenWords,
                            group.isDeputyGroupMasterWords,
                            group.groupIsCharge,
                            group.createTime,
                            group.groupHeadIsSet,
                            group.userWordsState,
                            group.deputyMasterMaxNum,
                            group.disturbSetting,
                            group.isTopChat,
                            group.autoTranslate,
                            group.isOpen,
                            group.role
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

    // 删除群，然后插入新群
    async replaceGroups(groups:any[]): Promise<void> {
        if(!groups.length) return;
        await this.clearTableData()
        await this.batchInsertOrUpdateGroups(groups);
    }
    async getAllGroups(): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName}`;
            const db = getDatabaseConnection()
            db?.all(sql, (err, rows) => {
                if (err) {
                    console.error("getAllGroups error:", err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }
    // 删除表
    async deleteTable(){
        const sql = `DROP TABLE IF EXISTS ${this.tableName}`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, (err) => {
                if (err) {
                    console.error("deleteTable error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }   
}

export default GroupManager.getInstance();
