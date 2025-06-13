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
}

export default GroupUserManager.getInstance();
