import { app, dialog, ipcMain, shell, BrowserWindow } from 'electron'
import path from 'path'
import https from 'https'
import { getSearchWindow, myWindow, searchWindow, updateUnreadCount } from '../index'
import windowManager from '../utils/windowManager.js'
import { notifyRendererSession } from '../handleMessage/session'
import { downloadFile, saveImageByBase64, openFile, closeOtherWindow } from '../utils'
import { createWebSocket, Offline } from '../socket'
import { updateState, getState, updateStateNoFilter } from '../ele-store'
import { initDB, closeDB } from '../SQLite/SQLiteUtils'
import './ipcMainGroupUser'
import './ipcMainImg'
import './ipcMainFile'
import './ipcMainChat'
import './ipcMainDownload'
import './ipcMainUserStore'
import './ipcMainCollection'
import sensitiveWordsManager from '../sensitiveWordsManager'
import { changeSessionStatus } from '../utils/session'
import mainSearch, { searchChatDetails, searchChatHistory } from "../mainSearch/mainSearch";
import "../mainSearch/sessionSearch";
import { downloadVideoImage } from '../handleMessage/videoMessage'
import { aesEncrypt, aesDecrypt } from '../utils'
import statistics from "../statistics";
import FriendManager from '../SQLite/friendManager'
import GroupManager from '../SQLite/groupManager'
import SessionManager from '../SQLite/sessionManager.ts'
import BlacklistManager from '../SQLite/blacklistManager'
import '../localMessage/index'
import FileDownloader from '../file/commonFileSliceDown'
function notifyRenderer(methodName, data) {
  const windows = BrowserWindow.getAllWindows();
  myWindow.webContents.send(methodName, data);
  windows.forEach((win) => {
    if (!win.isDestroyed()) {
      try {
        win.webContents.send(methodName, data);
      } catch (err) {
        console.warn('notifyRenderer failed', methodName, err?.message);
      }
    }
  });
}

export function notifySearchWindow(methodName, data) {
  searchWindow.webContents.send(methodName, data);
}

/**
 * 获取群信息
 * @param {Number} groupId 群ID
 * @returns {Promise} 包含群信息的 Promise 对象 
 */
function getGroupInfo(groupId) {
  return new Promise((resolve, reject) => {
    notifyRenderer('getGroupInfo', groupId);
    ipcMain.on('groupInfoResult', (event, args) => {
      resolve(args)
    })
  })
}
/**
 * 
 * @returns {Promise} 包含好友列表的 Promise 对象
 */

function updateFriendList() {
  return new Promise((resolve, reject) => {
    notifyRenderer('updateFriendList', {});
    ipcMain.on('updateFriendListResult', (event, args) => {
      resolve(args)
    })
  })
}

async function createBlacklistTables(event, blacklistList) {
  if (!blacklistList) {
    return
  }
  const blackFlatList = blacklistList.flatMap(item => {
    if (!item || !Array.isArray(item.data) || item.data.length === 0) {
      return [];
    }
    return item.data
  });
  if (blackFlatList.length) {
    BlacklistManager.replaceBlacklist(blackFlatList)
  } else {
    BlacklistManager.clearBlacklistData()
  }
  await BlacklistManager.replaceBlacklist(blackFlatList)
}

async function createFriendTables(event, friendList) {
  if (!friendList) {
    return
  }
  const friendFlatList = friendList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    return group.data
  });
  if (friendFlatList.length) {
    FriendManager.replaceFriends(friendFlatList)
  }
}


async function createGroupTables(event, groupList) {
  if (!groupList) {
    return
  }
  const groupFlatList = groupList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    let role = group.title;
    let data = group.data.map(item => ({ ...item, role }));
    return data
  });
  if (groupFlatList.length) {
    await GroupManager.replaceGroups(groupFlatList)
  }
}

function sendRefreshToken(data) {
  return new Promise((resolve, reject) => {
    notifyRenderer('refreshToken', {})
    //删除 refreshTokenResult 监听
    ipcMain.removeAllListeners('refreshTokenResult')
    ipcMain.on('refreshTokenResult', (event, args) => {
      resolve(args)
    })
  })
}

ipcMain.handle('getSessionByThirIdFromTable', (event, args) => {
  return SessionManager.getSessionByThirdID(args.thirdID)
})

