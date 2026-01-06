const { ipcMain } = require('electron');
import windowManager from '../utils/windowManager';

const groupManagementWindowOptions = {
  width: 800,
  height: 600,
  minWidth: 650,
  minHeight: 500,
  backgroundColor: '#f5f5f5',
  frame: true,
  autoHideMenuBar: true,
  fullscreenable: false,
  titleBarStyle: 'hidden',
  titleBarOverlay: process.platform !== "darwin" ? {
    color: "#00000000",
    height: 30
  } : {
    color: "transparent",
  },
  resizable: false,
};

// 监听群管理窗口打开请求
ipcMain.on('open-group-management', (event, query) => {
  const { groupId, groupName, isGroupMaster, isDeputyGroupMaster } = query;
  
  // 使用窗口管理器创建群管理窗口
  windowManager.createWindow(
    'group-management', // 窗口唯一标识名
    groupManagementWindowOptions,
    'groupManagement', // 路由路径
    { groupId, groupName, isGroupMaster, isDeputyGroupMaster } // URL查询参数
  );
});