import { app, dialog, ipcMain, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import https from 'https'
import { myWindow } from './index'
// import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { updateSessionToTable, updateSessionToTable2, insertOrReplaceSessionToTable, deleteSessionFromTable, deleSessionTable, addSessionColumn, getSessionFromTable } from './SQLite/sessionSQLiteManager'
import { notifyRendererSession } from './handleMessage/session'
import changeFileState from './handleMessage/changeFileState'
import { createChatTable, deleteChatFromTable, clearChat, updateChatToTable } from './SQLite/chatSQLiteManager'
import { createGroupChatTable, deleteGroupChatFromTable, clearChatGroup } from './SQLite/groupChatSQLiteManager'
import { downloadFile, saveImageByBase64, openFile } from './utils'
import { getChat, getGroupChat, getGroupUserInfo } from './getSqlData'
import { createWebSocket, Offline } from './socket'
import { updateState, getState } from './ele-store'
import { initDB, closeDB } from './SQLite/SQLiteUtils'
import './ipcMain/ipcMainGroupUser'
import './ipcMain/ipcMainImg'
import './ipcMain/ipcMainFile'
// import sendAddFriend from './sendMessage/sendAddFriend'
function notifyRenderer(methodName, data) {
  myWindow.webContents.send(methodName, data);
}
/**
 * 获取群信息
 * @param {Number} groupId 群ID
 * @returns {Promise} 包含群信息的 Promise 对象 
 */
function getGroupInfo(groupId) {
  return new Promise((resolve, reject) => {
    notifyRenderer('getGroupInfo', groupId);
    ipcMain.on('groupInfoResult', (event, args) => {
      resolve(args)
    })
  })
}
/**
 * 
 * @returns {Promise} 包含好友列表的 Promise 对象
 */

function updateFriendList() {
  return new Promise((resolve, reject) => {
    notifyRenderer('updateFriendList', {});
    ipcMain.on('updateFriendListResult', (event, args) => {
      resolve(args)
    })
  })
}

async function createFriendTables(event, friendList) {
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

async function createGroupTables(event, groupList) {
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

function sendRefreshToken(data) {
  return new Promise((resolve, reject) => {
    notifyRenderer('refreshToken', {})
    ipcMain.on('refreshTokenResult', (event, args) => {
      resolve(args)
    })
  })
}

ipcMain.handle('getSessionFromTable', (event, args) => {
  console.log('args==>qweqw', args)
  return getSessionFromTable(args.thirdID)
})

ipcMain.on('changeSessionTable', (event, args) => {
  updateSessionToTable(args).then((res) => {
    if (res.type === 1) {
      notifyRendererSession()
    }
  })
})
ipcMain.on('changeSessionTable2', (event, args) => {
  updateSessionToTable2(args).then((res) => {
    if (res.type === 1) {
      notifyRendererSession()
    }
  })
})
//添加session表字段
ipcMain.handle('addSessionColumn', async (event, args) => {
  await addSessionColumn(args)
})

ipcMain.on('insertOrReplaceSessionToTable', (event, args) => {
  insertOrReplaceSessionToTable(args).then((res) => {
    if (res.type === 1) {
      notifyRendererSession()
    }
  })
})

ipcMain.on('createFriendTables', createFriendTables)
ipcMain.on('createGroupTables', createGroupTables)

ipcMain.handle('download-file', async (event, fileUrl) => {
  const path = await downloadFile(fileUrl)
  return path
});

ipcMain.handle('read-file', async (event, fileUrl) => {
  try {
    const data = await fs.promises.readFile(fileUrl);
    return { code: 200, data };
  } catch (error) {
    console.error('读取文件错误:', error);
    return { code: 500, data: '' };
  }

});

ipcMain.handle('save-image-by-base64', async (event, base64) => {
  const reData = await saveImageByBase64(base64)
  console.log(reData)
  return reData
});

// 监听来自渲染进程的 'open-external' 事件
ipcMain.handle('open-external', (event, url) => {
  shell.openExternal(url);
});
ipcMain.handle('request-image-base64', (event, imagePath) => {

  function getMimeType(imagePath) {
    const ext = imagePath.split('.').pop().toLowerCase();
    switch (ext) {
      case 'jpg':
      case 'jpeg':
        return 'jpeg';
      case 'png':
        return 'png';
      case 'gif':
        return 'gif';
      default:
        return 'unknown';
    }
  }
  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64 = Buffer.from(imageBuffer).toString('base64');
    const base64Image = `data:image/${getMimeType(imagePath)};base64,${base64}`; // 添加 MIME 类型

    return { code: 200, data: base64Image }
  } catch (error) {
    return { code: 500, data: '' }
  }
});
ipcMain.handle('download-chat-file', async (event, item) => {
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath('userData');
    const downloadDir = path.join(userDataPath, 'downloadfile');

    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const fileName = item.fileName;
    const savePath = path.join(downloadDir, fileName);

    const file = fs.createWriteStream(savePath);
    const request = https.get(item.fileURL, response => {
      const totalSize = parseInt(response.headers['content-length'], 10);
      let downloadedSize = 0;
      response.pipe(file);

      response.on('data', chunk => {
        downloadedSize += chunk.length;
        const progress = (downloadedSize / totalSize) * 100;
        notifyRenderer(`downloadProgress-${fileName}`, { progress });
      });

      file.on('finish', () => {
        file.close(() => {
          resolve(savePath);
        });
      });
    });

    request.on('error', err => {
      fs.unlink(savePath, () => { }); // Delete the file async
      dialog.showErrorBox('Download Error', `Failed to download file: ${err.message}`);
      reject(err); // Reject the promise with the error
    });
  });
});
ipcMain.on('changeFileState', changeFileState)
ipcMain.on('open-file', openFile)
ipcMain.on('delete-chat-from-table', async (event, args) => {
  if (args.thirdType === 1) {
    const result = await deleteGroupChatFromTable(args.thirdID, args.msgID)
    if (result.type === 1) {
      notifyRendererSession()
      notifyRenderer('renderChatPage', { targetID: args.thirdID })
    } else {
      console.log('result=1=>', result)
    }
  } else if (args.thirdType === 0) {
    const result = await deleteChatFromTable(args.thirdID, args.msgID)
    if (result.type === 1) {
      notifyRendererSession()
      notifyRenderer('renderChatPage', { targetID: args.thirdID })

    } else {
      console.log('result=0=>', result)
    }
  }
})
ipcMain.on('delete-chat-all-from-table', async (event, args) => {
  if (args.thirdType === 1) {
    await clearChatGroup(args.thirdID)
    notifyRenderer('renderChatPage', { targetID: args.thirdID })
  } else if (args.thirdType === 0) {
    await clearChat(args.thirdID)
    notifyRenderer('renderChatPage', { targetID: args.thirdID })
  }

})


