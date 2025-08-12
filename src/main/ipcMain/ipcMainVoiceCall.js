import { ipcMain,app } from 'electron';
import windowManager from '../utils/windowManager';

const previewWindowOptions = {
  width: 360,
  height: 640,
  backgroundColor: '#f7f7f7',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay:{
    color: 'transparent'
  },
  webPreferences: {
    nodeIntegration: true,
    contextIsolation: false,
    },

};

app.allowRendererProcessReuse = false;
// 监听预览请求
ipcMain.on('start-voice-call', (event, data) => {
  const { thirdID } = data;
  console.log(123123,thirdID)
  windowManager.createWindow(
    'voice-call', // 窗口唯一标识名
    previewWindowOptions,
    'voiceCall', // 路由路径
    { thirdID } // URL查询参数
  );
}); 
