import { BrowserWindow, ipcMain, webContents } from "electron";
import windowManager from "../utils/windowManager";
import sessionManager from "../SQLite/sessionManager";
import { getDatabaseConnection } from "../SQLite/SQLiteUtils";
import groupUserManager from "../SQLite/groupUserManager";
import { pinyin } from "pinyin-pro";
import { getI18nMainPath } from "../utils/i18n";

const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development";

let sessionId: number | null = null;
let searchWindow: BrowserWindow | null = null;
let callerWindowId: number | null = null; // 记录调用历史窗口的窗口 ID
const pageSize = 20;
const tableName = "msgTable";

ipcMain.on("open-history-window", (event, arg) => {

    sessionId = arg.sessionId;
    callerWindowId = arg.callerWindowId || null; // 保存调用窗口的 ID
    
    if (searchWindow) {
        searchWindow.webContents.reload();
        searchWindow.focus();
        return;
    }

    const window = windowManager.createWindow('sessionHistory', {
        width: 500,
        height: 714,
        minWidth: 500,
        maxWidth: 600,
        resizable: false,
        show: false,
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
        thirdType: arg.thirdType,
    })

    window.on('ready-to-show', () => {
        window.webContents.send('initData', arg);
        window.show();
        window.focus();
    })

    window.on('closed', () => {
        sessionId = null;
        searchWindow = null;
        callerWindowId = null; // 清除调用窗口 ID
    })
    searchWindow = window;
});

// 查询历史窗口状态，供渲染进程决定是否需要重新打开
ipcMain.handle('history-window-status', () => ({
    open: !!searchWindow,
    sessionId,
    focused: searchWindow?.isFocused() ?? false,
}));

// 聚焦已存在的历史窗口
ipcMain.on('focus-history-window', () => {
    if (searchWindow) {
        searchWindow.show();
        searchWindow.focus();
    }
});

// 更新历史窗口的调用窗口 ID
ipcMain.on('update-history-caller-window', (event, arg) => {
    if (arg.callerWindowId !== undefined) {
        callerWindowId = arg.callerWindowId;
        console.log('[sessionSearch] 更新历史窗口调用者 ID:', callerWindowId);
    }
});

// 通知指定窗口（历史窗口对应的调用窗口）
ipcMain.on("notifyTargetWindow", (e, data) => {
    if (!data?.method) return;
    
    // 获取目标窗口（默认为调用历史窗口的窗口）
    const targetWebContents = callerWindowId ? webContents.fromId(callerWindowId) : null;
    
    if (!targetWebContents || targetWebContents.isDestroyed()) {
        console.warn("notifyTargetWindow: target window not available, callerWindowId:", callerWindowId);
        return;
    }

    // 发送消息到指定窗口
    targetWebContents.send(data.method, data.data || {});

    // 如果需要聚焦窗口
    if (data.focus) {
        const targetWindow = BrowserWindow.fromWebContents(targetWebContents);
        if (targetWindow) {
            if (!targetWindow.isVisible()) {
                targetWindow.show();
            }
            if (targetWindow.isMinimized()) {
                targetWindow.restore();
            }
            targetWindow.focus();
        }
    }
});

ipcMain.on("sessionHistory", (event, arg) => {
    switch (arg.method) {
        case "getSessionInfo":
            getSessionInfo();
            break;
        case "getSearchResult":
            getSearchResult(arg.data || {});
            break;
        case "getGroupUserList":
            getGroupUserList(arg.data);
            break;
        case "getActiveDays":
            getActiveDays(arg.data);
            break;
        case "getImages":
            getImages(arg.data);
            break;
        case "getFiles":
            getFiles(arg.data);
            break;
        case "getLinks":
            getLinks(arg.data);
            break;
        case "getDateList":
            getDateList(arg.data);
            break;
        case "getUserData":
            getUserData(arg.data);
            break;
    }
});

async function getSearchResult(data) {
    if (!sessionId) return;
    let sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgTime < ${data.msgTime || Date.now()} AND msgType != 11`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime DESC LIMIT 20`;
    console.log('sql', sql)
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getAllChats error:", err);
            return;
        }
        searchWindow?.webContents.send("search-result", !data.keyword ? rows : rows.filter((item: any) => checkMsgContent(item, data.keyword)));
    })
}

async function getDateList(data) {
    if (!sessionId) return;
    let sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgTime > ${data.start} AND msgTime < ${data.end} AND msgType != 11`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime ASC`;
    console.log(sql);
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getDateList error:", err);
            return;
        }
        searchWindow?.webContents.send("history-day", {
            rows: !data.keyword ? rows : rows.filter((item: any) => checkMsgContent(item, data.keyword)),
            type: data.type
        });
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

async function getGroupUserList(data) {
    if (!sessionId) return;
    const userList = await groupUserManager.getGroupAllUsersByGroupId(sessionId)
    userList.forEach((item: any) => {
        item.groupType = pinyin(item.userMarkName || item.userNick)[0].toUpperCase();
        if (!item.groupType.match(/^[a-zA-Z]$/)) {
            item.groupType = '#';
        }
    });
    searchWindow?.webContents.send("group-user-list", userList);
}

