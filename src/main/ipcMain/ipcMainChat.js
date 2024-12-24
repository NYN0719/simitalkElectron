/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2024-12-24 18:13:26
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain } from 'electron'
import { getChat } from '../getSqlData'
import { insertFileChat } from "../sendMessage/sendFileMsg";
import { getGroupChat } from '../getSqlData'
import { notifyRenderer } from '../ipcMainEvents'
import { clearChatGroup } from '../SQLite/groupChatSQLiteManager'
import { clearChat } from '../SQLite/chatSQLiteManager'
import { getGroupUserFromTable } from "../SQLite/groupUserManager"
import { getDataFromTable } from "../utils/index"
import { getState, store } from '../ele-store'




/*
 * 获取单聊信息
*/

ipcMain.handle('getChat', getChat)


/**
 * 获取群聊信息
 * @param {Number} groupId 群ID
 * 
 *
 */
ipcMain.handle('getGroupChat', getGroupChat)


/*
* 同步更新聊天内容
*/
ipcMain.on("insertChat", (event, arg) => {
    insertFileChat(arg);
});
/** 
 * 异步更会聊天内容
*/
ipcMain.handle("insertChatSync", async (event, arg) => {
    await insertFileChat(arg);
})

/*
* 清空聊天记录
*/
ipcMain.on('delete-chat-all-from-table', async (event, args) => {
    if (args.thirdType === 1) {
        await clearChatGroup(args.thirdID)
    } else if (args.thirdType === 0) {
        await clearChat(args.thirdID)
    }
    notifyRenderer('clearDataChat', { targetID: args.thirdID })
})

