import { ipcMain,ipcRenderer } from 'electron'
import { myWindow } from './index'
import { getChatAllTable } from './SQLite/chatSQLiteManager'
import { getGroupChatAllTable } from './SQLite/groupChatSQLiteManager'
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

ipcMain.on('getChatData', async (event, args) => {
  const newArgs = JSON.parse(args)
  if(newArgs.thirdType === 1){
    //群聊
    const groupChatData = await getGroupChatAllTable(newArgs.thirdID)
    notifyRenderer('getGroupChatDataResult', groupChatData);
  }else if(newArgs.thirdType === 0){
    //私聊
    const chatData = await getChatAllTable(newArgs.thirdID)
    notifyRenderer('getChatDataResult', chatData);
  }
})

export {
  getGroupInfo
}