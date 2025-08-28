
import { handleReadCallback } from '../socket/readCallback'
import { notifyRenderer } from '../ipcMain/ipcMainEvents'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
import { pushDataChat } from '../ipcMain/ipcMainChat'

export default async function handleChangeChatGroupName(msgItem, isHistory) {   
    let msgContent = msgItem.messageBody.message;
    let msgData = Object.assign(await genMsgData(msgItem),{
        msgContent: msgContent,
    })
    await ChatManager.insertChatData(msgData)
    if (!isHistory) {
        pushDataChat({ thirdID: msgData.sessionID, thirdType: msgItem.chartType, msgData})
    }
    callback()
    // 刷新群列表
    notifyRenderer('getGroupList', {})
    function callback() {
        const reData = {
            objectType: 3,
            chartType: msgItem.chartType,
            messageId: msgItem.messageBody.messageId,
        }
        handleReadCallback(reData)
    }
}

