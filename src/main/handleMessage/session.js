import { getSessionFromTable, insertSessionToTable, updateSessionToTable, getSessionTable, insertOrReplaceSessionToTable } from '../SQLite/sessionSQLiteManager'
import { MESSAGETYPE } from '../constant'
import { aesDecrypt } from '../utils'
import { notifyRenderer, getGroupInfo } from '../ipcMainEvents'
import { store } from '../ele-store'
const userId = store.get(`state.userInfo.id`)
/**
 * 设置会话信息。
 * @param {Object} item 包含会话相关数据的对象
 * @returns {Boolean} 如果更新了会话信息返回false，否则无返回值（async 函数总是返回 Promise）
 */
function setSession(item, length) {
  const addLength = length || 1
  return new Promise(async (resolve, reject) => {
    let isAddUnreadNum = true;
    // 复制item对象，避免直接修改传入的对象
    const newItem = Object.assign({}, item)
    // 根据新建项目类型获取相应的ID
    const thirdID = newItem.groupId || newItem.friendUserId
    // 从会话表中根据thirdID获取会话信息
    const { code, content: sessionArr } = await getSessionFromTable(thirdID)
    if (code === 200) {
      // 处理获取的会话信息，确保其为单个对象或null
      const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

      // 初始化会话图片和名称变量
      let sessionPic = '';
      let sessionName = '';
      // 如果存在会话对象，更新会话信息
      if (sessionObj) {
        if (newItem.messageType === 9) {
          isAddUnreadNum = false
          if (sessionObj.sessionTime > newItem.messageBody.withdrawTime) {
            return false
          }
        }
        // 如果会话中的时间晚于新消息时间，则不更新会话
        if (sessionObj.sessionTime > (newItem.msgTime || arguments[1] || new Date().getTime())) {
          return false
        }
        // 更新会话图片、名称、内容、时间和未读数
        sessionObj.sessionContent = handleMsg(newItem)
        sessionObj.sessionTime = newItem.msgTime || arguments[1] || new Date().getTime()
        sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
        // 将更新后的会话对象写回会话表
        const updataObj = await updateSessionToTable(sessionObj)
        // 如果更新成功，发送会话数据
        if (updataObj.type === 1) {
          await sendSessionData()
          resolve({ type: 1 })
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
          const thirdID2 = newItem.friendUserId || newItem.sendUserId
          const fiendList = store.get(`fiendList`);
          const fiendInfo = fiendList.flatMap(fiend => fiend.data).find(item => item.userId === thirdID2);
          sessionPic = fiendInfo.userHeadUrl
          sessionName = fiendInfo.markName
        }
        const sqlData = {
          thirdID,
          thirdType: newItem.chartType,
          sessionPic,
          sessionName,
          isTop: 0,
          sessionContent: handleMsg(newItem),
          sessionTime: newItem.msgTime || arguments[1] || new Date().getTime(),
          unreadNum: isAddUnreadNum ? addLength : 0,
          show: 0
        }
        const insertObj = await insertSessionToTable(sqlData)
        // 如果插入成功，发送会话数据
        if (insertObj.type === 1) {
          await sendSessionData()
          resolve({ type: 1 })
        }
      }
    }
  })
}

function handleMsg(item) {
  switch (item.messageType) {
    case MESSAGETYPE.TEXT:
      return aesDecrypt(item.messageBody.clientMessageId, item.messageBody.clientMessageContent[0])
    case MESSAGETYPE.IMAGE:
      return '[图片]'
    case MESSAGETYPE.VOICE:
      return '[语音]'
    case MESSAGETYPE.RED_PACKET:
      return '[红包]'
    case MESSAGETYPE.FILE:
      return '[文件]'
    case MESSAGETYPE.ADDGROUP:
      return '[新成员]'
    case MESSAGETYPE.CARD:
      return '[名片]'
    case MESSAGETYPE.EXITGROUP:
      return '[成员退出群]'
    case MESSAGETYPE.REVOKE:
      return '[撤回了一条消息]'
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      return '[群公告]'
    case MESSAGETYPE.VIDEO:
      return '[视频]'
    case MESSAGETYPE.VOICECALL:
      return '[语音通话]'
    case MESSAGETYPE.CHANGEDBAN:
      return '[群消息权限变更]'
    case MESSAGETYPE.ADMINSPEAKS:
      return '[群消息权限变更]'
    case MESSAGETYPE.GROUPAVATAR:
      return '[群头像变更]'
    case MESSAGETYPE.QUOTE:
      return '[引用消息]'
    case MESSAGETYPE.ARTICLE:
      return '[文章消息]'
    default:
      console.log(`setSession switch default:${item.messageType}`)
      return '[新消息]'
  }
}

async function sendSessionData() {
  const { code, content: sessionArr } = await getSessionTable()
  if (code === 200) {
    notifyRenderer('sendSessionData', sessionArr)
  } else if (code === 500) {
    console.log('----sendSessionData err', content)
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