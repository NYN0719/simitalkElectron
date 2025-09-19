import { getDatabaseConnection, checkAndAddColumnsIfNeeded } from "./SQLiteUtils";

/**
 * 黑名单表管理器 和好友表结构完全一样，有些鸡肋，主要为了兼容查询用户详情
 */
class BlacklistManager {
    tableName = "blacklistTable";
     
    fieldsMap = {
        userId: "INTEGER",
        userSex: "INTEGER",
        redWalletMin: "INTEGER",
        notActive: "INTEGER",
        isOpenDisturb: "INTEGER",
        userName: "TEXT",
        artificialLanguage: "INTEGER",
        userPk: "TEXT",
        userHeadUrl: "TEXT",
        userCode: "TEXT",
        artificialType: "INTEGER",
        redWalletMax: "INTEGER",
        userNick: "TEXT",
        markName: "TEXT",
        userSign: "TEXT",
        createTime: "TEXT",
        userAccount: "TEXT",
        friendNickLetter: "TEXT",
        userQrcodeUrl: "TEXT",
        blacklistTime: "TEXT" // 加入黑名单的时间
    }

    private static instance: BlacklistManager;
    
    static getInstance() {
        if (!BlacklistManager.instance) {
            BlacklistManager.instance = new BlacklistManager();
        }
        return BlacklistManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER UNIQUE,
            userSex INTEGER,
            redWalletMin INTEGER,
            notActive INTEGER,
            isOpenDisturb INTEGER,
            userName TEXT,
            artificialLanguage INTEGER,
            userPk TEXT,
            userHeadUrl TEXT,
            userCode TEXT,
            artificialType INTEGER,
            redWalletMax INTEGER,
            userNick TEXT,
            markName TEXT,
            userSign TEXT,
            createTime TEXT,
            userAccount TEXT,
            friendNickLetter TEXT,
            userQrcodeUrl TEXT,
            blacklistTime TEXT
        )`;
        return new Promise<void>((resolve, reject) => {
            const db = getDatabaseConnection()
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

    // 根据用户ID获取黑名单用户信息
    async getBlacklistUserByUserId(userId: number): Promise<any | null> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE userId = ?`;
            const db = getDatabaseConnection()
            db?.all(sql, [userId], (err, rows) => {
                if (err) {
                    console.error("getBlacklistUserByUserId error:", err);
                    reject(err);
                } else {
                    if (rows.length) {
                        resolve(rows[0]);   
                    } else {
                        resolve(null);
                    }
                }
            });
        });
    }

    // 添加用户到黑名单
    async addToBlacklist(userInfo: any): Promise<void> {
        const fields = Object.keys(this.fieldsMap);
        const sql = `INSERT OR REPLACE INTO ${this.tableName} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`;
        const db = getDatabaseConnection()
        
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [
                userInfo.userId,
                userInfo.userSex,
                userInfo.redWalletMin,
                userInfo.notActive,
                userInfo.isOpenDisturb,
                userInfo.userName,
                userInfo.artificialLanguage,
                userInfo.userPk,
                userInfo.userHeadUrl,
                userInfo.userCode,
                userInfo.artificialType,
                userInfo.redWalletMax,
                userInfo.userNick,
                userInfo.markName,
                userInfo.userSign,
                userInfo.createTime,
                userInfo.userAccount,
                userInfo.friendNickLetter,
                userInfo.userQrcodeUrl,
                new Date().toISOString() // blacklistTime
            ], (err) => {
                if (err) {
                    console.error("addToBlacklist error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    // 从黑名单中移除用户
    async removeFromBlacklist(userId: number): Promise<void> {
        const sql = `DELETE FROM ${this.tableName} WHERE userId = ?`;
        const db = getDatabaseConnection()
        
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, [userId], (err) => {
                if (err) {
                    console.error("removeFromBlacklist error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    // 获取所有黑名单用户
    async getAllBlacklistUsers(): Promise<any[]> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} ORDER BY blacklistTime DESC`;
            const db = getDatabaseConnection()
            db?.all(sql, (err, rows) => {
                if (err) {
                    console.error("getAllBlacklistUsers error:", err);
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    // 检查用户是否在黑名单中
    async isUserInBlacklist(userId: number): Promise<boolean> {
        const user = await this.getBlacklistUserByUserId(userId);
        return user !== null;
    }

    // 清除所有黑名单数据
    async clearBlacklistData(): Promise<void> {
        const sql = `DELETE FROM ${this.tableName}`;
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.run(sql, (err) => {
                if (err) {  
                    console.error("clearBlacklistData error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
    // 批量插入或更新黑名单
    async batchInsertOrUpdateBlacklist(users:any[]): Promise<void> {
        if(!users.length) return;
        const fields = Object.keys(this.fieldsMap);
        const db = getDatabaseConnection()
        return new Promise<void>((resolve, reject) => {
            db?.serialize(() => {
                db?.run("BEGIN TRANSACTION");
                const sql = `INSERT OR REPLACE INTO ${this.tableName} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`
                try {
                    const stmt = db.prepare(sql);
                    for (const user of users) {
                        stmt.run([
                            user.userId,
                            user.userSex,
                            user.redWalletMin,
                            user.notActive,
                            user.isOpenDisturb,
                            user.userName,
                            user.artificialLanguage,
                            user.userPk,
                            user.userHeadUrl,
                            user.userCode,
                            user.artificialType,
                            user.redWalletMax,
                            user.userNick,
                            user.markName,
                            user.userSign,
                            user.createTime,
                            user.userAccount,
                            user.friendNickLetter,
                            user.userQrcodeUrl,
                            new Date().toISOString() // blacklistTime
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
    // 删除黑名单，然后插入新黑名单                                                                     
    async replaceBlacklist(users:any[]): Promise<void> {
        if(!users.length) return;
        await this.clearBlacklistData()                                                             
        await this.batchInsertOrUpdateBlacklist(users);
    }
    // 删除表
    async deleteTable(): Promise<void> {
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

export default BlacklistManager.getInstance();