ipcMain.on('changeSessionTable', async (event, args) => {
  try {
    await SessionManager.updateSessionByThirdID(args.thirdID, args)
    notifyRendererSession()
  } catch (error) {
    console.error('ipcMain changeSessionTable error:', error);
    console.error('ipcMain changeSessionTable error args:', args);
  }
})
ipcMain.on('changeSessionTable2', async (event, args) => {
  try {
    await SessionManager.updateSessionByThirdID(args.thirdID, args)
    notifyRendererSession()
  } catch (error) {
    console.error('ipcMain changeSessionTable2 error:', error);
    console.error('ipcMain changeSessionTable2 error args:', args);
  }
})
//添加session表字段
ipcMain.handle('addSessionColumn', async (event, args) => {
  await SessionManager.addSessionColumn(args)
})

ipcMain.on('insertOrReplaceSessionToTable', async (event, args) => {
  try {
    let session;
    if (args.thirdID) {
      const sessions = await SessionManager.getSessionByThirdID(args.thirdID);
      if (sessions.length > 0) {
        session = sessions[0]
      }
    }
    await SessionManager.insertSessionToTable({ ...session, ...args })
    notifyRendererSession()
  } catch (error) {
    console.error('insertOrReplaceSessionToTable error', error)
  }
})
ipcMain.handle('syncInsertOrReplaceSessionToTable', async (event, args) => {
  try {
    let session;
    if (args.thirdID) {
      const sessions = await SessionManager.getSessionByThirdID(args.thirdID);
      if (sessions.length > 0) {
        session = sessions[0]
      }
    }
    await SessionManager.insertSessionToTable({ ...session, ...args })
    notifyRendererSession()
  } catch (error) {
    console.error('insertOrReplaceSessionToTable error', error)
  }
})

ipcMain.on('createFriendTables', createFriendTables)
ipcMain.handle('syncCreateFriendTables', createFriendTables)
ipcMain.on('createGroupTables', createGroupTables)
ipcMain.handle('syncCreateGroupTables', createGroupTables)

ipcMain.handle('download-file', async (event, fileUrl) => {
  const path = await downloadFile(fileUrl)
  return path
});



ipcMain.handle('save-image-by-base64', async (event, base64) => {
  const reData = await saveImageByBase64(base64)
  console.log(reData)
  return reData
});

// 下载视频缩略图
ipcMain.handle('download-video-image', async (event, msgItem, msgData) => {
  try {
    const result = await downloadVideoImage(msgItem, msgData);
    return result;
  } catch (error) {
    console.error('下载视频缩略图失败:', error);
    return { success: false, error: error.message };
  }
});

// 监听来自渲染进程的 'open-external' 事件
ipcMain.handle('open-external', (event, url) => {
  shell.openExternal(url);
});

// 打开系统通知设置
ipcMain.on('open-system-notification-settings', (event) => {
  const { shell } = require('electron');

  // 根据不同操作系统打开相应的设置页面
  if (process.platform === 'darwin') {
    // macOS - 打开系统偏好设置 > 通知与专注模式
    shell.openExternal('x-apple.systempreferences:com.apple.preference.notifications');
  } else if (process.platform === 'win32') {
    // Windows - 打开设置 > 系统 > 通知
    shell.openExternal('ms-settings:notifications');
  } else {
    // Linux - 尝试打开设置面板
    shell.openExternal('gnome-control-center');
  }
});
ipcMain.handle('request-image-base64', (event, imagePath) => {

  function getMimeType(imagePath) {
    const ext = imagePath.split('.').pop().toLowerCase();
    switch (ext) {
      case 'jpg':
      case 'jpeg':
        return 'jpeg';
      case 'png':
        return 'png';
      case 'gif':
        return 'gif';
      default:
        return 'unknown';
    }
  }
  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64 = Buffer.from(imageBuffer).toString('base64');
    const base64Image = `data:image/${getMimeType(imagePath)};base64,${base64}`; // 添加 MIME 类型

    return { code: 200, data: base64Image }
  } catch (error) {
    return { code: 500, data: '' }
  }
});
ipcMain.handle('download-chat-file', async (event, item) => {
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath('userData');
    const downloadDir = path.join(userDataPath, 'downloadfile');

    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const fileName = item.fileName;
    const savePath = path.join(downloadDir, fileName);

    const file = fs.createWriteStream(savePath);
    const request = https.get(item.fileURL, response => {
      const totalSize = parseInt(response.headers['content-length'], 10);
      let downloadedSize = 0;
      response.pipe(file);

      response.on('data', chunk => {
        downloadedSize += chunk.length;
        const progress = (downloadedSize / totalSize) * 100;
        notifyRenderer(`downloadProgress-${fileName}`, { progress });
      });

      file.on('finish', () => {
        file.close(() => {
          resolve(savePath);
        });
      });
    });

    request.on('error', err => {
      fs.unlink(savePath, () => { }); // Delete the file async
      dialog.showErrorBox('Download Error', `Failed to download file: ${err.message}`);
      reject(err); // Reject the promise with the error
    });
  });
});
ipcMain.handle('open-file', async (event, filePath) => {
  try {
    await openFile(event, filePath);
    return { success: true };
  } catch (error) {
    console.error('打开文件失败:', error);
    return { success: false, error: error.message };
  }
});


