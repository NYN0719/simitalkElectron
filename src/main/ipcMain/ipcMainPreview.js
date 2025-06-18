const { ipcMain } = require('electron');
import windowManager from '../utils/windowManager';
// 监听预览请求
ipcMain.on('open-media-preview', (event, { url, type }) => {
  console.log('open-media-preview', url, type);
  // 创建预览窗口配置
  const options = {
    width: 1000,
    height: 800,
    minWidth: 400,
    minHeight: 300,
    backgroundColor: '#000000',
    frame: true,
  };

  // 使用窗口管理器创建预览窗口
  windowManager.createWindow(
    'media-preview', // 窗口唯一标识名
    options,
    '/preview', // 路由路径
    { url, type } // URL查询参数
  );
}); 