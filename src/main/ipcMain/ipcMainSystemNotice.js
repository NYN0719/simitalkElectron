import { updateDataChat, pushDataChat } from "./ipcMainChat";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'
import { notifyRendererSession } from "../handleMessage/session";
import { useAsyncData } from "../http/index";
import { getLocalLanguage } from "../utils/i18n";
import { ipcMain } from "electron";
import FileDownloader from "../file/commonFileSliceDown";
import FileDown from "../file/fileDown.js";
import { sendMsg } from "../socket/index";
import { store } from "../ele-store";
import statistics from "../statistics";
import windowManager from "../utils/windowManager";
import AvatarDownloader from "../utils/avatarDownloader";

getSystemConfig();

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

ipcMain.on("open-system-notice-info", async (event, data) => {
    const window = windowManager.createWindow('SystemNoticeInfo', {
        width: 380,
        height: 500,
        frame: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        focusable: true,
        show: false,
        alwaysOnTop: true,
        fullscreenable: false,
        parent: null,
        titleBarStyle: "hidden",
        titleBarOverlay: process.platform !== "darwin" ? {
            color: "#00000000",
            height: 30
        } : {
            color: "transparent",
        },
        webPreferences: {
            devTools: false,
        }
    }, 'systemNoticeInfo');
})

ipcMain.on("readSystemNotice", async (event, data) => {
    ChatManager.updateChatData(data.clientMsgID, data.sessionID, { isUnread: 0 })
    updateDataChat({
        ...data,
        thirdID: THIRD_ID,
        isUnread: 0,
    });

    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if (locleData && locleData.length > 0) {
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = Math.max(locleDataObj.unreadNum - 1, 0);

        SessionManager.updateSessionByThirdID(THIRD_ID, locleDataObj)
        await notifyRendererSession()
    }

    const localMsg = await ChatManager.getChatDataByClientMsgID(data.clientMsgID, data.thirdID);
    const content = JSON.parse(localMsg.msgContent);
    const locale = getLocalLanguage();
    const localContent = content[locateMap[locale]];
    statistics.push({
        eventName: "push_know", value: {
            msg_id: data.clientMsgID,
            type: localContent.video ? "video" : "image",
            title: localContent.title || "",
            msg_time: localMsg.msgTime,
        }
    })
})

ipcMain.on("readAllSystemNotice", async (event, data) => {
    const msgList = await ChatManager.getUnreadMsgList(THIRD_ID, chatType);
    ChatManager.clearSessionMsgUnreadStatus(THIRD_ID, chatType);

    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if (locleData && locleData.length > 0) {
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = 0;

        await SessionManager.updateSessionByThirdID(THIRD_ID, locleDataObj)
        await notifyRendererSession()
    }
    statistics.push({ eventName: "push_all_know", value: { msg_id_list: msgList.map(item => item.clientMsgID) } })
})

ipcMain.on("systemNoticeDownloadFiles", async (event, data) => {
    const msg = await ChatManager.getChatDataByClientMsgID(data.clientMsgID, data.thirdID);
    let localUrls = [], videoCover = "";
    if (msg && msg.clientMsgID) {
        const msgContent = JSON.parse(msg.msgContent);
        const locale = getLocalLanguage();


        for (let key of Object.keys(locateMap)) {
            const content = msgContent[locateMap[key]];
            let localUrls = [], videoCover = "";
            if (content.images && content.images.length > 0) {
                for (const item of content.images) {
                    const suffix = item.split('.').pop();
                    const index = content.images.indexOf(item);
                    const fileName = `${msg.clientMsgID}-${index}.${suffix}`;
                    const localUrl = await downloadFile(item, fileName);
                    localUrls.push(localUrl);
                }
            }
            if (content.video) {
                const suffix = content.video.split('.').pop();
                const index = 0;
                const fileName = `${msg.clientMsgID}-${index}.${suffix}`;
                const localUrl = await downloadFile(content.video, fileName, "video");
                localUrls.push(localUrl);
            }
            if (content.videoCover) {
                const suffix = content.videoCover.split('.').pop();
                const index = 0;
                const fileName = `${msg.clientMsgID}-${index}.${suffix}`;
                const localUrl = await downloadFile(content.videoCover, fileName);
                videoCover = localUrl;
            }
            content.localUrls = localUrls;
            content.localVideoCover = videoCover;
            msgContent[locateMap[key]] = content;
        }

        msg.msgContent = JSON.stringify(msgContent);
        await ChatManager.updateChatData(msg.clientMsgID, THIRD_ID, { msgContent: msg.msgContent })
        updateDataChat({
            ...msg,
            thirdID: THIRD_ID,
            msgContent: msg.msgContent,
        });

    }
    return {
        success: true,
        localUrls: localUrls,
    }
})