// 更新群名称
ipcMain.on('update-sessionobj', async (event, data) => {


  try {
    delete data.isCallShow
    delete data.iconUrl;
    await SessionManager.updateSessionByThirdID(data.thirdID, data)

    notifyRendererSession()
  } catch (error) {
    console.error('ipcMain: update-sessionobj error', error);
    // console.error('ipcMain: update-sessionobj error data', data)
  }
})

// 删除左侧会话
ipcMain.on('delete-session-group', async (event, data) => {
  try {
    await SessionManager.deleteSessionByThirdID(data.thirdID)
    notifyRendererSession()
    notifyRenderer('renderChatPage', { targetID: data.thirdID })
  } catch (error) {
    console.error('delete-session-group error', error)
  }
})

/**
 * 改变会话的状态,
 */
ipcMain.on('changeSessionStatus', async (event, sessionItem, changedProperty) => {
  changeSessionStatus(sessionItem, changedProperty);
})

ipcMain.on('updateFriendStatus', async (event, thirdID, changedProperty) => {
  const friendItem = await FriendManager.getFriendByUserId(thirdID)
  if (!friendItem) return;
  friendItem.isSpecial = changedProperty.isSpecial;
  await FriendManager.batchInsertOrUpdateFriends([friendItem])
  notifyRendererSession()
})


//全局数据存储与读取
ipcMain.on('update-state', updateState)
ipcMain.handle('update-state-sync', updateState)
ipcMain.handle('update-state-sync-no-filter', updateStateNoFilter)

ipcMain.handle('get-state', getState)

// 获取当前窗口的 webContentsId
ipcMain.handle('get-current-webcontents-id', (event) => {
  return event.sender.id;
});

//初始化数据库
ipcMain.on('initDB', initDB)
ipcMain.on('closeDB', closeDB)
//连接socket
ipcMain.on('createWebSocket', createWebSocket)
ipcMain.on('Offline', Offline)
ipcMain.on('get-session-list', () => {
  notifyRendererSession()
})
ipcMain.on('initSensitiveWords', async () => {
  // 初始化敏感词数据库
  try {
    console.log('正在初始化敏感词数据库...');
    await sensitiveWordsManager.initialize();
    console.log('敏感词数据库初始化成功');
  } catch (error) {
    console.error('敏感词数据库初始化失败:', error);
  }
})
ipcMain.on('trigger-paste', () => {
  myWindow.webContents.paste();
})

ipcMain.on("notifyMainWindow", (e, data) => {
  if (!data?.method) return;
  if (!myWindow || myWindow.isDestroyed()) {
    console.warn("notifyMainWindow: main window not available");
    return;
  }

  notifyRenderer(data.method, data.data || {});

  if (data.focus) {
    if (!myWindow.isVisible()) {
      myWindow.show();
    }
    if (myWindow.isMinimized()) {
      myWindow.restore();
    }
    myWindow.focus();
  }
})

// 只通知主窗口（不广播给其他窗口）
ipcMain.on("notifyMainWindowOnly", (e, data) => {
  if (!data?.method) return;
  if (!myWindow || myWindow.isDestroyed()) {
    console.warn("notifyMainWindowOnly: main window not available");
    return;
  }

  // 只发送给主窗口
  myWindow.webContents.send(data.method, data.data || {});

  if (data.focus) {
    if (!myWindow.isVisible()) {
      myWindow.show();
    }
    if (myWindow.isMinimized()) {
      myWindow.restore();
    }
    myWindow.focus();
  }
})

