import { getChatAllTable, updateChatToTable } from './SQLite/chatSQLiteManager'
import { getGroupAllInfo, updateGroupChatToTable } from './SQLite/groupChatSQLiteManager'
import { getGroupUserFromTable } from './SQLite/groupUserManager'
import { getSessionFromTable } from './SQLite/sessionSQLiteManager'
import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { getState } from './ele-store'
import { getGroupUserAll } from './ipcMain/ipcMainGroupUser'
import { fileSliceUploaderArray, fileSliceDownloaderArray } from './ipcMain/ipcMainFile'
import { timestamp } from '@vueuse/core'

function modifyChatItem(item, nowSession) {
  const { userInfo } = getState()
  item.avatar =
    item.msgBelong === 1
      ? nowSession[0].sessionPic
      : userInfo.userHeadUrl;
  item.nickName =
    item.msgBelong === 1
      ? nowSession[0].sessionName
      : userInfo.userName;

  if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 25) {
    try {
      const parsedContent = JSON.parse(item.msgContent);
      if (item.msgType === 5 || item.msgType === 13) {
        const { clientMsgID } = item;
        const { fileState, isUpload } = parsedContent;
        if (fileState == 0 && isUpload) {
          if (!fileSliceDownloaderArray.get(clientMsgID) && !fileSliceUploaderArray.get(clientMsgID)) {
            parsedContent.fileState = 2;
          }
        }
      }
      Object.assign(item, parsedContent);
    } catch (error) {
      console.error('JSON parse error for item:', item, error);
    }
  }

  // 处理 msgType 为 25 的消息 如果是引用本人消息的话 处理引用的名字
  if (item.msgType === 25) {
    let msgContent;
    // 尝试解析 msgContent
    try {
      msgContent = JSON.parse(item.msgContent);
    } catch (error) {
      return; // 如果解析失败，跳过当前 item
    }
    // 检查 quoteData 和 user 是否存在
    if (msgContent.quoteData && msgContent.quoteData.user) {
      // 检查用户 ID 是否匹配
      if (msgContent.quoteData.user._id === userInfo.id) {
        msgContent.quoteData.user.name = userInfo.userNick; // 修改用户名称
      }
    }
    // 如果需要，将修改后的 msgContent 重新赋值给 item.msgContent
    item.msgContent = JSON.stringify(msgContent);
  }
}


//所有单聊的数据都在这里处理
const getChat = async (event, { thirdID: friendID, netChange }) => {
  // 获取好友的所有聊天记录
  const data = await getChatAllTable(friendID)
  const { content: nowSession, code } = await getSessionFromTable(friendID) //获取当前会话数据
  if (code === 200) {
    if (netChange) {
      for (let i = 0; i < data.length; i++) {
        const item = data[i];
        if (item.msgState === 1) {
          item.msgState = 3;
          if (item.msgType === 5 || item.msgType === 13) {
            const { clientMsgID, msgContent } = item;
            const parsedContent = JSON.parse(msgContent);
            // 文件状态
            parsedContent.fileState = 2;
            item.msgContent = JSON.stringify(parsedContent)

            // 暂停上传
            const fileSliceUploader = fileSliceUploaderArray.get(clientMsgID);
            if (fileSliceUploader) {
              fileSliceUploader.cancelOrPause();
              fileSliceUploaderArray.delete(clientMsgID);
            }
            // 暂停下载
            const fileSliceDownloader = fileSliceDownloaderArray.get(clientMsgID);
            if (fileSliceDownloader) {
              fileSliceDownloader.cancelOrPause({ ...item, thirdID: friendID, thirdType: 0 });
              fileSliceDownloader.delete(clientMsgID);
            }
          }
          updateChatToTable(friendID, item)
        }
        modifyChatItem(item, nowSession)
      }
      return data;
    }
    //获取会当前会话数据
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      if (item.msgState === 1) {
        const msgTime = item.msgTime;
        const nowTime = new Date().getTime();
        const time = (nowTime - msgTime) / 1000;
        if (item.msgType === 0 || item.msgType === 25) {
          if (time > 5) {
            item.msgState = 3;
            // 异步更新数据库
            updateChatToTable(friendID, item)
          }
        } else if (item.msgType === 1) {
          if (time > 60 * 1) {
            item.msgState = 3;
            // 异步更新数据库
            updateChatToTable(friendID, item)
          }
        } else if (item.msgType === 5) {
          if (time > 60 * 3) {
            item.msgState = 3;
            // 异步更新数据库
            updateChatToTable(friendID, item)
          }
        }

      }
      modifyChatItem(item, nowSession)
    }
    return data
  } else {
    return []
  }

}

