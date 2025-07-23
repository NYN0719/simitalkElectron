const { ipcMain } = require('electron');
import windowManager from '../utils/windowManager';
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
// 监听预览请求
ipcMain.on('open-media-preview', (event, query) => {
  const { url, type, clientMsgID ,nowSession,source} = query;
  const tableName = nowSession.thirdType === 0 ? `friend_msg_${nowSession.thirdID}` : `groupChatTable_${nowSession.thirdID}`;
  // 使用窗口管理器创建预览窗口
  windowManager.createWindow(
    'media-preview', // 窗口唯一标识名
    previewWindowOptions,
    'preview', // 路由路径
    { url, type, tableName, clientMsgID,source } // URL查询参数
  );
}); 
