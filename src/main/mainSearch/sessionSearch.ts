import { BrowserWindow, ipcMain } from "electron";
import windowManager from "../utils/windowManager";
import sessionManager from "../SQLite/sessionManager";
import { getDatabaseConnection } from "../SQLite/SQLiteUtils";
import groupUserManager from "../SQLite/groupUserManager";

const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development";

let sessionId: number | null = null;
let searchWindow: BrowserWindow | null = null;
const pageSize = 20;
const tableName = "msgTable";

ipcMain.on("open-history-window", (event, arg) => {
    sessionId = arg.sessionId;

    const window = windowManager.createWindow('sessionHistory', {
        width: 540,
        height: 714,
        resizable: isDev,
        show: true,
        frame: false,
        closable: true,
        minimizable: true,
        fullscreenable: false,
        webPreferences: {
            devTools: isDev,
        },
        titleBarStyle: "hidden",
        titleBarOverlay: process.platform !== "darwin" ? {
            color: "#00000000",
            height: 30
        } : {
            color: "transparent",
        },
    }, 'sessionHistory', {
        sessionId: arg.sessionId,
    })

    window.on('closed', () => {
        sessionId = null;
        searchWindow = null;
    })
    searchWindow = window;
});

ipcMain.on("sessionHistory", (event, arg) => {
    switch (arg.method) {
        case "getSessionInfo":
            getSessionInfo();
            break;
        case "getSearchResult":
            getSearchResult(arg);
            break;
        case "getGroupUserList":
            getGroupUserList();
            break;
        case "getActiveDays":
            getActiveDays();
            break;
        case "getImages":
            getImages();
            break;
        case "getFiles":
            getFiles();
            break;
        case "getLinks":
            getLinks();
            break;
    }
});

async function getSearchResult(data) {
    if (!sessionId) return;
    getAllChats(data);
}

async function getAllChats(data) {
    const sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgTime < ${data.msgTime || Date.now()} limit 5`;
    console.log('sql', sql)
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getAllChats error:", err);
            return;
        }
        searchWindow?.webContents.send("search-result", rows);
    })
}

async function getSessionInfo() {
    if (!sessionId) return;
    const sessionInfo = await sessionManager.getSessionByThirdID(sessionId);
    if (!sessionInfo[0]) {
        console.log("未查询到sessionInfo")
        return;
    };
    searchWindow?.webContents.send("session-info", sessionInfo[0]);
}

async function getGroupUserList() {
    if (!sessionId) return;
    const userList = await groupUserManager.getGroupAllUsersByGroupId(sessionId)
    searchWindow?.webContents.send("group-user-list", userList);
}

async function getActiveDays() {
    if (!sessionId) return;
    const sql = `SELECT DISTINCT DATE(msgTime/1000, 'unixepoch', 'localtime') AS activeDate FROM ${tableName} WHERE sessionID = ${sessionId}`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getActiveDays error:", err);
            return;
        }
        searchWindow?.webContents.send("active-days", rows.map((item: any) => item.activeDate));
    })
}

async function getImages() {
    if (!sessionId) return;
    // 添加月份字段并按时间倒序排序
    const sql = `SELECT *, strftime('%Y-%m', msgTime/1000, 'unixepoch', 'localtime') as month FROM ${tableName} WHERE sessionID = ${sessionId} AND (msgType = 1 OR msgType = 13) ORDER BY msgTime DESC`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getImages error:", err);
            return;
        }

        // 在后端按月份分组数据
        const groupedData: { month: string; items: any[] }[] = [];
        const monthMap = new Map<string, any[]>();

        rows.forEach((row: any) => {
            const month = row.month;
            if (!monthMap.has(month)) {
                monthMap.set(month, []);
            }
            monthMap.get(month)?.push(row);
        });

        // 转换为数组格式，保持月份倒序
        monthMap.forEach((items, month) => {
            groupedData.push({ month, items });
        });

        searchWindow?.webContents.send("history-images", groupedData);
    })
}

async function getFiles() {
    if (!sessionId) return;
    const sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgType = 5 ORDER BY msgTime DESC`;

    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getFiles error:", err);
            return;
        }
        searchWindow?.webContents.send("history-files", parseMsgContent(rows));
    })
}

async function getLinks(){
    if (!sessionId) return;
    const sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgType = 70 ORDER BY msgTime DESC`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getLinks error:", err);
            return;
        }
        searchWindow?.webContents.send("history-links", parseMsgContent(rows));
    })
}


function parseMsgContent(rows){
    rows.forEach((item: any) => {
        try {
            item.msgContent = JSON.parse(item.msgContent);
        } catch (e) {
            console.error("getFiles error:", e);
        }
    })
    return rows;
}