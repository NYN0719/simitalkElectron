import { updateDataChat, pushDataChat } from "./ipcMainChat";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'
import { notifyRendererSession } from "../handleMessage/session";
import { useAsyncData } from "../http/index";
import { getLocalLanguage } from "../utils/i18n";
import { ipcMain } from "electron";
import FileDownloader from "../file/fileDown";

const THIRD_ID = "system";
let sessionName = "系统通知";
let sessionPic = "defultImg.png";
const thirdType = 2;
const chatType = 2;
const locateMap = {
    "zh_CN": "zh_cn",
    "en_US": "english",
    "zh_TW": "zh_hk",
    "ru": "ru",
}

ipcMain.on("readSystemNotice", async(event, data) => {
    ChatManager.updateChatData(data.clientMsgID, data.sessionID, { isUnread: 0 })
    updateDataChat({
        ...data,
        thirdID: THIRD_ID,
        isUnread: 0,
    });

    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if(locleData && locleData.length > 0){
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = Math.max(locleDataObj.unreadNum - 1, 0);
        
        SessionManager.updateSessionByThirdID(THIRD_ID,locleDataObj)
        await notifyRendererSession()
    }
})

ipcMain.on("readAllSystemNotice", async(event, data) => {
    ChatManager.clearSessionMsgUnreadStatus( THIRD_ID, chatType);

    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if(locleData && locleData.length > 0){
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = 0;
        
        SessionManager.updateSessionByThirdID(THIRD_ID,locleDataObj)
        await notifyRendererSession()
    }
})

export async function handleSystemNoticeMessage(message) {
    if(!message.message || message.message.length < 0) {
        return;
    }
    const systemConfig = await getSystemConfig()
    
    for(const item of message.message){
        await addLocalData(item);
    }
    updateSession(message.message[message.message.length - 1],message.message.length);
}

async function addLocalData(message) {
    const locale = getLocalLanguage();
    
    const content = message.messageBody[locateMap[locale]];
    const localUrls = [];
    if(content.images && content.images.length > 0){
        for(const item of content.images){
            const suffix = item.split('.').pop();
            const index = content.images.indexOf(item);
            const fileName = `${message.messageId}-${index}.${suffix}`;
            const localUrl = await downloadFile(item,fileName);
            localUrls.push(localUrl);
        }
    }
    if(content.video){
        const suffix = content.video.split('.').pop();
        const index = 0;
        const fileName = `${message.messageId}-${index}.${suffix}`;
        const localUrl = await downloadFile(content.video,fileName);
        localUrls.push(localUrl);
    }
    message.messageBody[locateMap[locale]].localUrls = localUrls;

    const msgData = {
        clientMsgID: message.messageId,
        serverMsgID: "",
        senderID: 123,
        msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: 100,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
        msgTime: Date.now(),
        //文本消息内容
        msgContent: JSON.stringify(message.messageBody),
        isUnread: 1,
    }
    await ChatManager.insertChatData({ ...msgData, sessionID: THIRD_ID, chatType: 2 })
    pushDataChat({ msgData, thirdID: THIRD_ID, isSelf: false })
    
}

async function updateSession(message = {},length = 1) {
    const locale = getLocalLanguage();
    
    const title = message.messageBody[locateMap[locale]].title;
    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if(locleData && locleData.length > 0){
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = locleDataObj.unreadNum + length;
        locleDataObj.sessionContent = title;
        
        SessionManager.updateSessionByThirdID(THIRD_ID,locleDataObj)
        await notifyRendererSession()
        return;
    }
    const sqlData = {
        thirdID: THIRD_ID,
        thirdType: thirdType,
        sessionPic: sessionPic,
        sessionName: sessionName,
        isTop:0,
        disturbSetting:0,
        sessionContent: title,
        sessionTime: Date.now(),
        unreadNum: length,
        show: 0
    }
    
    try {
        SessionManager.insertSessionToTable(sqlData)
        await notifyRendererSession()
    } catch (error) {
        console.error('SessionManager.insertSessionToTable error', error)
    }
}

async function getSystemConfig(thirdID,data) {
    const res = await useAsyncData('getSystemNoticeConfig',{})
    if(res.resultCode == 200){
        const data = JSON.parse(res.content.publicArticlePushInfo);
        sessionName = data.name;
        sessionPic = data.head_url;
    }
}

async function downloadFile(src,fileName){
    const fileSliceDownloader = new FileDownloader({
        fileName: fileName,
        fileUrl: src,
    });
    // msgItem.downloadStatus = 1;
    let res = null;
    
    try {
        res = await fileSliceDownloader.downloadOpenFile();
        console.log("systemNotice downloadFile success", res);
    } catch (error) {
        console.error("systemNotice downloadFile error", error);
    }
    return res;
}