const { ipcMain } = require('electron');
import windowManager from '../utils/windowManager';

const addressBookWindowOptions = {
  width: 900,
  height: 700,
  minWidth: 900,
  minHeight: 700,
  backgroundColor: '#f5f5f5',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: process.platform !== "darwin" ? {
    color: "#00000000",
    height: 30
  } : {
    color: "transparent",
  },
  resizable: true,
  fullscreenable: false,
  parent: null,
};

// 监听通讯录管理窗口打开请求
ipcMain.on('open-address-book', (event) => {
  // 使用窗口管理器创建通讯录管理窗口
  windowManager.createWindow(
    'address-book', // 窗口唯一标识名
    addressBookWindowOptions,
    'addressBook', // 路由路径
    {} // URL查询参数
  );
});