function modifyGroupItem(item) {
  const { userInfo } = getState()
  if (item.senderID === userInfo.id) {
    item.avatar = userInfo.userHeadUrl
    item.nickName = userInfo.userName
  } else {

    if (item.userHeadUrl) {
      item.avatar = item.userHeadUrl;
      item.nickName = item.userMarkName || item.userNick
    }
  }

  if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 15) {
    try {
      const parsedContent = JSON.parse(item.msgContent);
      if (item.msgType === 5 || item.msgType === 13) {
        const { clientMsgID } = item;
        const { fileState, isUpload } = parsedContent;
        if (fileState == 0 && isUpload) {
          if (!fileSliceDownloaderArray.get(clientMsgID) && !fileSliceUploaderArray.get(clientMsgID)) {
            parsedContent.fileState = 2;
          }
        }
      }
      Object.assign(item, parsedContent);
    } catch (error) {
      console.error('JSON parse error for item:', item, error);
    }
  }
}

const getGroupChat = async (event, { thirdID: groupID, netChange, pageSize, msgTime }) => {
  // 获取信息
  let groupAllInfo = await getGroupAllInfo({ groupId: groupID, pageSize, msgTime })
  if (netChange) {
    groupAllInfo.forEach(item => {
      if (item.msgState === 1) {
        item.msgState = 3;
        if (item.msgType === 5 || item.msgType === 13) {
          const { clientMsgID, msgContent } = item;
          const parsedContent = JSON.parse(msgContent);
          // 文件状态
          parsedContent.fileState = 2;
          item.msgContent = JSON.stringify(parsedContent)
          // 暂停上传
          const fileSliceUploader = fileSliceUploaderArray.get(clientMsgID);
          if (fileSliceUploader) {
            fileSliceUploader.cancelOrPause();
            fileSliceUploaderArray.delete(clientMsgID);
          }
          // 暂停下载
          const fileSliceDownloader = fileSliceDownloaderArray.get(clientMsgID);
          if (fileSliceDownloader) {
            fileSliceDownloader.cancelOrPause({ ...item, thirdID: groupID, thirdType: 1 });
            fileSliceDownloader.delete(clientMsgID);
          }
        }
        updateGroupChatToTable(groupID, { msgState: 3, clientMsgID: item.clientMsgID })
      }
      modifyGroupItem(item)
    })

    return groupAllInfo
  }
  if (groupAllInfo && groupAllInfo.length) {
    const hasNoHeaderUrl = groupAllInfo.some(item => !item.userHeadUrl)
    if (hasNoHeaderUrl) {
      const { userInfo } = getState()
      const groupUserArray = await getGroupUserAll({ groupId: groupID, userId: userInfo.id })
      if (groupUserArray && groupUserArray.length > 0) {
        for (let i = 0; i < groupUserArray.length; i++) {
          const user = groupUserArray[i]
          await insertOrReplaceGroupUserToTable(user)
        }
      }
      groupAllInfo = await getGroupAllInfo({ groupId: groupID, pageSize, msgTime })
    }
    groupAllInfo.forEach(item => {
      if (item.msgState === 1) {
        const msgTime = item.msgTime;
        const nowTime = new Date().getTime();
        const time = (nowTime - msgTime) / 1000;
        if (item.msgType === 0 || item.msgType === 25) {
          if (time > 5) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, { msgState: 3, clientMsgID: item.clientMsgID })
          }
        } else if (item.msgType === 1) {
          if (time > 60 * 1) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, { msgState: 3, clientMsgID: item.clientMsgID })
          }
        } else if (item.msgType === 5) {
          if (time > 60 * 60 * 24) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, { msgState: 3, clientMsgID: item.clientMsgID })
          }
        }

      }
      modifyGroupItem(item)
    });
  }
  return groupAllInfo
}

const getGroupUserInfo = async (event, userId, groupId) => {
  const data = await getGroupUserFromTable(userId, groupId)
  return data
}

export { getChat, getGroupChat, getGroupUserInfo }
