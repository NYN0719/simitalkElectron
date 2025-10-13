import { updateDataChat, pushDataChat } from "./ipcMainChat";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'
import { notifyRendererSession } from "../handleMessage/session";

export async function handleSystemNoticeMessage(message) {

}

class SystemNotice {
    constructor(message) {
        this.thirdID = "system";
        this.sessionName = "系统通知";
        this.sessionPic = "defultImg.png";
        this.thirdType = 2;
    }
    async addLocalData(message) {
        const msgData = {
            clientMsgID: message.messageId,
            serverMsgID: "",
            senderID: 123,
            msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
            msgType: 100,
            msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
            msgTime: Date.now(),
            //文本消息内容
            msgContent: JSON.stringify(content),
        };
        await ChatManager.insertChatData({ ...msgData, sessionID: this.thirdID, chatType: 2 })
        pushDataChat({ msgData, thirdID: this.thirdID, isSelf: this.isSelf })
    }
    async updateSession(content = {}) {
        const sqlData = {
            thirdID: this.thirdID,
            thirdType: this.thirdType,
            sessionPic: this.sessionPic,
            sessionName: this.sessionName,
            isTop:0,
            disturbSetting:0,
            sessionContent: '',
            sessionTime: Date.now(),
            unreadNum: 1,
            show: 0
        }
        try {
            SessionManager.insertSessionToTable(sqlData)
            await notifyRendererSession()
            return ({ type: 1 })
        } catch (error) {
            console.error('SessionManager.insertSessionToTable error', error)
        }
    }
    async setReadStatus(messageId){
        const message = await ChatManager.getChatDataByMessageId(messageId)
        if(message){
            message.isRead = 1
            await ChatManager.updateChatData(message)
        }
        await notifyRendererSession()
    }
}