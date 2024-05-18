import { ipcMain } from 'electron'
import { MESSAGETYPE } from '../constant'
import sendTextMsg from './sendTextMsg'
import sendImagetMsg from './sendImagetMsg'

ipcMain.on('sendMessage', (event, arg) => {
  console.log(arg); // 在主线程中打印传入的参数
  switch (arg.messageType){
    case MESSAGETYPE.TEXT:
      sendTextMsg(arg)
      break;
    case MESSAGETYPE.IMAGE:
      sendImagetMsg(arg)
      break;
  }
});
export default {}