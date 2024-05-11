import { ipcMain } from 'electron'

ipcMain.on('sendMessage', (event, arg) => {
  console.log(arg); // 在主线程中打印传入的参数
});