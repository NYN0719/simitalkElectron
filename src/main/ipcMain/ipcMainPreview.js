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
  titleBarOverlay:{
    color: 'transparent'
  },
};

const qrCodeWindowOptions = {
  width: 380,
  height: 510,
  backgroundColor: '#f5f5f5',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay:{
    color: 'transparent'
  },
  resizable: false,
};

// 监听预览请求
ipcMain.on('open-media-preview', (event, query) => {
  const { url, type, clientMsgID ,nowSession, source,id } = query;
  const tableName = 'msgTable'
  const { thirdID,thirdType } = nowSession
  // 使用窗口管理器创建预览窗口
  windowManager.createWindow(
    'media-preview', // 窗口唯一标识名
    previewWindowOptions,
    'preview', // 路由路径
    { url, type, tableName, clientMsgID, source, thirdID, thirdType,id } // URL查询参数
  );
});

// 监听二维码预览请求
ipcMain.on('open-qr-code-preview', (event, query) => {
  const { groupName, faceURL, groupQrcodeUrl,groupUserCount,groupUserReport } = query;
  
  // 使用窗口管理器创建二维码预览窗口
  windowManager.createWindow(
    'qr-code-preview', // 窗口唯一标识名
    qrCodeWindowOptions,
    'QrCodePreview', // 路由路径
    { groupName, faceURL, groupQrcodeUrl,groupUserCount,groupUserReport } // URL查询参数
  );
});

// 处理二维码保存
ipcMain.on('save-qr-code', async (event, { url, fileName }) => {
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

    // 如果是网络URL，下载图片
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const file = fs.createWriteStream(savePath);
      
      https.get(url, (response) => {
        response.pipe(file);
        
        file.on('finish', () => {
          file.close();
          event.reply('save-qr-code-response', { success: true });
        });
        
        file.on('error', (err) => {
          fs.unlink(savePath, () => {}); // 删除不完整的文件
          event.reply('save-qr-code-response', { success: false, error: err.message });
        });
      }).on('error', (err) => {
        event.reply('save-qr-code-response', { success: false, error: err.message });
      });
    } else {
      // 如果是本地文件，直接复制
      fs.copyFile(url.replace('file://', ''), savePath, (err) => {
        if (err) {
          event.reply('save-qr-code-response', { success: false, error: err.message });
        } else {
          event.reply('save-qr-code-response', { success: true });
        }
      });
    }
  } catch (error) {
    event.reply('save-qr-code-response', { success: false, error: error.message });
  }
}); 
