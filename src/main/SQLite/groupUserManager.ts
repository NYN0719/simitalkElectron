import { getDatabaseConnection } from "./SQLiteUtils";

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

    async getUserByGroupIdAndUserIds(groupId:number,userIds:number[]): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const placeholders = userIds.map(() => "?").join(",");
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? AND userId IN (${placeholders})`;
            const params = [groupId, ...userIds];
            const db = getDatabaseConnection();
            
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
            const db = getDatabaseConnection();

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

        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                try {
                    const stmt = db.prepare(
                        `INSERT OR REPLACE INTO ${this.tableName} 
                        (groupId, userId, userHeadUrl, userMarkName, userNick, userGroupNick, userGroupHead, isFriend,userName,isGroupMaster,isDeputyGroupMaster,createTime) 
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
                            user.createTime || null,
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
            // createTime 按照升序排序，isGroupMaster 和 isDeputyGroupMaster 按照升序排序
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? order by isGroupMaster desc ,isDeputyGroupMaster desc,createTime asc`;
            const params = [groupId];
            const db = getDatabaseConnection();
            db.all(sql, params, (err, rows) => {
                if (err) {
                    console.error("getGroupUserByGroupId error:", err);
                    reject(err);
                } else {
                    // 创建时间排序
                    // const newRows = rows.sort((a, b) => b.createTime - a.createTime);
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
            const db = getDatabaseConnection();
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
}

export default GroupUserManager.getInstance();
