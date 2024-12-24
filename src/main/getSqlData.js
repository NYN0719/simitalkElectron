import { getChatInfo, updateChatToTable } from './SQLite/chatSQLiteManager'
import { getGroupInfo, updateGroupChatToTable } from './SQLite/groupChatSQLiteManager'
import { getSessionFromTable } from './SQLite/sessionSQLiteManager'
import { insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { getState } from './ele-store'
import { getGroupUserAll } from './ipcMain/ipcMainGroupUser'
import { fileSliceUploaderArray, fileSliceDownloaderArray } from './ipcMain/ipcMainFile'
import { getDataFromTable } from './utils/index'

// async function updateFileState(item) {
//   const { clientMsgID, msgContent } = item;
//   const parsedContent = JSON.parse(msgContent);
//   const { fileState, isUpload } = parsedContent;

//   if (fileState === 0 && isUpload) {
//     if (!fileSliceDownloaderArray.get(clientMsgID) && !fileSliceUploaderArray.get(clientMsgID)) {
//       parsedContent.fileState = 2;
//     }
//   }
//   item.msgContent = JSON.stringify(parsedContent);
// }

export async function commonModifyItem(item, { thirdID, thirdType }) {
  const { msgType } = item
  if (msgType === 0) {
    item.msgContent = item.msgContent.replace(/\*\\n/g, "\n");
  } else if (msgType === 25) {
    try {
      const quoteDataClientMsgId = item.quoteData._id;
      //从数据库获取数据
      const quoteData = await getDataFromTable({ thirdID, thirdType, id: quoteDataClientMsgId })
      if (quoteData && quoteData.length > 0) {
        const { msgType, msgContent } = quoteData[0]
        if (msgType === 9) {
          item.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
        } else {

          item.qutamsg = msgContent; // 否则赋值找到的消息内容
          item.quotedMsgInfo = quoteData[0];
          console.log('msgContent', item)
        }
      } else {
        item.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
      }
    } catch (error) {
      console.log('error', error)
      item.qutamsg = "该消息内容无法解析";
    }
  } else if (msgType === 9) {
    item.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
  }
}

export async function modifyChatItem(item, nowSession) {
  const { userInfo } = getState()
  item.avatar =
    item.msgBelong === 1
      ? nowSession[0].sessionPic
      : userInfo.userHeadUrl;
  item.nickName =
    item.msgBelong === 1
      ? nowSession[0].sessionName
      : userInfo.userName;

  if (item.msgType !== 0 && item.msgType !== 9) {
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
  await commonModifyItem(item, nowSession[0])

}

//所有单聊的数据都在这里处理
export const getChat = async (event, { thirdID: friendID, netChange, msgTime }) => {
  // 获取好友的所有聊天记录
  const data = await getChatInfo({ friendID, msgTime })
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
      await  modifyChatItem(item, nowSession)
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
    await  modifyChatItem(item, nowSession)
    }
    return data
  } else {
    return []
  }
}
export async function modifyGroupItem(item, nowSession) {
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
  await commonModifyItem(item, nowSession)
}

export const getGroupChat = async (event, { thirdID: groupID, netChange, pageSize, msgTime }) => {
  // 获取信息
  let groupInfo = await getGroupInfo({ groupId: groupID, pageSize, msgTime })
  if (netChange) {
    // 将 groupInfo 的forEach 修改为for
    for (let i = 0; i < groupInfo.length; i++) {
      const item = groupInfo[i];
      if (item.msgState === 1) {
        item.msgState = 3;
        // 文件或者视频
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
      await modifyGroupItem(item, { thirdID: groupID, thirdType: 1 })
    }

    return groupInfo
  }
  if (groupInfo && groupInfo.length) {
    const hasNoHeaderUrl = groupInfo.some(item => !item.userHeadUrl)
    // 判断是否有没有头像的
    if (hasNoHeaderUrl) {
      const { userInfo } = getState()
      const groupUserArray = await getGroupUserAll({ groupId: groupID, userId: userInfo.id })
      if (groupUserArray && groupUserArray.length > 0) {
        for (let i = 0; i < groupUserArray.length; i++) {
          const user = groupUserArray[i]
          await insertOrReplaceGroupUserToTable(user)
        }
      }
      groupInfo = await getGroupInfo({ groupId: groupID, pageSize, msgTime })
    }
    // 将 groupInfo 的forEach 改为 for
    for (let i = 0; i < groupInfo.length; i++) {
      const item = groupInfo[i];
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
      await modifyGroupItem(item, { thirdID: groupID, thirdType: 1 })
    }
  }
  return groupInfo
}