// 更新群名称
ipcMain.on('update-sessionobj', async (event, data) => {
  updateSessionToTable(data).then((res) => {
    if (res.type === 1) {
      notifyRendererSession()
    }
  })
})
// 删除群聊天记录
ipcMain.on('delete-session-history', (event, id) => {
  clearChat(id).then((res) => {
    notifyRenderer('renderChatPage', { targetID: id })
  })
})
// 删除左侧会话
ipcMain.on('delete-session-group', (event, data) => {
  deleSessionTable(data.thirdID).then((res) => {
    notifyRendererSession()
    notifyRenderer('renderChatPage', { targetID: data.thirdID })
  })
})


ipcMain.on('update-chart-item', async (event, args) => {
  console.log('---args---', args)
  const message = { code: 200 }
  try {
    await updateChatToTable(args.targetID, args)
    notifyRenderer('renderChatPage', { targetID: args.targetID })
  } catch (error) {
    console.log('---error---', error)
    message.code = 500;
  }
  return message
})

ipcMain.handle('getChat', getChat)
ipcMain.handle('getGroupChat', getGroupChat)
ipcMain.handle('getGroupUserInfo', getGroupUserInfo)
//全局数据存储与读取
ipcMain.on('update-state', updateState)
ipcMain.handle('update-state-sync', updateState)
ipcMain.handle('get-state', getState)
//初始化数据库
ipcMain.on('initDB', initDB)
ipcMain.on('closeDB', closeDB)
//连接socket
ipcMain.on('createWebSocket', createWebSocket)
ipcMain.on('Offline', Offline)
ipcMain.on('get-session-list', () => {
  notifyRendererSession()
})


export {
  notifyRenderer,
  createFriendTables,
  createGroupTables,
  sendRefreshToken,
  getGroupInfo,
  updateFriendList
}