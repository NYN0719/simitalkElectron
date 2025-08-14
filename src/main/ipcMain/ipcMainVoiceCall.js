import { ipcMain, app } from 'electron';
import windowManager from '../utils/windowManager';
import { getState } from "../ele-store";
import { sendMsg } from "../socket/index.js";

const previewWindowOptions = {
  width: 360,
  height: 640,
  backgroundColor: '#f7f7f7',
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: {
    color: 'transparent'
  }

};

app.allowRendererProcessReuse = false;
// 监听预览请求
ipcMain.on('start-voice-call', async (event, data) => {
  const { userInfo } = getState();
  const channel = `${userInfo.id}-${thirdID}`
  const { thirdID } = data;

  sendMessage(thirdID);
  
  openVoiceWindow({thirdID,channel})
});

function openVoiceWindow(data){
  windowManager.createWindow(
    'voice-call', // 窗口唯一标识名
    previewWindowOptions,
    'voiceCall', // 路由路径
    { 
      thirdID:data.thirdID,
      channel: data.channel,
    } 
  );
}

function sendMessage(thirdID) {
  const socketMsg = {
    sendUserId: 600,
    clientTableId: thirdID,
    messageType: 131,
    messageBody: {
      friendId: thirdID,
      callData: JSON.stringify({"callState":1,"callTime":0,"channelName":`${userInfo.id}-${thirdID}`}),
      msgTime: Date.now(),
      messageId: '504e96af4c524401b4216400d1a54002',
      channelName: `${userInfo.id}-${thirdID}`,
      isNew: true,
    },
    chartType: 0,
    objectType: '1',
  }
  console.log(socketMsg);
  sendMsg(socketMsg);
}

export function handleVoiceCallMessage(message){
  console.log('Handling voice call message:', message);
  let callData = {};
  try{
    callData = JSON.parse(message.messageBody.callData);
  }catch(e){
    console.error('Error parsing call data:', e);
  }
  openVoiceWindow({thirdID: message.sendUserId, channel: message.channelName});
}
