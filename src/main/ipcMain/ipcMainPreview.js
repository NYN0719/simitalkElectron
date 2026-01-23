const { ipcMain, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const https = require('https');
import windowManager from '../utils/windowManager';
import { getI18nMainPath } from "../utils/i18n";

const previewWindowOptions = {
  width: 1000,
  height: 800,
  minWidth: 800,
  minHeight: 600,
  backgroundColor: '#f7f7f7',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: {
    color: 'transparent'
  },
  // 关键：禁止进入全屏，避免主窗口全屏时继承全屏态
  fullscreenable: false,
  // 关键：不要设置父窗口，避免在 macOS 全屏空间中被系统拉成全屏且隐藏交通灯
  parent: null,
};

const qrCodeWindowOptions = {
  width: 380,
  height: 540,
  backgroundColor: '#f5f5f5',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: {
    color: 'transparent'
  },
  resizable: false,
  fullscreenable: false,
  parent: null,
};

// 监听预览请求
ipcMain.on('open-media-preview', (event, { module = 'chat', ...query }) => {
  if (module === 'collect') {
    // source 确定来源是合并转发还是消息数据
    const { url, type, source = 'chat', id, collectId } = query;
    windowManager.createWindow(
      'media-preview', // 窗口唯一标识名
      previewWindowOptions,
      'preview', // 路由路径
      { url, type, id, module, source, collectId } // URL查询参数
    );
  } else if (module === 'preview') {
    // 仅仅预览单个媒体文件的功能，不支持其他功能
    const { url, type } = query;
    windowManager.createWindow(
      'media-preview', // 窗口唯一标识名
      previewWindowOptions,
      'preview', // 路由路径
      { url, type, module } // URL查询参数
    );
  } else if (module === 'userCard') {
    // 用户卡片头像预览
    const { files, nowSession } = query;
    const { thirdID, thirdType } = nowSession || {};
    const window = windowManager.createWindow(
      'media-preview', // 窗口唯一标识名
      previewWindowOptions,
      'preview', // 路由路径
      { module, thirdID, thirdType } // URL查询参数
    );
    window.webContents.send('queryData', { files, module, nowSession });
    window.on('ready-to-show', () => {
      window.webContents.send('queryData', { files, module, nowSession });
    });
  } else {
    // 默认模块为聊天模块
    const { url, type, clientMsgID, nowSession, source, id } = query;
    const tableName = 'msgTable'
    const { thirdID, thirdType } = nowSession
    // 使用窗口管理器创建预览窗口
    const window = windowManager.createWindow(
      'media-preview', // 窗口唯一标识名
      previewWindowOptions,
      'preview', // 路由路径
      { url, type, tableName, clientMsgID, source, thirdID, thirdType, id, module } // URL查询参数
    );
    window.webContents.send('queryData', query);
    window.on('ready-to-show', () => {
      window.webContents.send('queryData', query);
    });
  }
});

// 监听二维码预览请求
ipcMain.on('open-qr-code-preview', (event, query) => {
  const { groupName, faceURL, groupQrcodeUrl, groupUserCount, groupUserReport } = query;

  // 使用窗口管理器创建二维码预览窗口
  windowManager.createWindow(
    'qr-code-preview', // 窗口唯一标识名
    qrCodeWindowOptions,
    'QrCodePreview', // 路由路径
    { groupName, faceURL, groupQrcodeUrl, groupUserCount, groupUserReport } // URL查询参数
  );
});

// 监听群名片预览请求
ipcMain.on('open-group-name-card', (event, query) => {
  const { name, faceURL, qrcodeUrl, type = 'group', groupUserCount, link, groupUserReport } = query;

  // 使用窗口管理器创建群名片预览窗口
  windowManager.createWindow(
    'group-name-card', // 窗口唯一标识名
    qrCodeWindowOptions,
    'groupNameCard', // 路由路径
    { name, faceURL, qrcodeUrl, type, groupUserCount, link, groupUserReport } // URL查询参数
  );
});

// 处理二维码保存
ipcMain.on('save-qr-code', async (event, { fileName, captureArea }) => {
  try {
    // 显示保存对话框
    const result = await dialog.showSaveDialog({
      title: getI18nMainPath('ipcMain.ipcMainPreview.saveQrCode'),
      defaultPath: fileName,
      filters: [
        { name: 'PNG Images', extensions: ['png'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (result.canceled) {
      event.reply('save-qr-code-response', { success: false, error: getI18nMainPath('ipcMain.ipcMainPreview.userCancelSave') });
      return;
    }

    const savePath = result.filePath;

    // 获取发送事件的窗口
    const webContents = event.sender;

    // 截取指定区域的屏幕截图
    const image = await webContents.capturePage({
      x: captureArea.x,
      y: captureArea.y,
      width: captureArea.width,
      height: captureArea.height
    });

    // 将截图保存为PNG文件
    const buffer = image.toPNG();
    fs.writeFile(savePath, buffer, (err) => {
      if (err) {
        event.reply('save-qr-code-response', { success: false, error: err.message });
      } else {
        event.reply('save-qr-code-response', { success: true });
      }
    });

  } catch (error) {
    event.reply('save-qr-code-response', { success: false, error: error.message });
  }
});

// 处理群名片保存
ipcMain.on('save-name-card', async (event, { fileName, captureArea }) => {
  try {
    // 显示保存对话框
    const result = await dialog.showSaveDialog({
      title: getI18nMainPath('ipcMain.ipcMainPreview.saveNameCard'),
      defaultPath: fileName,
      filters: [
        { name: 'PNG Images', extensions: ['png'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (result.canceled) {
      event.reply('save-name-card-response', { success: false, error: getI18nMainPath('ipcMain.ipcMainPreview.userCancelSave') });
      return;
    }

    const savePath = result.filePath;

    // 获取发送事件的窗口
    const webContents = event.sender;

    // 截取指定区域的屏幕截图
    const image = await webContents.capturePage({
      x: captureArea.x,
      y: captureArea.y,
      width: captureArea.width,
      height: captureArea.height
    });

    // 将截图保存为PNG文件
    const buffer = image.toPNG();
    fs.writeFile(savePath, buffer, (err) => {
      if (err) {
        event.reply('save-name-card-response', { success: false, error: err.message });
      } else {
        event.reply('save-name-card-response', { success: true });
      }
    });

  } catch (error) {
    event.reply('save-name-card-response', { success: false, error: error.message });
  }
});

// 处理预览窗口置顶/取消置顶
ipcMain.handle('set-window-always-on-top', (event, isAlwaysOnTop) => {
  try {
    const window = windowManager.getWindow('media-preview');
    if (window && !window.isDestroyed()) {
      window.setAlwaysOnTop(isAlwaysOnTop);
      return { success: true };
    }
    return { success: false, error: 'Window not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
