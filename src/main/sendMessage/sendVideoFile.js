/*
 * @Author: your name
 * @Date: 2025-01-06 14:32:52
 * @LastEditTime: 2025-01-07 15:30:14
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendVideoFile.js
 */
import { store } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import {
    updateChatToTable,
    insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager";
import {
    updateGroupChatToTable,
    insertOrReplaceGruopChatToTable,
} from "../SQLite/groupChatSQLiteManager";
import { updateSessionToTable } from "../handleMessage/session";
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'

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

export async function insertVideoFileChat(data) {
    const { messageType, chartType } = data;
    const userInfo = store.get(`state.userInfo`);
    const msgContent = messageBodyToMsgContent(data.messageBody);
    const msgTime = new Date().getTime();
    let msgData = {
        clientMsgID: data.messageBody.clientMessageId,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: messageType, //消息类型
        msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime,
        msgContent,
    }
    if (chartType === 0) {

    }

}