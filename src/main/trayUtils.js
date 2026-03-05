import { app, screen, ipcMain, nativeImage } from "electron";
import { tray, IconPath, myWindow } from "./index";
import windowManager from "./utils/windowManager.js";
import { getDatabaseConnection } from "./SQLite/SQLiteUtils.ts";
import os from "os";

let trayHoverWindow = null;
let trayHoverTimer = null;
let sessionTime = null;
let sessionList = [];
let windowWidth = 250;
let flashInterval = null;
let trayVisible = true;
let hoverTimeout = 400;
let isOnWindow = false;
let lastTrayMouseEnterAt = 0;
let lastSessionListUpdateAt = 0;

export function markTrayMouseEnter() {
    lastTrayMouseEnterAt = Date.now();
}

export function shouldIgnoreTrayClick() {
    // 防止“刚悬停/刚弹出未读列表”时误触发 click 把主窗口拉出来
    return Date.now() - lastTrayMouseEnterAt < 250;
}

ipcMain.on('tray-hover-window-mouseenter', () => {
    isOnWindow = true;
    clearTimeout(trayHoverTimer);
});

ipcMain.on('tray-hover-window-mouseleave', () => {
    isOnWindow = false;
    if(trayHoverTimer) {
        clearTimeout(trayHoverTimer);
    }
    trayHoverTimer = setTimeout(() => {
        hideTrayHoverWindow();
    }, hoverTimeout);
});

ipcMain.on('tray-hover-window-select-session', () => {
    hideTrayHoverWindow();
    updateSessionList();
    myWindow.show()
    myWindow.focus()
});

ipcMain.on('tray-hover-window-session-list-ready', (e, data) => {
    if (!trayHoverWindow || trayHoverWindow.isDestroyed()) return;
    trayHoverWindow.setResizable(true);
    trayHoverWindow.setSize(windowWidth, data)
    trayHoverWindow.setResizable(false);
    rePositionTrayHoverWindow();
});

ipcMain.on('tray-hover-window-ignore', () => {
    sessionTime = Date.now();
    hideTrayHoverWindow();
    stopTrayFlash();
    updateSessionList();

    // 在Windows平台上停止托盘图标闪烁
    if (process.platform === "win32") {
        // 发送停止闪烁的信号给主进程
        ipcMain.emit('stop-tray-flash');
    }
});

export function initTrayHoverWindow() {
    // updateSessionList();
    // 添加鼠标悬停事件
    trayHoverWindow = createTrayHoverWindow();

    tray.on('mouse-enter', async () => {
        markTrayMouseEnter();
        clearTimeout(trayHoverTimer);

        // 悬停时先尽量刷新一次未读列表（节流），避免 sessionList 过期导致“不弹窗”
        const now = Date.now();
        if (now - lastSessionListUpdateAt > 500) {
            lastSessionListUpdateAt = now;
            await updateSessionList();
        }

        if (sessionList.length > 0) {
            showTrayHoverWindow();

        }
    });

    tray.on('mouse-leave', () => {
        // 清除定时器
        if (trayHoverTimer) {
            clearTimeout(trayHoverTimer);
            trayHoverTimer = null;
        }
        if(isOnWindow) {
            return;
        }
        // 延迟隐藏悬停窗口
        trayHoverTimer = setTimeout(() => {
            hideTrayHoverWindow();
        }, hoverTimeout);
    });

    app.on('before-quit', () => {
        if (flashInterval) {
            clearInterval(flashInterval);
            flashInterval = null;
        }
        if (trayHoverTimer) {
            clearTimeout(trayHoverTimer);
            trayHoverTimer = null;
        }
        if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
            trayHoverWindow.close();
            trayHoverWindow = null;
        }
    });
};

export function showTrayHoverWindow() {
    if (!tray) return;
    if(!trayHoverWindow || trayHoverWindow.isDestroyed()) {
        trayHoverWindow = createTrayHoverWindow();
        // return;
    }
    rePositionTrayHoverWindow();

    // Windows/Linux 下用 showInactive，避免抢焦点导致体验不一致
    if (process.platform !== 'darwin' && typeof trayHoverWindow.showInactive === 'function') {
        trayHoverWindow.showInactive();
    } else {
        trayHoverWindow.show();
    }
}

export function isTrayHoverWindowVisible() {
    return !!(
        trayHoverWindow &&
        !trayHoverWindow.isDestroyed() &&
        trayHoverWindow.isVisible()
    );
}

export function hideTrayHoverWindow() {
    // return;
    if (!tray) return;
    if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
        trayHoverWindow.hide();
    }
}

