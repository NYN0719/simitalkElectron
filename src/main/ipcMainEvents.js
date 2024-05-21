import { ipcMain } from 'electron'
import { myWindow } from './index'
import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { updateSessionToTable,insertOrReplaceSessionToTable } from './SQLite/sessionSQLiteManager'
import { sendSessionData } from './handleMessage/session'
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

ipcMain.on('changeSessionTable',(event,args)=>{
  updateSessionToTable(args).then((res)=>{
    console.log(res)
    if(res.type === 1){
      sendSessionData()
    }
  })
})

ipcMain.on('insertOrReplaceSessionToTable',(event,args)=>{
  insertOrReplaceSessionToTable(args).then((res)=>{
    console.log(res)
    if(res.type === 1){
      sendSessionData()
    }
  })
})



export {
  notifyRenderer,
  getGroupInfo
}