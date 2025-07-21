import { getDatabaseConnection } from "../SQLite/SQLiteUtils";

class GroupUserManager {
    tableName = "groupUserTable";
    private static instance: GroupUserManager;
    static getInstance() {
        if (!GroupUserManager.instance) {
            GroupUserManager.instance = new GroupUserManager();
        }
        return GroupUserManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY,
            groupId INTEGER,
            userId INTEGER,
            userHeadUrl TEXT,
            userMarkName TEXT,
            userNick TEXT,
            userGroupNick TEXT,
            userGroupHead TEXT,
            isFriend INTEGER,
            userName TEXT,
            isDeputyGroupMaster TEXT,
            isGroupMaster TEXT,
            UNIQUE(groupId,userId)
        )`;
        return new Promise<void>((resolve, reject) => {
            const db = getDatabaseConnection()
            db.run(sql, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async getUserByGroupIdAndUserIds(groupId:number,userIds:number[]): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const placeholders = userIds.map(() => "?").join(",");
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? AND userId IN (${placeholders})`;
            const params = [groupId, ...userIds];
            const db = getDatabaseConnection()
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error("getUserByGroupIdAndUserIds error:", err);
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    async deleteUserByGroupIdAndUserIds(groupId:number, userIds:number[]):Promise<void> {
        return new Promise<void>((resolve, reject) => {
            const placeholders = userIds.map(() => "?").join(",");
            const sql = `DELETE FROM ${this.tableName} WHERE groupId = ? AND userId IN (${placeholders})`;
            const params = [groupId, ...userIds];
            const db = getDatabaseConnection()
            db.run(sql, params, function (err) {
                if (err) {
                    console.error("deleteUserByGroupIdAndUserId error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async batchInsertOrUpdateUsers(users): Promise<void> {
        if (!users.length) return;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                try {
                    const stmt = db.prepare(
                        `INSERT OR REPLACE INTO ${this.tableName} 
                        (groupId, userId, userHeadUrl, userMarkName, userNick, userGroupNick, userGroupHead, isFriend,userName,isGroupMaster,isDeputyGroupMaster,orderIndex) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?,?,?,?,?)`
                    );

                    for (const user of users) {
                        stmt.run([
                            user.groupId,
                            user.userId,
                            user.userHeadUrl || null,
                            user.userMarkName || null,
                            user.userNick || null,
                            user.userGroupNick || null,
                            user.userGroupHead || null,
                            user.isFriend || 0,
                            user.userName || null,
                            user.isGroupMaster || null,
                            user.isDeputyGroupMaster || null,
                            user.orderIndex || null,
                        ]);
                    }

                    stmt.finalize();

                    db.run("COMMIT", (err) => {
                        if (err) {
                            console.error("Transaction commit failed:", err);
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                } catch (err) {
                    db.run("ROLLBACK", () => {
                        console.error("Transaction rolled back due to error:", err);
                        reject(err);
                    });
                }
            });
        });
    }

    async getGroupAllUsersByGroupId(groupId:number): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? order by orderIndex asc`;
            const params = [groupId];
            const db = getDatabaseConnection()
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error("getGroupUserByGroupId error:", err);
                    reject(err);
                } else {
                    // 创建时间排序
                    resolve(rows || []);
                }
            });
        });
    }
    // 删除群成员，然后插入新群成员batchInsertOrUpdateUsers
    async replaceGroupUsers(groupId:number,users:any[]): Promise<void> {
        return new Promise((resolve, reject) => {
            const sql = `DELETE FROM ${this.tableName} WHERE groupId = ?`;
            const params = [groupId];
            const db = getDatabaseConnection()
            db.run(sql, params, async (err) => {
                if (err) {
                    console.error("deleteGroupUser error:", err);
                    reject(err);
                } else {
                    await this.batchInsertOrUpdateUsers(users);
                    resolve();
                }
            });
        });
    }
    async getGroupUserByUserId(groupId:number,userId:number): Promise<any | null> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? AND userId = ?`;
            const params = [groupId,userId];
            const db = getDatabaseConnection()
            db.all(sql, params, (err, rows:any[]) => {
                if (err) {  
                    console.error("getGroupUserByUserId error:", err);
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
}

export default GroupUserManager.getInstance();
