import { notifyRenderer, updateFriendList } from '../ipcMain/ipcMainEvents'
import { getState, store } from '../ele-store'
import { getSessionContent } from "../utils"
const userId = store.get(`state.userInfo.id`)
import { MESSAGETYPE } from "../constant";
import { debounce } from '../utils/index'
import { useAsyncData } from "../http/index";
import FriendManager from "../SQLite/friendManager";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'
import { delay } from '../utils'
import { updateSessionList } from '../trayUtils'
/**
 * 设置会话信息。
 * @param {Object} item 包含会话相关数据的对象
 * @returns {Boolean} 如果更新了会话信息返回false，否则无返回值（async 函数总是返回 Promise）
 */
async function setSession(item, length, forceAdd) {
  // 复制item对象，避免直接修改传入的对象
  const newItem = Object.assign({}, item)
  let addLength = length || length === 0 ? length : 1
  // 移除置顶消息未读数限制，允许批量未读消息正确计数
  // if (newItem.messageType === MESSAGETYPE.PIN_MESSAGE && addLength > 1) {
  //   addLength = 1;
  // }
  let isAddUnreadNum = true;
  // 根据新建项目类型获取相应的ID
  const thirdID = newItem.groupId || newItem.clientTableId
  // 从会话表中根据thirdID获取会话信息
  const sessionArr = await SessionManager.getSessionByThirdID(thirdID)
  // 处理获取的会话信息，确保其为单个对象或null
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;
  // 初始化会话图片和名称变量
  let sessionPic = 'defultImg.png';
  let sessionName = '';
  const { userInfo } = getState();
  //  自己发的
  if (userInfo.id == newItem?.senderID) {
    newItem.isSelf = true
  }
  // 如果存在会话对象，更新会话信息
  if (sessionObj && sessionObj.sessionName) {
    if (!(newItem.isSelf || userId === (newItem.sendUserId || newItem.userBody?.userId || newItem.userId))) {

      if (addLength === 1 && newItem.messageType !== MESSAGETYPE.REVOKE && newItem.messageType !== MESSAGETYPE.REVOKE_MANAGER) {
        // 如果是单条数据且
        // 如果是自己发送的消息，不增加未读数
        sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
      } else if (addLength > 1 || forceAdd) {
        sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
      }
    }
    // 如果会话中的时间晚于新消息时间，则不更新会话
    // 批量逐条转发后台过来的消息不一定按时间推送
    //消息时间判断
    let latestMsg = null;

    latestMsg = await ChatManager.getLastItemChatData(sessionObj.thirdID);
    if (!forceAdd && (length && length > 1 && latestMsg && latestMsg.msgTime > (newItem.msgTime || new Date().getTime()))) {
      return false
    }
    // 更新会话图片、名称、内容、时间和未读数
    sessionObj.sessionContent = await getSessionContent(newItem, sessionObj)
    if (newItem.messageType === 15) {
      sessionObj.sessionName = newItem.messageBody.groupName
    } else if ((newItem.messageType === MESSAGETYPE.REVOKE || newItem.messageType === MESSAGETYPE.REVOKE_MANAGER) && sessionObj.unreadNum > 0 && !forceAdd) {
      // 撤回消息，未读数减一
      sessionObj.unreadNum--
    }
    if (!sessionObj.sessionPic) {
      const groupInfoObj = await useAsyncData("simpleGroupInfo", {
        userId: userId,
        groupId: newItem.groupId,
      })
      if (groupInfoObj?.content?.groupInfo) {
        sessionObj.sessionPic = groupInfoObj.content.groupInfo.groupHeadUrl
      } else {
        sessionObj.sessionPic = sessionPic
      }
    }
    sessionObj.sessionTime = newItem.msgTime || new Date().getTime()

    // 将更新后的会话对象写回会话表
    await SessionManager.updateSessionByThirdID(sessionObj.thirdID, sessionObj)
    await notifyRendererSession()
    return ({ type: 1 })
  } else {

    if (newItem.messageType === 9) {
      isAddUnreadNum = false
    }
    // 如果不存在会话对象，插入新会话信息到表中
    if (newItem.chartType === 1) {
      // const groupInfo = await getGroupInfo(newItem.groupId)
      const groupInfoObj = await useAsyncData("simpleGroupInfo", {
        userId: userId,
        groupId: newItem.groupId,
      })
      let groupInfo = null
      if (groupInfoObj?.resultCode == 200) {
        groupInfo = groupInfoObj?.content?.groupInfo
      }
      if (groupInfo) {
        sessionPic = groupInfo.groupHeadUrl
        sessionName = groupInfo.groupName
      } else {
        sessionName = thirdID
        setTimeout(() => {
          updateSessionInfo(userId, newItem.groupId, thirdID)
        }, 2000);
      }


      if (userId === newItem.sendUserId || userId === newItem.userId) {
        isAddUnreadNum = false
      }
    } else if (newItem.chartType === 0) {
      const thirdID2 = newItem.clientTableId
      const friendInfo = await FriendManager.getFriendByUserId(thirdID2)

      if (friendInfo && friendInfo.userHeadUrl && friendInfo.markName) {
        sessionPic = friendInfo.userHeadUrl
        sessionName = friendInfo.markName
      } else {
        //重新获取 friendList
        await delay(1000)
        await updateFriendList()
        await delay(500)
        const friendInfo = await FriendManager.getFriendByUserId(thirdID2)
        if (friendInfo) {
          sessionPic = friendInfo.userHeadUrl
          sessionName = friendInfo.markName || friendInfo.userName || friendInfo.userNick || friendInfo.userId
        }
      }

      if (userId === newItem.sendUserId || userId === newItem.userId) {
        isAddUnreadNum = false
      }
    }
    // 从本地读取会话配置
    let localConfig = store.get("userSessionSettiongs");
    if (!localConfig) {
      const initData = {
        "disturbSetting": {
          "openDisturbFriends": [],
          "openDisturbGroups": []
        },
        "topChatSetting": {
          "topChatGroups": [],
          "topChatFriends": []
        }
      };
      store.set('userSessionSettiongs', initData);
      localConfig = initData;
    }
    let isTop = 0, disturbSetting = 0;
    if (newItem.chartType == 1) {
      isTop = localConfig.topChatSetting.topChatGroups.includes(thirdID) ? 1 : 0
      disturbSetting = localConfig.disturbSetting.openDisturbGroups.includes(thirdID) ? 1 : 0
    } else {
      isTop = localConfig.topChatSetting.topChatFriends.includes(thirdID) ? 1 : 0
      disturbSetting = localConfig.disturbSetting.openDisturbFriends.includes(thirdID) ? 1 : 0
    }
    const sqlData = {
      thirdID,
      thirdType: newItem.chartType,
      sessionPic,
      sessionName,
      isTop,
      disturbSetting,
      sessionContent: '',
      sessionTime: newItem.msgTime || new Date().getTime(),
      unreadNum: isAddUnreadNum ? Math.max(addLength, 0) : 0,
      show: 0
    }
    const sessionContent = await getSessionContent(newItem, sqlData)
    sqlData.sessionContent = sessionContent
    // 插入会话数据到表中
    if (newItem.messageType === 15) {
      sessionObj.sessionName = newItem.messageBody.groupName
    }
    try {
      SessionManager.insertSessionToTable(sqlData)
      await notifyRendererSession()
      return ({ type: 1 })
    } catch (error) {
      console.error('SessionManager.insertSessionToTable error', error)
    }
  }
}

