import { ipcMain } from 'electron'
import { myWindow } from './index'
import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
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

ipcMain.on('setGroupUser', async (event, args) => {
  const setGroupUserResult = await insertOrReplaceGroupUserToTable(args)
})


export {
  notifyRenderer,
  getGroupInfo
}