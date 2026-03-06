// H5转发窗口
const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";
import thirdPartyWindowManager from "../utils/thirdPartyWindowManager";

const forwardWindowOptions = {
    width: 600,
    height: 600,
    maxWidth: 600,
    maxHeight: 600,
    minWidth: 600,
    minHeight: 500,
    minimizable: false,
    backgroundColor: "#f5f5f5",
    frame: true,
    autoHideMenuBar: true,
    titleBarStyle: "hidden",
    fullscreenable: false,
    titleBarOverlay: process.platform !== "darwin" ? {
      color: "#00000000",
      height: 30
    } : {
      color: "transparent",
    },
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: true,
      enableRemoteModule: false,
      // preload 会由 windowManager 自动设置
    },
  };

// 监听H5转发窗口请求
ipcMain.on("forward-window", (event, data) => {
  // 如果窗口已存在，createWindow 会直接复用并 focus；此时 dom-ready 不会再次触发
  const existingWindow = windowManager.getWindow("h5-forward-window");

  // 打开H5转发窗口，不通过URL传递数据
  const forwardWindow = windowManager.createWindow(
    "h5-forward-window",
    forwardWindowOptions,
    "h5Forward",
    {} // 不通过URL传递数据
  );
  
  if (forwardWindow) {
    const sendForwardPayload = () => {
      try {
        forwardWindow.webContents.send('forward-data', data || {});
      } catch (error) {
        console.error('[forward-window] 发送转发数据失败:', error);
      }
    };

    const isReuseExisting =
      existingWindow &&
      existingWindow === forwardWindow &&
      !forwardWindow.isDestroyed();

    if (isReuseExisting) {
      // 复用场景：直接发送更新，避免只 focus 不更新数据
      setTimeout(sendForwardPayload, 0);
    } else {
      // 新建/预加载激活场景：等待页面就绪后再发，确保 Vue 已挂载并监听事件
      forwardWindow.webContents.once('dom-ready', () => {
        setTimeout(sendForwardPayload, 200);
      });
    }

    forwardWindow.show();
    forwardWindow.focus();
  }
});

// 监听关闭H5转发窗口请求
ipcMain.on("close-h5-forward-window", (event) => {
  const window = windowManager.getWindow("h5-forward-window");
  if (window && !window.isDestroyed()) {
    window.close();
  }
});

// 监听H5转发窗口请求会话列表
ipcMain.on("get-session-list-for-forward", async (event) => {
  try {
    const forwardWindow = windowManager.getWindow("h5-forward-window");
    
    if (forwardWindow && !forwardWindow.isDestroyed()) {
      // 向主窗口请求会话列表
      const mainWindow = windowManager.mainWindow;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('request-session-list-for-forward');
      }
    }
  } catch (error) {
    console.error('处理会话列表请求失败:', error);
  }
});

// 监听主窗口返回的数据
ipcMain.on("session-list-response-for-forward", (event, data) => {
  try {
    const forwardWindow = windowManager.getWindow("h5-forward-window");
    
    if (forwardWindow && !forwardWindow.isDestroyed()) {
      
      forwardWindow.webContents.send('forward-data-update', data);
    }
  } catch (error) {
    console.error('转发数据失败:', error);
  }
});

// 转发成功后通知 H5 主窗口刷新
ipcMain.on('forward-success-refresh-h5', (event, payload = {}) => {
  try {
    const mainWindow = windowManager.getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('forward-success-refresh-h5', payload);
    }
    // 可选响应，供 once 回调使用
    event?.reply?.('forward-success-refresh-h5-response', { success: true });
  } catch (error) {
    console.error('转发刷新事件下发失败:', error);
  }
});

// 监听打开H5详情窗口请求
ipcMain.on("open-h5-detail-window", (event, data) => {
  const { url, title } = data;
  
  // 检查是否是社区帖子链接
  if (url.includes('articledetail/')) {
    // 提取文章ID - 支持多种URL格式
    const articleIdMatch = url.match(/articledetail\/(\d+)/);
    if (articleIdMatch) {
      const articleId = articleIdMatch[1];
      
      // 检查社区窗口是否已存在
      const communityWindow = windowManager.getWindow("third-party-community");
      
      if (communityWindow && !communityWindow.isDestroyed()) {
        // 如果社区窗口已存在，发送跳转消息
        communityWindow.webContents.send('navigate-to-article', { articleId, url });
        
        // 激活窗口
        if (communityWindow.isMinimized()) {
          communityWindow.restore();
        }
        if (!communityWindow.isVisible()) {
          communityWindow.show();
        }
        communityWindow.focus();
      } else {
        // 如果社区窗口不存在，创建新的社区窗口并跳转到文章
        thirdPartyWindowManager.createCommunityWindow({ articleId }).then(window => {
          if (window) {
            window.show();
            window.focus();
          }
        }).catch(error => {
          console.error('创建社区窗口失败:', error);
        });
      }
      return;
    }
  }
  
  // 如果不是社区链接，不处理（保持原有行为，使用浏览器打开）
});