/*
* 重新所有渲染会话
*/
let lastNotifyTime = 0
let oldSessionArr = []
async function notifyRendererSession() {
  
  let sessionArr = []
  try {
    //逐条转发消息时
    const oneForwarding = store.get('oneForwarding')
    // console.log('oneForwarding',oneForwarding)
    // 消息在0.1秒内不重复通知
    if (new Date().getTime() - lastNotifyTime < 100 || oneForwarding) {
      // console.log('0.1秒内不重复通知')
      sessionArr = await SessionManager.getSessionAllFromTable()
      
      for (const item of sessionArr) {
        if (item.thirdType == 0) {
          const friend = await FriendManager.getFriendByUserId(item.thirdID);
          if(item.thirdID == '10018431'){
            console.log(123,'notifyRendererSession','if',friend,item)
          }
          if (friend) {
            item.isSpecial = friend.isSpecial == 1;
          }
        }
      }
      // 以sessionArr构建Map，方便查找
      const sessionMap = new Map(sessionArr.map(item => [item.thirdID, item]))
      const newSessionList = []

      // 以oldSessionArr为主循环，保持原顺序
      for (const oldSession of oldSessionArr) {
        const newSession = sessionMap.get(oldSession.thirdID)
        if (newSession && newSession.sessionTime !== oldSession.sessionTime) {
          newSessionList.push(newSession)
          sessionMap.delete(oldSession.thirdID)
        } else {
          newSessionList.push(oldSession)
          sessionMap.delete(oldSession.thirdID)
        }
      }

      // 剩下sessionMap里的是新增的项，按show字段排序后拼接
      const addedList = Array.from(sessionMap.values())
      addedList.sort((a, b) => b.show - a.show)
      newSessionList.push(...addedList)
      sessionArr.sort((a, b) => a.thirdID - b.thirdID)
      notifyRenderer('notifyRendererSession', newSessionList)
      debounceNotifyRendererSession()
    } else {
      // console.log('排序')
      sessionArr = await SessionManager.getSessionAllFromTable()
      for (const item of sessionArr) {
        if (item.thirdType == 0) {
          const friend = await FriendManager.getFriendByUserId(item.thirdID);
          if(item.thirdID == '10018431'){
            console.log(123,'notifyRendererSession','else',friend,item)
          }
          if (friend) {
            item.isSpecial = friend.isSpecial == 1;
          }
        }
      }
      oldSessionArr = sessionArr
      sessionArr = sessionArr.sort((a, b) => a.thirdID - b.thirdID)
      notifyRenderer('notifyRendererSession', sessionArr)
      updateSessionList();
    }
    lastNotifyTime = new Date().getTime()
    // 更新未读消息总数
    // 过滤掉disturbSetting为'1'的会话项
    // const tableSessionArr = await getSessionAllFromTable()
    // const filteredSessionArr = tableSessionArr.filter(session => session.disturbSetting != '1')
    // const totalUnread = filteredSessionArr.reduce((sum, session) => sum + (session.unreadNum || 0), 0)
    // updateUnreadCount(totalUnread)
  } catch (error) {
    console.error('notifyRendererSession getSessionAllFromTable error', error)
  }
}

