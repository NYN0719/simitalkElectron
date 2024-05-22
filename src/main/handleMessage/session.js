import { getSessionFromTable,insertSessionToTable,updateSessionToTable,getSessionTable,insertOrReplaceSessionToTable } from '../SQLite/sessionSQLiteManager'
import { MESSAGETYPE } from '../constant'
import { aesDecrypt,isInGroup } from '../utils'
import { notifyRenderer,getGroupInfo } from '../ipcMainEvents'
import { store } from '../ele-store'
const userId = store.get(`state.userInfo.id`)
/**
 * 设置会话信息。
 * @param {Object} item 包含会话相关数据的对象
 * @returns {Boolean} 如果更新了会话信息返回false，否则无返回值（async 函数总是返回 Promise）
 */
async function setSession(item){
  let isAddUnreadNum = true;
  // 复制item对象，避免直接修改传入的对象
  const newItem = Object.assign({},item)
  // 根据新建项目类型获取相应的ID
  const thirdID = newItem.groupId || newItem.friendUserId
  // 从会话表中根据thirdID获取会话信息
  const sessionArr = await getSessionFromTable(thirdID)
  // 处理获取的会话信息，确保其为单个对象或null
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

  // 初始化会话图片和名称变量
  let sessionPic = '';
  let sessionName = '';
  // 如果是群组聊天
  if(newItem.chartType === 1){
    // 如果是群消息且在群中，则查询群信息获取头像和名称
    if(newItem.messageType === 12 && isInGroup(newItem)){
      const groupInfo = await getGroupInfo(thirdID)
      sessionPic = groupInfo.groupHeadUrl
      sessionName = groupInfo.groupName
    }
    // 如果存在会话对象，则使用会话对象中的图片和名称
    if(sessionObj){
      sessionPic = sessionObj.sessionPic
      sessionName = sessionObj.sessionName
    }else{
      if(!sessionPic || !sessionName){
        const groupInfo = await getGroupInfo(thirdID)
        sessionPic = groupInfo.groupHeadUrl
        sessionName = groupInfo.groupName
      }
    }
    if(userId === newItem.sendUserId){
      isAddUnreadNum = false
    }
  // 如果是私聊
  }else if(newItem.chartType === 0){
    // 从newItem中直接获取私聊头像和昵称
    sessionPic = newItem.userBody.userHeadUrl
    sessionName = newItem.userBody.userNick
    if(userId === newItem.userBody.userId){
      isAddUnreadNum = false
    }
  }
  // 如果存在会话对象，更新会话信息
  if(sessionObj){
    // 如果会话中的时间晚于新消息时间，则不更新会话
    if(sessionObj.sessionTime > ( newItem.msgTime || arguments[1] || new Date().getTime() )){
      return false
    }
    // 更新会话图片、名称、内容、时间和未读数
    sessionObj.sessionPic = sessionPic
    sessionObj.sessionName = sessionName
    sessionObj.sessionContent = handleMsg(newItem)
    sessionObj.sessionTime = newItem.msgTime || arguments[1] || new Date().getTime()
    sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + 1 : 0;
    // 将更新后的会话对象写回会话表
    const updataObj = await updateSessionToTable(sessionObj)
    // 如果更新成功，发送会话数据
    if(updataObj.type === 1){
      sendSessionData()
    }
  // 如果不存在会话对象，插入新会话信息到表中
  }else{
    const sqlData = {
      thirdID,
      thirdType:newItem.chartType,
      sessionPic,
      sessionName,
      isTop:0,
      sessionContent:handleMsg(newItem),
      sessionTime:newItem.msgTime || arguments[1] || new Date().getTime(),
      unreadNum:isAddUnreadNum ? 1 : 0,
      show:0
    }
    const insertObj = await insertSessionToTable(sqlData)
    // 如果插入成功，发送会话数据
    if(insertObj.type === 1){
      sendSessionData()
    }
  }
}

function handleMsg(item){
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
		default:
      console.log(`switch default:${item.messageType}`)
      return '[新消息]'
	}
}

async function sendSessionData(){
  const sessionArr = await getSessionTable()
  notifyRenderer('sendSessionData',sessionArr)
}

function updateSessionToTableMain(data){
  insertOrReplaceSessionToTable(data).then((res)=>{
    console.log(res)
    if(res.type === 1){
      sendSessionData()
    }
  })
}

export { setSession,sendSessionData,updateSessionToTableMain }