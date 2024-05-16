import { ipcMain } from 'electron'
import { MESSAGETYPE } from '../constant'
import sendTextMsg from './sendTextMsg'
console.log('sendMessage===start');

ipcMain.on('sendMessage', (event, arg) => {
  console.log(arg); // 在主线程中打印传入的参数
  switch (arg.messageType){
    case MESSAGETYPE.TEXT:
      sendTextMsg(arg)
      break;
  }
});
export default {}