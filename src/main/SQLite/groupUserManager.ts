import { getDatabaseConnection,checkAndAddColumnsIfNeeded } from "./SQLiteUtils";

class GroupUserManager {
    tableName = "groupUserTable";
    private static instance: GroupUserManager;
    fieldsMap = {
        groupId: "INTEGER",
        userId: "INTEGER",
        userHeadUrl: "TEXT",
        userMarkName: "TEXT",
        userNick: "TEXT",
        userGroupNick: "TEXT",
        userGroupHead: "TEXT",
        isFriend: "INTEGER",
        userName: "TEXT",
        isDeputyGroupMaster: "INTEGER",
        isGroupMaster: "INTEGER",
        orderIndex:"INTEGER",
        revokePermissions:"INTEGER",//撤回权限 1 有 0 无
        userWordsState:"INTEGER",//用户禁言状态 1 禁言 0 未禁言
    }
    static getInstance() {
        if (!GroupUserManager.instance) {
            GroupUserManager.instance = new GroupUserManager();
        }
        return GroupUserManager.instance;
    }

    async createTable() {
       let sqlStr = Object.keys(this.fieldsMap).map(key => `${key} ${this.fieldsMap[key]}`).join(",");
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            ${sqlStr},
            UNIQUE(groupId,userId)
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

    async getUserByGroupIdAndUserIds(groupId:number,userIds:number[]): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const placeholders = userIds.map(() => "?").join(",");
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? AND userId IN (${placeholders})`;
            const params = [groupId, ...userIds];
            const db = getDatabaseConnection();
            
            db?.all(sql, params, (err, rows) => {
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

            db?.run(sql, params, function (err) {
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
            db?.serialize(() => {
                db?.run("BEGIN TRANSACTION");

                try {
                    let sqlStr = Object.keys(this.fieldsMap).map(key => `${key}`).join(",");
                    let sqlValues = Object.keys(this.fieldsMap).map(key => `?`).join(",");
                    const stmt = db?.prepare(
                        `INSERT OR REPLACE INTO ${this.tableName} 
                        (${sqlStr}) 
                        VALUES (${sqlValues})`
                    );
                    

                    for (const user of users) {
                        let params = Object.keys(this.fieldsMap).map(key => user[key] || null);
                        stmt.run(params);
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

    async getGroupAllUsersByGroupId(groupId:number): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE groupId = ? order by orderIndex asc`;
            const params = [groupId];
            const db = getDatabaseConnection();
            db?.all(sql, params, (err, rows) => {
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
        if(!users.length) return;
        return new Promise((resolve, reject) => {
            const sql = `DELETE FROM ${this.tableName} WHERE groupId = ?`;
            const params = [groupId];
            const db = getDatabaseConnection();
            db?.run(sql, params, async (err) => {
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
