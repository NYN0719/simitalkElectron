import { store } from '../ele-store'
import { aesEncrypt } from '../utils'
import { sendMsg } from '../socket/index.js'
import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { setSession } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'
const userInfo = store.get(`state.userInfo`)
async function sendTextMsg(data){
  console.log('sendTextMsg',data)
  if(data.chartType === 0){
    const timestamp = new Date().getTime()
    const msgData = {
			clientMsgID: data.msgID,
			serverMsgID: '',
			senderID: userInfo.id,
			msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: data.messageType,
			msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: timestamp,
			//文本消息内容
			msgContent: data.msgContent,
		}
		//插入好友消息
		const insertChatToTableResult = await insertChatToTable(data.targetID, msgData)
    if(insertChatToTableResult.type === 1){
      //入库成功 渲染页面
      notifyRenderer('renderChatPage',{targetID:data.targetID})
    }else{
      
    }

    const socketMsg = {
      objectType:1,
      chartType:data.chartType,//聊天类型：1-群聊   0 单聊    2 转发消息
      messageType:0,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.countryCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      friendUserId:data.targetID,
      messageBody: {
        clientMessageId: data.msgID,
        clientMessageContent: aesEncrypt(data.msgID,data.msgContent), // 加密后的文本
      },
    }
    setSession(socketMsg,timestamp)
    sendMsg(socketMsg)
  }else if(data.chartType === 1){
    // const socketMsg = {
    //   objectType: 1, //对象类型：1-聊天
    //   chartType: data.chartType, //聊天类型：1-群聊   0 单聊    2 转发消息
    //   messageType: 0, //消息类型：0-文本消息
    //   groupId: groupID,
    //   messageBody: {
    //     clientMessageId: data.msgID,
    //     clientMessageContent: cMsg, // 加密后的文本
    //     callIdList: callIdList, //被@人的id列表
    //   },
    // };
  }
  
}

export default sendTextMsg