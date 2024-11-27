import { getChatAllTable, updateChatToTable } from './SQLite/chatSQLiteManager'
import { getGroupChatAllTable, getGroupAllInfo, updateGroupChatToTable } from './SQLite/groupChatSQLiteManager'
import { getGroupUserFromTable } from './SQLite/groupUserManager'
import { getSessionFromTable } from './SQLite/sessionSQLiteManager'
import { getGroupUserByGroupId, insertOrReplaceGroupUserToTable } from './SQLite/groupUserManager'
import { getState } from './ele-store'
import { getGroupUserAll } from './ipcMain/ipcMainGroupUser'


//所有单聊的数据都在这里处理
const getChat = async (event, friendID) => {
  // 获取好友的所有聊天记录
  const data = await getChatAllTable(friendID)
  const { content: nowSession, code } = await getSessionFromTable(friendID) //获取当前会话数据
  if (code === 200) {
    const { userInfo } = getState()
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
    return data
  } else {
    return []
  }

}

const getGroupChat = async (event, groupID) => {
  // 获取信息
  let groupAllInfo = await getGroupAllInfo(groupID)
  if (groupAllInfo && groupAllInfo.length) {
    const hasNoHeaderUrl = groupAllInfo.some(item => !item.userHeadUrl)
    console.log('hasNoHeaderUrl', hasNoHeaderUrl)
    if (hasNoHeaderUrl) {
      const { userInfo } = getState()
      const groupUserArray = await getGroupUserAll({ groupId: groupID, userId: userInfo.id })
      if (groupUserArray && groupUserArray.length > 0) {
        for (let i = 0; i < groupUserArray.length; i++) {
          const user = groupUserArray[i]
          await insertOrReplaceGroupUserToTable(user)
        }
      }
      groupAllInfo = await getGroupAllInfo(groupID)
    }
    groupAllInfo.forEach(item => {
      if (item.userHeadUrl) {
        item.avatar = item.userHeadUrl;
        item.nickName = item.userMarkName || item.userNick
      }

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
          if (time > 60 * 3) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, { msgState: 3, clientMsgID: item.clientMsgID })
          }
        }

      }


      if (item.msgType !== 0 && item.msgType !== 9) {
        try {
          const parsedContent = JSON.parse(item.msgContent);
          Object.assign(item, parsedContent);
        } catch (error) {
          console.error('JSON parse error for item:', item, error);
        }
      }
    });
  }
  return groupAllInfo
}

const getGroupUserInfo = async (event, userId, groupId) => {
  const data = await getGroupUserFromTable(userId, groupId)
  return data
}

export { getChat, getGroupChat, getGroupUserInfo }
