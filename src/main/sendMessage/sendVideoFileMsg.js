/*
 * @Author: your name
 * @Date: 2025-01-06 14:32:52
 * @LastEditTime: 2025-01-08 16:08:22
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendVideoFile.js
 */
import { store } from "../ele-store.js";
import { sendMsg } from "../socket/index.js";
import {
    updateChatToTable,
    insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager.js";
import {
    updateGroupChatToTable,
    insertOrReplaceGruopChatToTable,
} from "../SQLite/groupChatSQLiteManager.js";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session.js";
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat.js'
import { videoMsgBodyToMsgContent } from './uitls/msgBodyToMsgContent.js'

export function messageBodyToMsgContent(messageBody) {
    const { fileUrl,
        fileName,
        fileSize,
        fileType,
        fileSuffix,
        fileState,
        fileUrlCdn,
        uploadId,
        taskFileName,
        percentage,
        localUrl,
        videoImageUrl
    } = messageBody

    return JSON.stringify({
        fileURL: fileUrl,
        fileName: fileName,
        fileSize: fileSize,
        fileType: fileType,
        fileSuffix: fileSuffix,
        //上传
        // 0 未上传 上传中 1 上传成功,2,上传暂停  3, 上传失败
        // 下载
        // 0 未下载  下载中 1 下载完成  2 下载暂停  3 下载失败
        fileState: fileState ? fileState : 0,
        fileIsPay: 0,
        filePayPrice: "",
        filePayCurrency: "",
        fileUrlCdn: fileUrlCdn,
        uploadId: uploadId ? uploadId : '',
        taskFileName: taskFileName ? taskFileName : '',
        percentage: percentage ? percentage : 0,
        isUpload: true,
        localUrl: localUrl ? localUrl : '',
        videoImageUrl: videoImageUrl ? videoImageUrl : ''
    })
}

export async function insertVideoToChat(data) {
    const { messageType, chartType } = data;
    const userInfo = store.get(`state.userInfo`);
    const { msgContentString } = videoMsgBodyToMsgContent(data.messageBody);
    const msgTime = new Date().getTime();
    let msgData = {
        clientMsgID: data.messageBody.clientMessageId,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: messageType, //消息类型
        msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime,
        msgContent: msgContentString,
    }

    // videoToImg(data.messageBody.localUrl)
    if (chartType === 0) {
        //插入好友消息
        try {
            insertOrReplaceChatToTable(
                data.targetID,
                msgData
            );
            pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
        } catch (error) {
            console.error('insertFileChat error', error)
        }
        const friendList = store.get(`fiendList`);
        const friend =
            friendList
                .flatMap((group) => group.data)
                .find((friend) => friend.userId === data.targetID) || null;
        const sessionItem = {
            thirdID: data.targetID,
            thirdType: data.chartType,
            sessionPic: friend.userHeadUrl,
            sessionName: friend.markName || friend.userNick,
            isTop: 0,
            sessionContent: "[视频文件]",
            sessionTime: msgTime,
            unreadNum: 0,
            show: 0,
        };
        updateSessionToTableAndNotifyRenderer(sessionItem);
    } else if (chartType === 1) {
        try {
            await insertOrReplaceGruopChatToTable(
                data.targetID,
                msgData
            );
            pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
        } catch (error) {
            console.error('insertOrReplaceGruopChatToTable error', error)
        }
        const groupList = store.get(`groupList`);
        const group =
            groupList
                .flatMap((group) => group.data)
                .find((group) => group.id === data.targetID) || null;
        const sessionItem = {
            thirdID: data.targetID,
            thirdType: data.chartType,
            sessionPic: group.groupHeadUrl,
            sessionName: group.groupName,
            isTop: 0,
            sessionContent: "[视频文件]",
            sessionTime: msgTime,
            unreadNum: 0,
            show: 0,
        };
        updateSessionToTableAndNotifyRenderer(sessionItem);
    }
}


export function videoToSocketMsg(data) {
    const { messageType, chartType, messageBody } = data;

    let socketMsg = {
        objectType: 1,
        messageType,
        chartType,
        userBody: {
            userId: userInfo.id,
            userCode: userInfo.userCode,
            userHeadUrl: userInfo.userHeadUrl,
            userSex: userInfo.userSex,
            userNick: userInfo.userNick,
            userSign: userInfo.userSign,
            userPk: userInfo.userPk,
        },
        messageBody: {
            clientMessageId: '',
            videoUrl: '',
            videoTimeL: '', //视频长度
            videoSize: '', //视频大小
            videoSuffix: '', //视频后缀
            videoImageWidth: '',
            videoImageHeight: '',
            videoImageUrl: '',
        },
    };
    if (chartType === 0) {
        socketMsg.friendUserId = data.targetID;
    } else if (chartType === 1) {
        socketMsg.groupId = data.targetID;
    }
    return socketMsg;

}
export async function sendVideoFileMsg(data) {
    const userInfo = store.get(`state.userInfo`);
    //修改图片消息数据
    const msgContent = messageBodyToMsgContent(data.messageBody)
    if (data.chartType === 0) {
        // 更新
        await updateChatToTable(data.targetID, {
            clientMsgID: data.messageBody.clientMessageId,
            msgContent,
        });
    } else if (data.chartType === 1) {
        // 更新
        await updateGroupChatToTable(data.targetID, {
            clientMsgID: data.messageBody.clientMessageId,
            msgContent,
        });
    }
    updateDataChat({ thirdID: data.targetID, clientMsgID: data.messageBody.clientMessageId, msgContent })
    const socketMsg = videoToSocketMsg(data);
    sendMsg(socketMsg)
}

/*
*
* 更新videoChatToTable
*/
export function updateFileToChatOrGroup(data) {

}