import { ipcMain } from 'electron';
import windowManager from '../utils/windowManager';
import { title } from 'process';

const chatWindowOptions = {
  width: 800,
  height: 800,
  minWidth: 600,
  minHeight: 600,
  backgroundColor: '#f7f7f7',
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: process.platform !== "darwin" ? {
    color: "#00000",
    height: 30
  } : {
    color: "transparent",
  },
  fullscreenable: false,
  parent: null,
};

ipcMain.on('open-chat-window', (_event, payload = {}) => {
  const { thirdID, thirdType, sessionName, sessionPic } = payload;
  if (thirdID === undefined || thirdType === undefined) return;

  // 以会话维度唯一标识窗口，避免同一会话重复打开
  const windowName = `chat-window-${thirdType}-${thirdID}`;
  const query = {
    chatWindow: 1,
    thirdID,
    thirdType,
    sessionName,
    sessionPic,
  };

  windowManager.createWindow(
    windowName,
    chatWindowOptions,
    'chatWindow',
    query,
    '',
  );
});

ipcMain.on('close-chat-window', (_event, payload = {}) => {
  const { thirdID, thirdType } = payload;
  if (thirdID === undefined || thirdType === undefined) return;

  // 根据会话标识构造窗口名称
  const windowName = `chat-window-${thirdType}-${thirdID}`;
  
  // 关闭对应的独立窗口
  windowManager.closeWindow(windowName);
});