ipcMain.on("mainSearch", (e, payload) => {
  // 兼容旧调用：ipcRenderer.send('mainSearch', 'keyword')
  if (payload && typeof payload === 'object') {
    const { text, requestId } = payload
    if (typeof text !== 'string') return
    return mainSearch(text, requestId)
  }
  if (typeof payload !== 'string') return
  return mainSearch(payload)
})
ipcMain.on("showHistorySearchDetail", (e, data) => {
  const searchWindow = getSearchWindow(data);
})
ipcMain.on("searchChatHistory", (e, text, source) => searchChatHistory(text, source));
ipcMain.on("searchChatDetails", (e, text, source) => searchChatDetails(text, source));

ipcMain.on('setUnreadNum', (e, total) => {
  updateUnreadCount(total)
})
ipcMain.handle('aes-encrypt', (event, data) => {
  const { msgId, pass } = data
  return aesEncrypt(msgId, pass)
})
ipcMain.handle('aes-decrypt', (event, data) => {
  const { msgId, pass } = data
  return aesDecrypt(msgId, pass)
})

ipcMain.on("_stat", (e, data) => {
  if (!statistics[data.method]) {
    console.log("_stat method not exist", method);
    return;
  }
  statistics[data.method](data.data)
})
// 接收渲染进程发送的消息,通知渲染进程 
ipcMain.on("messageToMain", (e, data) => {
  if (data.type) {
    notifyRenderer(data.type, data?.data);
  }
});
ipcMain.on("dispatch-renderer-message", (event, message) => {
  const {
    channel,
    payload,
    target = {},
    broadcast = false,
    includeSender = false,
    fallbackToMain = true,
  } = message || {};

  if (!channel) {
    console.warn("dispatch-renderer-message requires a channel", message);
    return;
  }

  const delivered = new Set();
  const sendToWebContents = (webContents) => {
    if (!webContents || webContents.isDestroyed()) return;
    if (delivered.has(webContents.id)) return;
    delivered.add(webContents.id);
    webContents.send(channel, payload);
  };

  if (broadcast) {
    BrowserWindow.getAllWindows().forEach((win) => {
      if (win && !win.isDestroyed()) {
        sendToWebContents(win.webContents);
      }
    });
  } else {
    const { name, id } = target;

    if (name) {
      const names = Array.isArray(name) ? name : [name];
      names.forEach((windowName) => {
        if (windowName === "main" || windowName === "myWindow") {
          if (myWindow && !myWindow.isDestroyed()) {
            sendToWebContents(myWindow.webContents);
          }
          return;
        }
        const win = windowManager.getWindow(windowName);
        if (win && !win.isDestroyed()) {
          sendToWebContents(win.webContents);
        }
      });
    }

    if (typeof id !== "undefined") {
      const ids = Array.isArray(id) ? id : [id];
      ids.forEach((windowId) => {
        const numericId = Number(windowId);
        if (Number.isNaN(numericId)) return;
        const win = BrowserWindow.fromId(numericId);
        if (win && !win.isDestroyed()) {
          sendToWebContents(win.webContents);
        }
      });
    }
  }

  if (includeSender) {
    sendToWebContents(event.sender);
  }

  if (delivered.size === 0 && fallbackToMain) {
    if (myWindow && !myWindow.isDestroyed()) {
      sendToWebContents(myWindow.webContents);
    }
  }
});
ipcMain.on("sendMessageToWindowByName", (e, data) => {
  if (!data.name || !data.data || !data.data.type) return;
  console.log("sendMessageToWindowByName", data);
  if (!windowManager.getWindow(data.name)) return;

  windowManager.getWindow(data.name).webContents.send(data.data.type, data.data.data || {});
});

// 预览窗口请求主渲染进程的 pinia 数据
ipcMain.on("get-main-pinia-data", (e, data) => {
  // 向主窗口发送请求，获取 pinia 数据
  if (myWindow && !myWindow.isDestroyed()) {
    myWindow.webContents.send("request-pinia-data", {
      dataPath: data.dataPath,
      requestId: data.requestId,
      senderId: e.sender.id // 保存发送者ID（预览窗口），以便回复
    });
  }
});

