import { ipcMain } from 'electron'
import { myWindow } from './index'
function notifyRenderer(methodName,data){
  myWindow.webContents.send(methodName, data);
}

function getGroupInfo(groupId){
  return new Promise((resolve, reject) => {
    notifyRenderer('getGroupInfo', groupId);
    ipcMain.on('groupInfoResult', (event, args) => {
      resolve(args)
    })
  })
}

export {
  notifyRenderer,
  getGroupInfo
}