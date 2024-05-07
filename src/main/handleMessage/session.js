import { getSessionFromTable,insertSessionToTable,updateSessionToTable } from '../SQLite/sessionSQLiteManager'
import { MESSAGETYPE } from './constant'
import { aesDecrypt } from '../utils'
async function setSession(item){
  const newItem = Object.assign({},item)
  const senderID = newItem.sendUserId || newItem.friendUserId
  const sessionArr = await getSessionFromTable(senderID)
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;

  let sessionPic = '';
  let sessionName = '';
  if(newItem.chartType === 1){
    //通过查询群聊天表获取群头像和群名称
  }else if(newItem.chartType === 0){
    sessionPic = newItem.userBody.userHeadUrl
    sessionName = newItem.userBody.userNick
  }
  if(sessionObj){
    sessionObj.sessionPic = sessionPic
    sessionObj.sessionName = sessionName
    sessionObj.sessionContent = handleMsg(newItem)
    sessionObj.sessionTime = newItem.msgTime
    sessionObj.unreadNum = sessionObj.unreadNum + 1
    await updateSessionToTable(sessionObj)
  }else{
    const sqlData = {
      thirdID: senderID,
      thirdType:newItem.chartType,
      sessionPic,
      sessionName,
      isTop:0,
      sessionContent:handleMsg(newItem),
      sessionTime:newItem.msgTime,
      unreadNum:1,
      show:0
    }
    await insertSessionToTable(sqlData)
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
		default:
      console.log(`switch default:${item.messageType}`)
      return '[新消息]'
	}
}

export { setSession }