export async function handleSystemNoticeMessage(message) {
    if (!message.message || message.message.length < 0) {
        return;
    }
    const systemConfig = await getSystemConfig()

    for (const item of message.message) {
        await addLocalData(item);
    }
    const unreadNum = await ChatManager.getUnreadCount(THIRD_ID, chatType);
    updateSession(message.message[message.message.length - 1], unreadNum, message.timestamp);
}

async function addLocalData(message) {
    const locale = getLocalLanguage();

    /*
    for(let key of Object.keys(locateMap)){
        const content = message.messageBody[locateMap[key]];
        let localUrls = [],videoCover = "";
        if(content.images && content.images.length > 0){
            for(const item of content.images){
                const suffix = item.split('.').pop();
                const index = content.images.indexOf(item);
                const fileName = `${message.messageId}-${index}.${suffix}`;
                const localUrl = await downloadFile(item, fileName);
                localUrls.push(localUrl);
            }
        }
        if(content.video){
            const suffix = content.video.split('.').pop();
            const index = 0;
            const fileName = `${message.messageId}-${index}.${suffix}`;
            const localUrl = await downloadFile(content.video, fileName,"video");
            localUrls.push(localUrl);
        }
        if(content.videoCover){
            const suffix = content.videoCover.split('.').pop();
            const index = 0;
            const fileName = `${message.messageId}-${index}.${suffix}`;
            const localUrl = await downloadFile(content.videoCover, fileName);
            videoCover = localUrl;
        }
        content.localUrls = localUrls;
        content.localVideoCover = videoCover;
        message.messageBody[locateMap[key]] = content;
    }
    */


    const msgData = {
        clientMsgID: message.messageId,
        sessionID: THIRD_ID,
        serverMsgID: "",
        senderID: 123,
        msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: 100,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
        msgTime: message.timestamp || Date.now(),
        //文本消息内容
        msgContent: JSON.stringify(message.messageBody),
        isUnread: 1,
    }
    await ChatManager.insertChatData({ ...msgData, sessionID: THIRD_ID, chatType: 2 })
    pushDataChat({ msgData, thirdID: THIRD_ID, isSelf: false })
    sendMsg({
        objectType: 3,
        chartType: 2,
        messageId: message.messageId,
    });

}

async function updateSession(message = {}, length = 1, timestamp = Date.now()) {
    const locale = getLocalLanguage();

    const content = {};
    for (let key of Object.keys(locateMap)) {
        content[key] = message.messageBody[locateMap[key]].title;
    }
    const locleData = await SessionManager.getSessionByThirdID(THIRD_ID);
    if (locleData && locleData.length > 0) {
        const locleDataObj = locleData[0];
        locleDataObj.unreadNum = length;
        locleDataObj.sessionContent = JSON.stringify(content);
        locleDataObj.sessionTime = timestamp;

        await SessionManager.updateSessionByThirdID(THIRD_ID, locleDataObj)
        await notifyRendererSession()
        return;
    }
    const sqlData = {
        thirdID: THIRD_ID,
        thirdType: thirdType,
        sessionPic: sessionPic,
        sessionName: sessionName,
        isTop: 0,
        disturbSetting: 0,
        sessionContent: JSON.stringify(content),
        sessionTime: timestamp,
        unreadNum: length,
        show: 0
    }

    try {
        await SessionManager.insertSessionToTable(sqlData)
        await notifyRendererSession()
    } catch (error) {
        console.error('SessionManager.insertSessionToTable error', error)
    }
}

async function getSystemConfig(thirdID, data) {
    const res = await useAsyncData('getSystemNoticeConfig', {})
    if (res.resultCode == 200) {
        const data = JSON.parse(res.content.publicArticlePushInfo);
        sessionName = data.name;
        sessionPic = data.head_url;

        const avatarDownloader = new AvatarDownloader();
        avatarDownloader.push(data.head_url, `user-system`);
        await avatarDownloader.download();

        const config = {};
        Object.keys(locateMap).forEach(key => {
            config[key] = {
                name: data[`name_${locateMap[key]}`] || data.name,
                info: data[`info_${locateMap[key]}`] || data.info,
                head_url: data.head_url,
                iconUrl: data.iconUrl
            }
        })
        //保存config到用户配置文件，key为systemNoticeConfig
        store.set('systemNoticeConfig', config);
        await notifyRendererSession();
    }
    return null;
}

async function downloadFile(src, fileName, type = "image") {

    // msgItem.downloadStatus = 1;
    let res = null;

    try {
        const fileSliceDownloader = new FileDownloader({
            downloadId: Date.now(),
            fileUrl: src,
            fileName,
            isNeedSignature: type === "video",
        })
        await fileSliceDownloader.start();
        res = fileSliceDownloader.getDownloadLocalPath();
        console.log("systemNotice downloadFile success", res);
    } catch (error) {
        console.error("systemNotice downloadFile error", error);
    }
    return res;
}