// 主窗口返回 pinia 数据，转发给预览窗口
ipcMain.on("response-pinia-data", (e, data) => {
  const { result, requestId, senderId } = data;
  // 通过 ID 查找预览窗口并发送数据
  const allWindows = BrowserWindow.getAllWindows();
  const targetWindow = allWindows.find(w => w.webContents && w.webContents.id === senderId);
  if (targetWindow && !targetWindow.isDestroyed()) {
    targetWindow.webContents.send(`main-pinia-data-response-${requestId}`, { result });
  }
});

// 预览窗口调用主渲染进程的 pinia 方法
ipcMain.on("call-main-pinia-method", (e, data) => {
  // 向主窗口发送请求，调用 pinia 方法
  if (myWindow && !myWindow.isDestroyed()) {
    myWindow.webContents.send("request-pinia-method", {
      methodPath: data.methodPath,
      args: data.args,
      requestId: data.requestId,
      senderId: e.sender.id // 保存发送者ID（预览窗口），以便回复
    });
  }
});

// 主窗口返回 pinia 方法调用结果，转发给预览窗口
ipcMain.on("response-pinia-method", (e, data) => {
  const { result, requestId, senderId } = data;
  // 通过 ID 查找预览窗口并发送数据
  const allWindows = BrowserWindow.getAllWindows();
  const targetWindow = allWindows.find(w => w.webContents && w.webContents.id === senderId);
  if (targetWindow && !targetWindow.isDestroyed()) {
    targetWindow.webContents.send(`main-pinia-method-response-${requestId}`, { result });
  }
});

// 关闭其他窗口
ipcMain.on('closeOtherWindow', () => {
  closeOtherWindow()
})
// 更新群信息
ipcMain.on('update-group-info', async (event, data) => {
  try {
    await GroupManager.updateGroupById(data.id, data.groupData);
  } catch (error) {
    console.error('更新群信息失败:', error);
  }
});

// 托盘悬停窗口相关事件
ipcMain.on('show-main-window', () => {
  if (myWindow) {
    if (myWindow.isMinimized()) {
      myWindow.restore();
    }
    if (!myWindow.isVisible()) {
      myWindow.show();
    }
    myWindow.focus();
  }
});

ipcMain.on('get-app-status', (event) => {
  const trayHoverWindow = windowManager.getWindow('tray-hover');
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    // 发送当前应用状态
    trayHoverWindow.webContents.send('unread-count-updated', getState('messages', 'unreadCount') || 0);
    trayHoverWindow.webContents.send('online-status-changed', true); // 这里可以根据实际在线状态调整
  }
});

// 从托盘选择会话
ipcMain.on('select-session-from-tray', (event, sessionData) => {
  if (myWindow && !myWindow.isDestroyed()) {
    // 通知主窗口切换到指定会话
    myWindow.webContents.send('change-session-from-tray', sessionData);
  }
});

// 添加新消息sessionID到托盘状态
ipcMain.on('add-new-message-session', (event, sessionId) => {
  const trayHoverWindow = windowManager.getWindow('tray-hover');
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    trayHoverWindow.webContents.send('add-new-message-session', sessionId);
  }
});

// 移除新消息sessionID从托盘状态
ipcMain.on('remove-new-message-session', (event, sessionId) => {
  const trayHoverWindow = windowManager.getWindow('tray-hover');
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    trayHoverWindow.webContents.send('remove-new-message-session', sessionId);
  }
});

// 清空所有新消息sessionID
ipcMain.on('clear-new-message-sessions', (event) => {
  const trayHoverWindow = windowManager.getWindow('tray-hover');
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    trayHoverWindow.webContents.send('clear-new-message-sessions');
  }
});
ipcMain.handle('syncCreateBlacklistTables', createBlacklistTables)

// 添加好友时 搜索已是好友时 去获取好友备注
ipcMain.handle('getFriendMarkName', async (event, userId) => {
  try {
    const friend = await FriendManager.getFriendByUserId(userId);
    return friend ? friend.markName : '';
  } catch (error) {
    console.error('获取好友备注失败:', error);
    return '';
  }
});

// 添加好友时点击 去聊天 处理打开聊天会话
ipcMain.on('open-chat-session', (event, data) => {
  try {
    const { thirdID, sessionItem } = data;
    // 通知主窗口打开指定会话
    notifyRenderer('open-chat-session', { thirdID, sessionItem });
  } catch (error) {
    console.error('处理open-chat-session失败:', error);
  }
});