// 添加 pushDataChat
export async function pushDataChatOther({ thirdID, thirdType, msgData }) {
    const { userInfo } = getState()
    //判断是否是自己
    if (msgData.senderID == userInfo.id) {
        msgData.avatar = userInfo.userHeadUrl
        msgData.userName = userInfo.userName
    } else {
        if (thirdType === 0) {
            const friendList = store.get(`fiendList`);
            const friend = friendList
                .flatMap((group) => group.data)
                .find((friend) => friend.userId === thirdID) || null;
            if (friend) {
                msgData.avatar = friend.userHeadUrl
                msgData.userName = friend.userName
                msgData.markName = friend.markName
                msgData.nickName = friend.markName || friend.userNick || friend.userName
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        } else if (thirdType === 1) {
            const data = await getGroupUserFromTable(msgData.senderID, thirdID)
            if (data && data.length > 0) {
                const { userHeadUrl, userNick, userGroupNick, userMarkName } = data[0]
                msgData.avatar = userHeadUrl
                msgData.userName = userMarkName
                msgData.markName = userGroupNick
                msgData.nickName = userMarkName || userGroupNick || userNick
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        }
    }

    try {
        let msgContent = JSON.parse(msgData.msgContent)
        msgData = { ...msgData, ...msgContent }
    } catch (error) {

    }
    const { msgType } = msgData
    if (msgType === 0) {
        msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
    } else if (msgType === 25) {
        try {
            const quoteDataClientMsgId = msgData.quoteData._id;
            //从数据库获取数据
            const quoteData = await getDataFromTable({ thirdID, thirdType, id: quoteDataClientMsgId })
            if (quoteData && quoteData.length > 0) {
                const { msgType, msgContent } = quoteData[0]
                if (msgType === 9) {
                    msgData.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
                } else {
                    msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
                    let data = quoteData[0]
                    try {
                        let msgContentParse = JSON.parse(data.msgContent)
                        data = { ...data, ...msgContentParse }
                    } catch (error) {

                    }
                    msgData.quotedMsgInfo = data;
                }
            } else {
                msgData.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
            }
        } catch (error) {
            console.log('error', error)
            msgData.qutamsg = "该消息内容无法解析";
        }
    } else if (msgType === 9) {
        msgData.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
    }

    notifyRenderer("pushDataChatOther", { thirdID, msgData });
}


export async function pushDataChatSelf({ thirdID, thirdType, msgData }) {
    const { userInfo } = getState()
    msgData.avatar = userInfo.userHeadUrl
    msgData.userName = userInfo.userName
    if (msgContent) {

    }
    const { msgType } = msgData
    if (msgType === 0) {
        msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
    } else if (msgType === 25) {
        try {
            const quoteDataClientMsgId = msgData.quoteData._id;
            //从数据库获取数据
            const quoteData = await getDataFromTable({ thirdID, thirdType, id: quoteDataClientMsgId })
            if (quoteData && quoteData.length > 0) {
                const { msgType, msgContent } = quoteData[0]
                if (msgType === 9) {
                    msgData.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
                } else {
                    msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
                    msgData.quotedMsgInfo = quoteData[0];
                }
            } else {
                msgData.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
            }
        } catch (error) {
            console.log('error', error)
            msgData.qutamsg = "该消息内容无法解析";
        }
    } else if (msgType === 9) {
        msgData.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
    }
    notifyRenderer("pushDataChatSelf", { thirdID, msgData });
}

export async function pushDataChat({ thirdID, thirdType, msgData, isSelf }) {
    const { msgType } = msgData
    try {
        const msgContentDataParse = JSON.parse(msgData.msgContent)
        msgData = { ...msgData, ...msgContentDataParse }
    } catch (error) {
        console.log('pushDataChat 解析失败', error)
    }
    if (msgType === 0) {
        msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
    } else if (msgType === 25) {
        try {
            const quoteDataClientMsgId = msgData.quoteData._id;
            //从数据库获取数据
            const quoteData = await getDataFromTable({ thirdID, thirdType, id: quoteDataClientMsgId })
            if (quoteData && quoteData.length > 0) {
                const { msgType, msgContent } = quoteData[0]
                if (msgType === 9) {
                    msgData.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
                } else {
                    msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
                    let data = quoteData[0]
                    try {
                        let msgContentParse = JSON.parse(data.msgContent)
                        data = { ...data, ...msgContentParse }
                    } catch (error) {

                    }
                    msgData.quotedMsgInfo = data;
                }
            } else {
                msgData.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
            }
        } catch (error) {
            console.log('error', error)
            msgData.qutamsg = "该消息内容无法解析";
        }
    } else if (msgType === 9) {
        msgData.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
    }
    await mergeAvatarAndName({ thirdID, thirdType, msgData })
    notifyRenderer("pushDataChat", { thirdID, msgData, isSelf });
}


async function mergeAvatarAndName({ thirdID, thirdType, msgData }) {
    const { userInfo } = getState()

    if (msgData.senderID == userInfo.id) {
        msgData.avatar = userInfo.userHeadUrl
        msgData.userName = userInfo.userName
    } else {
        if (thirdType === 0) {
            const friendList = store.get(`fiendList`);
            const friend = friendList
                .flatMap((group) => group.data)
                .find((friend) => friend.userId === thirdID) || null;
            if (friend) {
                msgData.avatar = friend.userHeadUrl
                msgData.userName = friend.userName
                msgData.markName = friend.markName
                msgData.nickName = friend.markName || friend.userNick || friend.userName
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        } else if (thirdType === 1) {
            const data = await getGroupUserFromTable(msgData.senderID, thirdID)
            if (data && data.length > 0) {
                const { userHeadUrl, userNick, userGroupNick, userMarkName } = data[0]
                msgData.avatar = userHeadUrl
                msgData.userName = userMarkName
                msgData.markName = userGroupNick
                msgData.nickName = userMarkName || userGroupNick || userNick
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        }
    }

}




export async function updateDataChatSelf({ thirdID, ...msgData }) {
    let msgContent = msgData.msgContent
    if (msgContent) {
        try {
            const msgContentData = JSON.parse(msgContent)
            msgData = { ...msgData, ...msgContentData }
        } catch (error) {

        }
    }
    notifyRenderer("updateDataChatSelf", { thirdID, ...msgData });
}