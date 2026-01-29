import { getDatabaseConnection,checkAndAddColumnsIfNeeded } from "./SQLiteUtils";
import BlacklistManager from "./blacklistManager";
/**
 * 自己好友表
 */
class FriendManager {
    tableName = "friendTable";
     
    fieldsMap = {
        userId: "INTEGER",
        userSex: "INTEGER",
        redWalletMin: "INTEGER",
        notActive: "INTEGER",
        isOpenDisturb: "INTEGER",
        isSpecial: "INTEGER",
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
        userQrcodeUrl: "TEXT"
    }
    private static instance: FriendManager;
    static getInstance() {
        if (!FriendManager.instance) {
            FriendManager.instance = new FriendManager();
        }
        return FriendManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER UNIQUE,
            userSex INTEGER,
            redWalletMin INTEGER,
            notActive INTEGER,
            isOpenDisturb INTEGER,
            isSpecial BOOLEAN,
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
            userQrcodeUrl TEXT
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

    async getFriendByUserId(userId:number): Promise<any | null> {
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName} WHERE userId = ?`;
            const db = getDatabaseConnection()
            db?.all(sql, [userId], async(err, rows:{}[]) => {
                if (err) {
                    console.error("getFriendByUserId error:", err);
                    reject(err);
                } else {
                    if(rows.length){
                        resolve({...rows[0], isBlacklisted: false});   
                    }else{
                         // 如果好友表中没有，尝试从黑名单表获取
                        const blacklistUser = await BlacklistManager.getBlacklistUserByUserId(userId);
                        if (blacklistUser) {
                            resolve({ ...blacklistUser, isBlacklisted: true });
                        }else{
                            resolve(null)
                        }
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
    async batchInsertOrUpdateFriends(users:any[]): Promise<void> {
        if (!users.length) return;
        await this.clearTableData()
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
                            user.isSpecial,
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
                            user.userQrcodeUrl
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

    // 删除好友，然后插入新好友
    async replaceFriends(users:any[]): Promise<void> {
        if(!users.length) return;
        await this.batchInsertOrUpdateFriends(users);
    }
    async getAllFriends(){
        return new Promise((resolve, reject) => {
            const sql = `SELECT * FROM ${this.tableName}`;
            const db = getDatabaseConnection()
            db?.all(sql, (err, rows) => {
                if (err) {
                    console.error("getAllFriends error:", err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }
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

export default FriendManager.getInstance();