// 处理导航到会话
ipcMain.on('navigate-to-session', (event, data) => {
  try {
    const { id, type, name } = data;
    // 通知主窗口导航到指定会话
    notifyRenderer('navigate-to-session', { id, type, name });
  } catch (error) {
    console.error('处理navigate-to-session失败:', error);
  }
});

// 添加好友时点击 去聊天 处理打开聊天会话 处理聚焦主窗口
ipcMain.on('focus-main-window', (event) => {
  try {
    if (myWindow && !myWindow.isDestroyed()) {
      // 如果窗口最小化，先恢复
      if (myWindow.isMinimized()) {
        myWindow.restore();
      }
      // 显示窗口
      if (!myWindow.isVisible()) {
        myWindow.show();
      }
      // 聚焦窗口
      myWindow.focus();

      // 在 macOS 上，确保应用程序在 Dock 中激活
      if (process.platform === 'darwin') {
        app.focus();
      }
    }
  } catch (error) {
    console.error('处理focus-main-window失败:', error);
  }
});

ipcMain.on('open-new-message-manage-window', (event) => {
  const newMessageManageWindowOptions = {
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 600,
    maximizable: false,
    minimizable: false,
    backgroundColor: '#fff',
    frame: true,
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    fullscreenable: false,
    titleBarOverlay: process.platform !== "darwin" ? {
      color: "#00000000",
      height: 30
    } : {
      color: "transparent",
    },
  };
  const newMessageManageWindow = windowManager.createWindow(
    'new-message-manage-window',
    newMessageManageWindowOptions,
    'newMessageManage',
    {}
  );
});

ipcMain.handle('download-private-file', async (event, url) => {
  const fileSliceDownloader = new FileDownloader({
    downloadId: Date.now(),
    fileUrl: url,
    isNeedSignature: true,
  })
  await fileSliceDownloader.start();
  const localUrl = fileSliceDownloader.getDownloadLocalPath();
  return localUrl;
});

// 监听从社区H5跳转到群聊的请求
ipcMain.on("navigate-to-group-chat", (event, data) => {
  const { groupId } = data;
  
  if (!groupId) {
    return;
  }
  
  // 获取主窗口
  const mainWindow = windowManager.getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    // 激活主窗口
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    if (!mainWindow.isVisible()) {
      mainWindow.show();
    }
    mainWindow.focus();
    
    // 发送群聊跳转消息到主窗口
    mainWindow.webContents.send('switch-to-group-chat', {
      groupId: groupId
    });
  }
});

// 监听发送加入群聊消息的请求
ipcMain.on("send-join-group-message", async (event, messageData) => {
  try {
    // 导入socket发送函数和消息处理函数
    const { sendMsg } = await import('../socket/index.js');
    const { handleAddGroup } = await import('../handleMessage/index.js');
    // 发送socket消息
    sendMsg(messageData);
    // 处理本地消息存储和显示
    await handleAddGroup(messageData, false);
  } catch (error) {
    console.error('发送加入群聊消息失败:', error);
  }
});
ipcMain.on('refresh-group-list-to-main', () => {
  notifyRenderer('refresh-group-list', {});
});

ipcMain.on('open-group-files', (event, { groupId, groupName }) => {
  const groupFilesWindowOptions = {
    width: 1000,
    height: 800,
    minWidth: 1000,
    minHeight: 800,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    show: false,
    resizable: true,
    fullscreenable: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: process.platform !== "darwin" ? {
      color: "#00000000",
      height: 30
    } : {
      color: "transparent",
    },
  };
  const groupFilesWindow = windowManager.createWindow(
    'group-files-window',
    groupFilesWindowOptions,
    'groupFiles',
    { groupId, groupName }
  );
});

ipcMain.handle('checkIsSpecial', async (event, userId) => {
  try {
    const friend = await FriendManager.getFriendByUserId(userId);
    return friend ? friend.isSpecial : false;
  } catch (error) {
    console.error('获取好友备注失败:', error);
    return false;
  }
})

export {
  notifyRenderer,
  createFriendTables,
  createGroupTables,
  createBlacklistTables,
  sendRefreshToken,
  getGroupInfo,
  updateFriendList,
}