async function getActiveDays(data) {
    if (!sessionId) return;
    const sql = `SELECT DISTINCT DATE(msgTime/1000, 'unixepoch', 'localtime') AS activeDate FROM ${tableName} WHERE sessionID = ${sessionId}`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getActiveDays error:", err);
            return;
        }
        searchWindow?.webContents.send("active-days", rows.map((item: any) => item.activeDate).sort((a: string | null, b: string | null) => {
            if (!a && !b) return 0;
            if (!a) return 1;
            if (!b) return -1;
            return a.localeCompare(b);
        }));
    })
}

async function getImages(data: any = {}) {
    if (!sessionId) return;
    if (data.keyword) {
        searchWindow?.webContents.send("history-images", []);
        return;
    }
    // 添加月份字段并按时间倒序排序
    let sql = `SELECT *, strftime('%Y-%m', msgTime/1000, 'unixepoch', 'localtime') as month FROM ${tableName} WHERE sessionID = ${sessionId} AND (msgType = 1 OR msgType = 13)`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime DESC`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getImages error:", err);
            return;
        }

        rows = parseAndFilterMsgContent(rows);

        // 计算时间边界
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        // 本周开始（周一为一周开始）
        const dayOfWeek = now.getDay();
        const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset).getTime();

        // 本月开始
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

        // 分组数据
        const groupedData: { month: string; items: any[] }[] = [];
        const todayItems: any[] = [];
        const weekItems: any[] = [];
        const monthItems: any[] = [];
        const monthMap = new Map<string, any[]>();

        rows.forEach((row: any) => {
            const msgTime = row.msgTime;
            if (msgTime >= todayStart) {
                // 当天
                todayItems.push(row);
            } else if (msgTime >= weekStart) {
                // 本周（不包含当天）
                weekItems.push(row);
            } else if (msgTime >= monthStart) {
                // 本月（不包含本周）
                monthItems.push(row);
            } else {
                // 按月分组
                const month = row.month;
                if (!monthMap.has(month)) {
                    monthMap.set(month, []);
                }
                monthMap.get(month)?.push(row);
            }
        });

        // 按顺序添加分组
        if (todayItems.length > 0) {
            groupedData.push({ month: getI18nMainPath('sessionHistory.today'), items: todayItems });
        }
        if (weekItems.length > 0) {
            groupedData.push({ month: getI18nMainPath('sessionHistory.week'), items: weekItems });
        }
        if (monthItems.length > 0) {
            groupedData.push({ month: getI18nMainPath('sessionHistory.month'), items: monthItems });
        }

        // 添加按月分组的数据
        monthMap.forEach((items, month) => {
            groupedData.push({ month, items });
        });

        searchWindow?.webContents.send("history-images", groupedData);
    })
}

async function getFiles(data: any = {}) {
    if (!sessionId) return;
    let sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgType = 5`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime DESC`;

    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getFiles error:", err);
            return;
        }
        searchWindow?.webContents.send("history-files", parseAndFilterMsgContent(rows, data.keyword));
    })
}

async function getLinks(data: any = {}) {
    if (!sessionId) return;
    let sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND msgType = 70`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime DESC`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getLinks error:", err);
            return;
        }
        searchWindow?.webContents.send("history-links", parseAndFilterMsgContent(rows));
    })
}

async function getUserData(data) {
    if (!sessionId) return;
    let sql = `SELECT * FROM ${tableName} WHERE sessionID = ${sessionId} AND senderID = ${data.userId} AND msgType != 11`;
    if (data.keyword) {
        sql += ` AND msgContent LIKE '%${data.keyword}%'`;
    }
    sql += ` ORDER BY msgTime DESC`;
    const db = await getDatabaseConnection();
    db?.all(sql, [], (err, rows) => {
        if (err) {
            console.error("getUserData error:", err);
            return;
        }
        searchWindow?.webContents.send("history-user", !data.keyword ? rows : rows.filter((item: any) => checkMsgContent(item, data.keyword)));
    })
}


function parseAndFilterMsgContent(rows, keyword = '') {
    const result: any[] = [];
    rows.forEach((item: any) => {
        try {
            item.msgContent = JSON.parse(item.msgContent);
        } catch (e) {
            console.error("getFiles error:", e);
        }
        if (checkMsgContent(item, keyword)) {
            result.push(item);
        }
    })
    return result;
}

function checkMsgContent(chatItem, keyword) {
    try {
        const msgContent = JSON.parse(chatItem.msgContent);
        if (chatItem.msgType === 5) {
            if (!msgContent.fileName.includes(keyword)) {
                return false;
            }
        } else if (chatItem.msgType === 70) {
            if (!msgContent.referrer.includes(keyword)) {
                return false;
            }
        } else if (chatItem.msgType === 25) {
            if (!msgContent.text.includes(keyword)) {
                return false;
            }
        } else if (chatItem.msgType === 13 || chatItem.msgType === 1) {
            return false;
        } else if (chatItem.msgType === 69) {
            if (!msgContent.contentPreview.includes(keyword)) {
                return false;
            }
        } else if (chatItem.msgType === 71) {
            let simiOfficialContent = msgContent.simiOfficialContent;
            if(simiOfficialContent){
                simiOfficialContent = JSON.parse(simiOfficialContent);
                if(!simiOfficialContent.title.includes(keyword)){
                    return false;
                }
            }
            if (!msgContent.title.includes(keyword)) {
                return false;
            }
        }
        return true;
    } catch (e) {
        console.error("getFiles error:", e);
        return true;
    }
}