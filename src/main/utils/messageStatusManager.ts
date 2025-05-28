import {OBJECTTYPE} from "../constant.js";
import { updateDataChat } from '../ipcMain/ipcMainChat'
import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';

export default class MessageStatusManager {
    messages = new Map()
    timeout = 35

    constructor() {

    }

    addMessage(data): void {
        if (!data.messageBody || !data.messageBody.clientMessageId) return;
        this.messages.set(data.messageBody.clientMessageId, data);
        setTimeout(() => {
            if (this.hasMessage(data.messageBody.clientMessageId)) {
                console.log('message time out:', data);
                this.deleteMessage(data.messageBody.clientMessageId);
                this.changeMsgStatus(data)
            }

        }, this.timeout * 1000)
    }

    /**
     * 添加逐条转发
     * @param data
     */
    addForwardSingleMessage(data): void {
        data.messageList.forEach((messageArray) => {
            messageArray.forEach((message) => {
                this.addMessage(message);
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
        if(data.chartType == 0){
            //好友
            await updateChatToTable(data.friendUserId, { clientMsgID: data.messageBody.clientMessageId, serverMsgID: null, msgState: 3 })
            updateDataChat({ thirdID: data.friendUserId, clientMsgID: data.messageBody.clientMessageId, msgState: 3 })
        }else if(data.chartType == 1){
            //群
            await updateGroupChatToTable(data.groupId, { clientMsgID: data.messageBody.clientMessageId, serverMsgID: null, msgState: 3 })
            updateDataChat({ thirdID: data.groupId, clientMsgID: data.messageBody.clientMessageId, msgState: 3 })
        }
    }
}