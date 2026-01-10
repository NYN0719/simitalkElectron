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