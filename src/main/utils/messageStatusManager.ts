import { updateDataChat } from '../ipcMain/ipcMainChat'
import { MESSAGETYPE } from "../constant.js";
import ChatManager from '../SQLite/chatManager';
export default class MessageStatusManager {
    messages = new Map()
    // 默认超时时间35秒
    defaultTimeout = 35
    // 视频消息超时时间120秒
    videoTimeout = 120

    constructor() {

    }

    addMessage(data): void {
        if (!data.messageBody || !data.messageBody.clientMessageId) return;
        console.log('MessageStatusManager addMessage:', data.messageBody.clientMessageId);
        this.messages.set(data.messageBody.clientMessageId, data);
        
        // 根据消息类型设置不同的超时时间
        const timeout = data.messageType === MESSAGETYPE.VIDEO ? this.videoTimeout : this.defaultTimeout;
        
        setTimeout(() => {
            if (this.hasMessage(data.messageBody.clientMessageId)) {
                console.log('message time out:', data);
                this.deleteMessage(data.messageBody.clientMessageId);
                this.changeMsgStatus(data)
            }
        }, timeout * 1000)
    }

    /**
     * 添加逐条转发
     * @param data
     */
    addForwardSingleMessage(data): void {
        const chartType = data.chartType;
        const friendUserId = data.friendUserId;
        const groupId = data.groupId;
        data.messageList.forEach((messageArray) => {
            messageArray.forEach((message) => {
                // 补充上下文，确保后续 changeMsgState 能拿到会话ID
                message.chartType = message.chartType ?? chartType;
                if (message.chartType === 0 && !message.friendUserId) {
                    message.friendUserId = friendUserId;
                }
                if (message.chartType === 1 && !message.groupId) {
                    message.groupId = groupId;
                }
                // 逐条转发视频,不设置超时, 视频已经单独处理发送socket消息
                if (message.messageType !== MESSAGETYPE.VIDEO) {
                    this.addMessage(message);
                }
            })
        })
    }

    hasMessage(clientMessageId: string): boolean {
        return this.messages.has(clientMessageId);
    }

    deleteMessage(clientMessageId: string): void {
        this.messages.delete(clientMessageId);
    }
    async changeMsgStatus(data){
        //消息状态  0原生  1  发送中  2 成功  3 失败
        const thirdID = data.chartType === 0 ? data.friendUserId : data.groupId
        await ChatManager.updateChatData(data.messageBody.clientMessageId,thirdID, { serverMsgID: null, msgState: 3 })
        updateDataChat({ thirdID, clientMsgID: data.messageBody.clientMessageId, msgState: 3 })
    }
}