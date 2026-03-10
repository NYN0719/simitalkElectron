import { store } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import { insertChart, updateChartSession } from "./sendTextMsg.js";
import ChatManager from "../SQLite/chatManager";
import { pushDataChat } from "../ipcMain/ipcMainChat";

export default async function sendSystemForwardMsg(data) {
    const userInfo = store.get(`state.userInfo`);
    const timestamp = Date.now();

    const msgData = {
        clientMsgID: data.msgID,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, // 自己发送的
        msgType: data.messageType,
        msgState: data.msgState || 2, // 发送中状态
        msgTime: timestamp,
        msgContent: data.msgContent,
    };

    if (data.chartType === 0) {
        // 私聊
        try {
            await ChatManager.insertChatData({ ...msgData, sessionID: data.targetID, chatType: 0 });
            pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true });
        } catch (error) {
            console.error('sendCardMsg insertChatToTable error', error);
        }
    } else if (data.chartType === 1) {
        // 群聊
        try {
            await ChatManager.insertChatData({ ...msgData, sessionID: data.targetID, chatType: 1 });
            pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true });
        } catch (error) {
            console.error('sendCardMsg insertGroupChatToTable error', error);
        }
    }

    // 更新会话
    await updateChartSession(data);

    // 发送到服务器
    const socketMsg = getSystemForwardMsg(data);
    sendMsg(socketMsg);
}

export function getSystemForwardMsg(data) {
    const userInfo = store.get(`state.userInfo`);
    const dateTime = Date.now();
    const socketMsg = {
        sendUserId: userInfo.id,
        clientTableId: data.targetID,
        messageType: 71,
        messageBody: {
            msgTime: dateTime,
            clientMessageId: data.msgID,
            messageId: data.msgID,
            messageDatetime: dateTime.toLocaleString(),
            messageContent: data.msgContent
        },
        chartType: data.chartType, // 使用传入的chartType
        objectType: 1, // 群聊和私聊都使用objectType: 1
    }

    if (data.chartType === 0) {
        // 私聊
        socketMsg.friendUserId = data.targetID
    } else if (data.chartType === 1) {
        // 群聊
        socketMsg.groupId = data.targetID
    }

    return socketMsg;
}


export async function insertSystemForwardMsg(data) {
    if (data.chartType === 0) {
        await insertPersonChart(data);
    } else if (data.chartType === 1) {
        await insertGroupChat(data);
    }
    await updateChartSession(data);
}

// 插入单人
async function insertPersonChart(data) {
    const userInfo = store.get(`state.userInfo`);
    const timestamp = new Date().getTime();
    const msgData = {
        clientMsgID: data.msgID,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: data.messageType,
        msgState: 71, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: timestamp,
        //文本消息内容
        msgContent: data.msgContent,
        messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
    };

    // 插入好友消息
    try {
        await ChatManager.insertChatData({ ...msgData, sessionID: data.targetID, chatType: 0 })
        await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
    } catch (error) {
        console.error('insertPersonChart insertChatToTable error', error)
    }
}

// 插入群聊
async function insertGroupChat(data) {
    const userInfo = store.get(`state.userInfo`);
    const timestamp = new Date().getTime();
    const msgData = {
        clientMsgID: data.msgID,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: data.messageType,
        msgState: 71, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: timestamp,
        //文本消息内容
        msgContent: data.msgContent,
        messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
        callIdList: JSON.stringify([]),
    };


    try {
        await ChatManager.insertChatData({ ...msgData, sessionID: data.targetID, chatType: 1 })
        await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
    } catch (error) {
        console.error('insertGroupChat insertGroupChatToTable error', error)
    }
}