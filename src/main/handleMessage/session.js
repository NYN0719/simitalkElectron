import { getSessionFromTable, insertSessionToTable, updateSessionToTable, getSessionTable, insertOrReplaceSessionToTable } from '../SQLite/sessionSQLiteManager'
import { notifyRenderer, getGroupInfo, updateFriendList } from '../ipcMainEvents'
import { store } from '../ele-store'
import { getSessionContent } from "../utils"
const userId = store.get(`state.userInfo.id`)

// @/common/utils/init

/**
 * 设置会话信息。
 * @param {Object} item 包含会话相关数据的对象
 * @returns {Boolean} 如果更新了会话信息返回false，否则无返回值（async 函数总是返回 Promise）
 */
async function setSession(item, length) {
  const addLength = length || 1
  let isAddUnreadNum = true;
  // 复制item对象，避免直接修改传入的对象
  const newItem = Object.assign({}, item)
  // 根据新建项目类型获取相应的ID
  const thirdID = newItem.groupId || newItem.clientTableId
  // 从会话表中根据thirdID获取会话信息
  const { content: sessionArr } = await getSessionFromTable(thirdID)
  // 处理获取的会话信息，确保其为单个对象或null
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

  // 初始化会话图片和名称变量
  let sessionPic = '';
  let sessionName = '';
  // 如果存在会话对象，更新会话信息
  if (sessionObj) {
    if (newItem.messageType === 9) {
      // 这个无用
      // isAddUnreadNum = false
      // 如果当前的会话时间晚于撤回消息的时间，则不更新会话
      // if (sessionObj.sessionTime > newItem.messageBody.withdrawTime) {
      //   return false
      // }
    }
    // 如果是自己发送的消息，不增加未读数
    if (userId !== newItem.sendUserId) {
      sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
    }

    // 如果会话中的时间晚于新消息时间，则不更新会话
    if (sessionObj.sessionTime > (newItem.msgTime || arguments[1] || new Date().getTime())) {
      return false
    }
    // 更新会话图片、名称、内容、时间和未读数
    sessionObj.sessionContent = await getSessionContent(newItem, sessionObj)
    sessionObj.sessionTime = newItem.msgTime || arguments[1] || new Date().getTime()
    // 将更新后的会话对象写回会话表
    const updataObj = await updateSessionToTable(sessionObj)
    // 如果更新成功，发送会话数据
    if (updataObj.type === 1) {
      await sendSessionData()
      return ({ type: 1 })
    }
  } else {
    // 如果不存在会话对象，插入新会话信息到表中
    if (newItem.messageType === 9) {
      return false
    }
    if (newItem.chartType === 1) {
      const groupInfo = await getGroupInfo(newItem.groupId)

      sessionPic = groupInfo.groupHeadUrl
      sessionName = groupInfo.groupName
      if (userId === newItem.sendUserId) {
        isAddUnreadNum = false
      }
    } else if (newItem.chartType === 0) {
      console.log('1111')
      const thirdID2 = newItem.clientTableId
      const fiendList = store.get(`fiendList`);
      const fiendInfo = fiendList.flatMap(fiend => fiend.data).find(item => item.userId === thirdID2);
      if (fiendInfo && fiendInfo.userHeadUrl && fiendInfo.markName) {
        sessionPic = fiendInfo.userHeadUrl
        sessionName = fiendInfo.markName
      } else {
        //重新获取 friendList
        await updateFriendList()
        const fiendList = store.get(`fiendList`);
        const fiendInfo = fiendList.flatMap(fiend => fiend.data).find(item => item.userId === thirdID2);
        if (fiendInfo) {
          sessionPic = fiendInfo.userHeadUrl
          sessionName = fiendInfo.markName
        }
      }

      if (userId === newItem.sendUserId) {
        isAddUnreadNum = false
      }
    }
    const sqlData = {
      thirdID,
      thirdType: newItem.chartType,
      sessionPic,
      sessionName,
      isTop: 0,
      sessionContent: '',
      sessionTime: newItem.msgTime || arguments[1] || new Date().getTime(),
      unreadNum: isAddUnreadNum ? addLength : 0,
      show: 0
    }
    const sessionContent = await getSessionContent(newItem, sqlData)
    sqlData.sessionContent = sessionContent
    const insertObj = await insertSessionToTable(sqlData)
    // 如果插入成功，发送会话数据
    if (insertObj.type === 1) {
      await sendSessionData()
      return ({ type: 1 })
    }
  }
}

async function sendSessionData() {
  const { code, content: sessionArr } = await getSessionTable()
  if (code === 200) {
    notifyRenderer('sendSessionData', sessionArr)
  } else if (code === 500) {
    console.log('----sendSessionData err', sessionArr)
  }
}

function updateSessionToTableMain(data) {
  insertOrReplaceSessionToTable(data).then((res) => {
    if (res.type === 1) {
      sendSessionData()
    }
  }).catch((err) => {
    console.log('----updateSessionToTableMainerr', err)
  })
}

export { setSession, sendSessionData, updateSessionToTableMain }