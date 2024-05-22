import { ipcMain } from 'electron'
import { myWindow } from './index'
import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { updateSessionToTable,insertOrReplaceSessionToTable } from './SQLite/sessionSQLiteManager'
import { sendSessionData } from './handleMessage/session'
import { createChatTable } from './SQLite/chatSQLiteManager'
import { createGroupChatTable } from './SQLite/groupChatSQLiteManager'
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


async function createFriendTables(event,friendList){  
  // 提取并扁平化所有用户ID
  const userIds = friendList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    return group.data.map(friend => friend.userId);
  });

  if (userIds.length === 0) {
    console.log('no userIds'); // 处理空userIds数组
    return; // 提前退出，如果没有任何用户ID
  }

  try {
    // 使用Promise.all并行处理所有用户ID的创建聊天表任务
    await Promise.all(userIds.map(userId => createChatTable(userId)));
  } catch (error) {
    // 捕获并处理任何在创建聊天表过程中发生的错误
    console.error('userIds==>error:', error);
  }
}

async function createGroupTables(event,groupList){
  // 提取并扁平化所有群ID
  const groupIds = groupList.flatMap(group => {
    if (!group || !Array.isArray(group.data) || group.data.length === 0) {
      return []; // 处理空或无效的group.data
    }
    return group.data.map(group => group.id);
  });

  if (groupIds.length === 0) {
    console.log('no groupIds。'); // 处理空groupIds数组
    return; // 提前退出，如果没有任何用户ID
  }

  try {
    // 使用Promise.all并行处理所有用户ID的创建聊天表任务
    await Promise.all(groupIds.map(groupId => createGroupChatTable(groupId)));
  } catch (error) {
    // 捕获并处理任何在创建聊天表过程中发生的错误
    console.error('groupIds==>error:', error);
  }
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

ipcMain.on('createFriendTables', createFriendTables)
ipcMain.on('createGroupTables', createGroupTables)


export {
  notifyRenderer,
  createFriendTables,
  createGroupTables,
  getGroupInfo
}