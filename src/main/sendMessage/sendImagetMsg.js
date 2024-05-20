import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { setSession } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'
const userInfo = store.get(`state.userInfo`)

async function sendImagetMsg(data){
  if(data.chartType === 0){
    const timestamp = new Date().getTime()
    const msgData = {
			clientMsgID: data.messageBody.clientMessageId,
			serverMsgID: '',
			senderID: userInfo.id,
			msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: data.messageType,
			msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: timestamp,
			//图片消息内容
			picOriginalURL: data.messageBody.imageUrl,
			picWidth: data.messageBody.imageWide,
			picHeight: data.messageBody.imageHeight,
			picSuffix: data.messageBody.imageSuffix,
			thumbURL: data.messageBody.smallImageUrl,
			thumbName: '',
			thumbWidth: data.messageBody.smallImageWide,
			thumbHeight: data.messageBody.smallImageHeight,
			picName: '',
		}
		//插入好友消息
		const insertChatToTableResult = await insertChatToTable(data.targetID, msgData)
    if(insertChatToTableResult.type === 1){
      //入库成功 渲染页面
      notifyRenderer('renderChatPage',{targetID:data.targetID})
    }
    
    let socketMsg = {
      objectType: 1,
      chartType: data.chartType,
      messageType: data.messageType,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.userCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      friendUserId: data.targetID,
      messageBody: {
        ...data.messageBody
      },
    };
    setSession(socketMsg,timestamp)
    sendMsg(socketMsg)
  }else if(data.chartType === 1){
    const timestamp = new Date().getTime()
    const msgData = {
			clientMsgID: data.messageBody.clientMessageId,
			serverMsgID: '',
			senderID: userInfo.id,
			msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: data.messageType,
			msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: timestamp,
			//图片消息内容
			picOriginalURL: data.messageBody.imageUrl,
			picWidth: data.messageBody.imageWide,
			picHeight: data.messageBody.imageHeight,
			picSuffix: data.messageBody.imageSuffix,
			thumbURL: data.messageBody.smallImageUrl,
			thumbName: '',
			thumbWidth: data.messageBody.smallImageWide,
			thumbHeight: data.messageBody.smallImageHeight,
			picName: '',
		}
		const insertGroupChatToTableResult = await insertGroupChatToTable(data.targetID, msgData)
    if(insertGroupChatToTableResult.type === 1){
      //入库成功 渲染页面
      notifyRenderer('renderChatPage',{targetID:data.targetID})
    }

    const socketMsg = {
      objectType: 1,
      chartType: data.chartType,
      messageType: data.messageType,
      sendUserId:userInfo.id,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.userCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      groupId:data.targetID,
      messageBody: {
        ...data.messageBody
      },
    }
    setSession(socketMsg,timestamp)
    sendMsg(socketMsg)
  }
}
export default sendImagetMsg