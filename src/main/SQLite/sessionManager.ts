import {getDatabaseConnection} from "./SQLiteUtils";

class SessionManager {
    tableName = "sessionList";
    private static instance: SessionManager;

    static getInstance() {
        if (!SessionManager.instance) {
            SessionManager.instance = new SessionManager();
        }
        return SessionManager.instance;
    }

    async createTable() {
        const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName}
        (
            ID INTEGER PRIMARY KEY, 
            thirdID INTEGER, 
            thirdType INTEGER, 
            sessionPic TEXT, 
            sessionName TEXT, 
            isTop INTEGER, 
            sessionContent TEXT, 
            sessionTime INTEGER, 
            unreadNum INTEGER, 
            show INTEGER, 
            disturbSetting TEXT, 
            UNIQUE ( thirdID)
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

    getAllSessionsFromTable() {
        const db = getDatabaseConnection();
        return new Promise((resolve, reject) => {
            db.all(
                `SELECT * FROM ${this.tableName} ORDER BY sessionTime DESC`,
                function (err, row) {
                    if (err) {
                        console.error("Error in getAllSessionsFromTable:", err.message);
                        reject(err);
                    } else {
                        if (row) {
                            resolve(row);
                        } else {
                            resolve([]);
                        }
                    }
                }
            );
        });
    }

    async batchInsertOrUpdateSessions(sessions): Promise<void> {
        if (!sessions.length) return;

        const db = getDatabaseConnection();
        return new Promise<void>((resolve, reject) => {
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                try {
                    const stmt = db.prepare(
                        `INSERT OR REPLACE INTO ${this.tableName} 
                        ( thirdID, thirdType, sessionPic, sessionName, isTop, sessionContent, sessionTime, unreadNum, show, disturbSetting)
                        VALUES
                        ( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    );

                    for (const session of sessions) {
                        stmt.run([
                            session.thirdID,
                            session.thirdType,
                            session.sessionPic || null,
                            session.sessionName || null,
                            session.isTop || null,
                            session.sessionContent || null,
                            session.sessionTime || null,
                            session.unreadNum || 0,
                            session.show || null,
                            session.disturbSetting || null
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

    async getSessionByThirdID(thirdID: number): Promise<any | null> {
        const db = getDatabaseConnection();
        const sql = `SELECT * FROM ${this.tableName} WHERE thirdID = ?`;

        return new Promise<any | null>((resolve, reject) => {
            db.get(sql, [thirdID], (err, row: any) => {
                if (err) {
                    console.error("getSessionByThirdID error:", err);
                    reject(err);
                } else {
                    resolve(row || null);
                }
            });
        });
    }

    async updateSessionByThirdID(thirdID: number, data: any): Promise<void> {
        const db = getDatabaseConnection();
        const fields = Object.keys(data);
        if (fields.length === 0) {
            return Promise.resolve();
        }

        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = fields.map(key => data[key]);
        params.push(thirdID);

        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE thirdID = ?`;

        return new Promise<void>((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) {
                    console.error("updateSessionByThirdID error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }

    async deleteSessionByThirdID(thirdID: number): Promise<void> {
        const db = getDatabaseConnection();
        const sql = `DELETE FROM ${this.tableName} WHERE thirdID = ?`;

        return new Promise<void>((resolve, reject) => {
            db.run(sql, [thirdID], function(err) {
                if (err) {
                    console.error("deleteSessionByThirdID error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    }
}

export default SessionManager.getInstance();