const debounceNotifyRendererSession = debounce(async () => {
  // console.log('防抖')
  const sessionArr = await SessionManager.getSessionAllFromTable()
  oldSessionArr = sessionArr
  notifyRenderer('notifyRendererSession', sessionArr)
  lastNotifyTime = new Date().getTime()
  updateSessionList()
}, 300)

async function updateSessionToTableAndNotifyRenderer(data) {
  try {
    await SessionManager.insertSessionToTable(data)
    await notifyRendererSession()
  } catch (error) {
    console.error('updateSessionToTableAndNotifyRenderer error', error)
  }
}

// 
export { setSession, notifyRendererSession, updateSessionToTableAndNotifyRenderer }


/**
 * 更新群信息
 * @param {*} userId 
 * @param {*} groupId 
 * @returns 
 */
async function updateSessionInfo(userId, groupId, thirdID) {
  const sessionArr = await SessionManager.getSessionByThirdID(thirdID);
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

  const groupInfoObj = await useAsyncData("groupPKAndSKInfo", {
    groupId: groupId,
  })
  if (groupInfoObj?.resultCode == 200) {

    const groupInfo = groupInfoObj?.content?.groupPkAndSKInfo

    if (!groupInfo) {
      return;
    }

    sessionObj.sessionName = groupInfo.groupName;
    sessionObj.sessionPic = groupInfo.groupHeadUrl;

    await SessionManager.updateSessionByThirdID(sessionObj.thirdID, sessionObj)
    await notifyRendererSession()
  }
}