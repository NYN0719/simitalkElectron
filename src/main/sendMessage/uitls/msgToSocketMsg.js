/*
 * @Author: your name
 * @Date: 2025-01-08 16:13:20
 * @LastEditTime: 2025-01-08 17:49:39
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/uitls/msgToSocketMsg.js
 */
import { store } from "../../ele-store";

export function videoMsgToSocketMsg(data) {
    const { messageBody } = data;
    const userInfo = store.get(`state.userInfo`);
    let messageOriginAuthorJson = null;
    if (messageBody?.messageOriginAuthor != null) {
        if (typeof messageBody.messageOriginAuthor === 'string') {
            messageOriginAuthorJson = messageBody.messageOriginAuthor;
        } else {
            try {
                messageOriginAuthorJson = JSON.stringify(messageBody.messageOriginAuthor);
            } catch (e) {
                try {
                    messageOriginAuthorJson = String(messageBody.messageOriginAuthor);
                } catch (e2) {
                    messageOriginAuthorJson = null;
                }
            }
        }
    }
    let socketMsg = {
        objectType: 1,
        messageType: data.messageType,
        chartType: data.chartType,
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
            clientMessageId: messageBody.clientMessageId,
            videoUrl: messageBody.fileUrl,
            videoTimeL: '', //视频长度
            videoSize: messageBody.fileSize, //视频大小
            videoSuffix: messageBody.fileSuffix, //视频后缀
            videoImageWidth: messageBody.videoImageWidth,
            videoImageHeight: messageBody.videoImageHeight,
            videoImageUrl: messageBody.videoImageUrl,
            ...(messageOriginAuthorJson != null
                ? { messageOriginAuthor: messageOriginAuthorJson }
                : {}),
        }
    }

    if (data.chartType === 0) {
        socketMsg.friendUserId = data.targetID;
    } else if (data.chartType === 1) {
        socketMsg.groupId = data.targetID;
    }
    return socketMsg;
}

export function fileMsgToSocketMsg(data, isforward = false) { 
    const userInfo = store.get(`state.userInfo`);
    let socketMsg = {
        objectType: 1,
        messageType: data.messageType,
        chartType: data.chartType,
        fileType: data.messageBody.fileType,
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
            ...data.messageBody,
            fileName: data.messageBody.fileName,
        },
    };
    socketMsg.messageBody.fileUrl = data.messageBody.fileUrlCdn;
    if (socketMsg.messageBody.fileUrlCdn) {
        delete socketMsg.messageBody.fileUrlCdn;
    }
    if (data.chartType === 0) {
        socketMsg.friendUserId = data.targetID;
    } else if (data.chartType === 1) {
        //
        if (process.platform !== "darwin") {
            data.messageBody.fileUrl = data.messageBody.fileUrl.replace(/\\/g, "/");
        }
        if (isforward) {
            socketMsg.groupId = data.targetID;
            socketMsg.messageBody.fileName = data.messageBody.fileName;
        } else {

            const typeArray = data.messageBody.fileUrl.split(".");
            const type = typeArray[typeArray.length - 1];
            const newFileName = `${data.messageBody.fileName}+filePath:${data.messageBody.clientMessageId}.${type}`;
            socketMsg.groupId = data.targetID;
            socketMsg.messageBody.fileName = newFileName;
        }
    }

    return socketMsg;


}