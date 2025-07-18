import { getDatabaseConnection } from "./index";
/**
 * 自己好友表
 */
class FriendManager {
    tableName = "friendTable";
    private static instance: FriendManager;
    static getInstance() {
        if (!FriendManager.instance) {
            FriendManager.instance = new FriendManager();
        }
        return FriendManager.instance;
    }
/**
 * 
 * @returns   userSex: 1,
    redWalletMin: 0,
    notActive: 0,
    isOpenDisturb: false,
    userName: '0670ddasa',
    artificialLanguage: 0,
    userId: 10000047,
    userPk: 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCZeTvjO1Yx2BP3sKFtbbS5GaT2Lp4i8W2E2CyT\n' +
      'tfUGCrxS1ssoNjrtP7kM1udpnUXtR0l9fFHFBNBQv0wvUfmotLz4RoEjFhSghGH3lzV/wUWUzFZ3\n' +
      'Q5ABmNXDWNNMCirK2nvI09IGsAFVzqmzSxa8M2Ohzhx5AdNje0yxDiU0KwIDAQAB',
    userHeadUrl: 'https://oss-ga.simitalk.top/n/idpdeuxb29fz/b/bucket-im/o/im-avatar/2025-07-18/e7o23-1752809663554.jpg',
    userCode: 'RAmSH3114524',
    artificialType: 0,
    redWalletMax: 0,
    userNick: '111',
    markName: '111',
    userSign: '11111111111111111111111111111111',
    createTime: '2025-06-14T12:29:29.000+00:00',
    userAccount: '15516200670',
    friendNickLetter: '#',
    userQrcodeUrl: 'https://idpdeuxb29fz.objectstorage.ap-tokyo-1.oci.customer-oci.com/n/idpdeuxb29fz/b/bucket-im/o/im-qrcode/2025-05-21/V2-ijbtx-1747816488346.png'
 */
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
}

export default FriendManager.getInstance();
