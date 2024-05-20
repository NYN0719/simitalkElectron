import { ipcMain } from 'electron'
import { MESSAGETYPE } from '../constant'
import sendTextMsg from './sendTextMsg'
import sendImagetMsg from './sendImagetMsg'

ipcMain.on('sendMessage', (event, arg) => {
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