export function createTrayHoverWindow() {
    if (!tray) return;

    if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
        return trayHoverWindow;
    }

    trayHoverWindow = windowManager.createWindow('TrayHover', {
        width: windowWidth,
        height: 300,
        minWidth: 100,
        maxHeight: windowWidth,
        minHeight: 50,
        frame: false,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        focusable: true,
        show: false,
        alwaysOnTop: true,
        webPreferences: {
            devTools: false,
        }
    }, 'tray-hover', {}, '', {
        showOnReady: false,
        openDevTools: false,
    });

    // 失去焦点时隐藏窗口
    trayHoverWindow.on('blur', () => {
        hideTrayHoverWindow();
    });

    // trayHoverWindow.on("ready-to-show", () => {
    //     notifyTrayRender('tray-hover-window-session-list', sessionList);
    // });

    trayHoverWindow.on("show", () => {
        notifyTrayRender('tray-hover-window-session-list', sessionList);
    });

    return trayHoverWindow;
}

export async function updateSessionList() {
    let sql;
    if (sessionTime) {
        sql = `SELECT * FROM sessionList WHERE thirdID IS NOT NULL AND sessionName IS NOT NULL AND sessionName != '' AND disturbSetting != 1 AND unreadNum > 0 AND sessionTime > ${sessionTime}`;
    } else {
        sql = `SELECT * FROM sessionList WHERE thirdID IS NOT NULL AND sessionName IS NOT NULL AND sessionName != '' AND disturbSetting != 1 AND unreadNum > 0 ORDER BY sessionTime DESC`;
    }
    try {
        sessionList = await runSql(sql);

        if(os.platform() === "win32") {
            if (sessionList.length > 0) {
                startTrayFlash();
            } else {
                stopTrayFlash();
            }
        }
    } catch (error) {
        console.error('getSessionList error', error)
    }
}

async function runSql(sql) {
    const db = getDatabaseConnection();
    return new Promise((resolve, reject) => {
        db.all(sql, function (err, rows) {
            if (err) {
                console.error('runSql error', err)
                resolve([])
            } else {
                resolve(rows);
            }
        });
    })
}

function notifyTrayRender(type, data) {
    if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
        trayHoverWindow.webContents.send(type, data);
    }
}

function rePositionTrayHoverWindow() {
    const trayBounds = tray.getBounds();
    // 获取屏幕信息
    const currentDisplay = screen.getDisplayNearestPoint({
        x: trayBounds.x,
        y: trayBounds.y
    });

    let x, y;

    if (process.platform === 'darwin') {
        // macOS: 托盘在顶部
        x = trayBounds.x + trayBounds.width / 2 - 100; // 居中对齐，窗口宽度200，所以减去100
        y = trayBounds.y + trayBounds.height + 5; // 托盘下方5像素
    } else {
        // Windows/Linux: 托盘通常在底部
        x = trayBounds.x + trayBounds.width / 2 - 100;
        y = trayBounds.y - trayHoverWindow.getBounds().height - 5; // 托盘上方，使用实际窗口高度 + 5像素间距
    }

    // 确保窗口不超出屏幕边界
    const windowHeight = trayHoverWindow.getBounds().height; // 使用实际窗口高度

    if (x < currentDisplay.bounds.x) {
        x = currentDisplay.bounds.x + 5;
    } else if (x + windowWidth > currentDisplay.bounds.x + currentDisplay.bounds.width) {
        x = currentDisplay.bounds.x + currentDisplay.bounds.width - windowWidth - 5;
    }

    if (y < currentDisplay.bounds.y) {
        y = currentDisplay.bounds.y + 5;
    } else if (y + windowHeight > currentDisplay.bounds.y + currentDisplay.bounds.height) {
        y = currentDisplay.bounds.y + currentDisplay.bounds.height - windowHeight - 5;
    }

    if(trayHoverWindow && !trayHoverWindow.isDestroyed()) {
        trayHoverWindow.setPosition(Math.round(x), Math.round(y));
    }
}

function stopTrayFlash() {
    if (tray) {
        tray.setImage(nativeImage.createFromPath(IconPath));
        clearInterval(flashInterval);
        flashInterval = null;
    }
}

function startTrayFlash() {
    if (flashInterval) {
        return;
    }
    flashInterval = setInterval(() => {
        if (trayVisible) {
            tray.setImage(nativeImage.createEmpty());
        } else {
            tray.setImage(nativeImage.createFromPath(IconPath));
        }
        trayVisible = !trayVisible;
    }, 500);
}

export function resetSessionList() {
    sessionList = [];
}