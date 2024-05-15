import { getSessionFromTable,insertSessionToTable,updateSessionToTable,getSessionTable } from '../SQLite/sessionSQLiteManager'
import { MESSAGETYPE } from '../constant'
import { aesDecrypt,isInGroup } from '../utils'
import { notifyRenderer,getGroupInfo } from '../ipcMainEvents'
async function setSession(item){
  const newItem = Object.assign({},item)
  const thirdID = newItem.groupId || newItem.friendUserId
  const sessionArr = await getSessionFromTable(thirdID)
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

  let sessionPic = '';
  let sessionName = '';
  if(newItem.chartType === 1){
    if(newItem.messageType === 12 && isInGroup(newItem)){
      //通过查询群聊天表获取群头像和群名称
      const groupInfo = await getGroupInfo(thirdID)
      sessionPic = groupInfo.groupHeadUrl
      sessionName = groupInfo.groupName
    }
    if(sessionObj){
      sessionPic = sessionObj.sessionPic
      sessionName = sessionObj.sessionName
    }
  }else if(newItem.chartType === 0){
    sessionPic = newItem.userBody.userHeadUrl
    sessionName = newItem.userBody.userNick
  }
  if(sessionObj){ 
    if(sessionObj.sessionTime > newItem.msgTime){
      return false
    }
    sessionObj.sessionPic = sessionPic
    sessionObj.sessionName = sessionName
    sessionObj.sessionContent = handleMsg(newItem)
    sessionObj.sessionTime = newItem.msgTime
    sessionObj.unreadNum = (sessionObj.unreadNum || 0) + 1;
    const updataObj = await updateSessionToTable(sessionObj)
    if(updataObj.type === 1){
      sendSessionData()
    }
  }else{
    const sqlData = {
      thirdID,
      thirdType:newItem.chartType,
      sessionPic,
      sessionName,
      isTop:0,
      sessionContent:handleMsg(newItem),
      sessionTime:newItem.msgTime,
      unreadNum:1,
      show:0
    }
    const insertObj = await insertSessionToTable(sqlData)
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

export { setSession,sendSessionData }