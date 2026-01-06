import { ipcMain, app, systemPreferences, powerMonitor, BrowserWindow } from 'electron';
import windowManager from '../utils/windowManager';
import { getState } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import { genMsgData } from '../handleMessage/msgDataFactory';
import ChatManager from '../SQLite/chatManager.ts';
import FriendManager from '../SQLite/friendManager.ts';
import { updateDataChat, pushDataChat } from "./ipcMainChat";
import moment from 'moment';
import { getI18nMainPath } from "../utils/i18n";
import { setSession } from '../handleMessage/session';
import { myWindow } from '../index.js';
import { useAsyncData } from "../http/index";
import { delay } from "../utils.js";

/**
 * callState
 * 1:自己邀请通话
 * 2:对方接听
 * 3:对方拒接
 * 4:对方占线
 * 5:自己取消
 * 6:超时对方未接听
 * 7:通话中断
 * 8:接听后对方挂断
 * 9:接听后自己挂断
 * 10: 其它端接听通话
 * 11：已在其它设备拒绝
 */

app.allowRendererProcessReuse = false;
let voiceCall = null;

// 监听预览请求
ipcMain.on('voice-call-start', async (event, data) => {
    const isFriend = await checkIsFriend(data.thirdID);
    if (!isFriend) {
        myWindow.webContents.send('global-message', getI18nMainPath("utils.notFriend"));
        return;
    }
    if (voiceCall) {
        myWindow.webContents.send('global-message', getI18nMainPath("utils.onCall"));
        return;
    };

    const { userInfo } = getState();
    const { thirdID } = data;

    const channel = `${import.meta.env.VITE_ENVIRMENT_NAME === "development" ? `simiTest` : `simi`}${userInfo.id}-${thirdID}`;

    const isOnline = await isOnlineTest(userInfo.id, channel);
    if (!isOnline) {
        myWindow.webContents.send('global-message', getI18nMainPath("utils.noNetwork"));
        return;
    }
    try {
        await systemPreferences.askForMediaAccess('microphone')
    } catch (e) {
        console.error('请求权限错误', e);
    }

    voiceCall = new VoiceCall();
    voiceCall.isSelf = true;
    voiceCall.currentUser = userInfo;
    voiceCall.channel = channel;
    voiceCall.thirdID = thirdID;
    voiceCall.messageId = messageIdGenerator();
    // voiceCall.sendMessage({
    //     state: 1,
    //     time: 0,
    // });
    // voiceCall.addLocalData({"callState":1,"callTime":0,"channelName":channel});
    voiceCall.openVoiceWindow();

    // 启动60秒超时计时器
    voiceCall.startTimeoutTimer();
});

ipcMain.on('voice-call-stop', async (event, data) => {
    console.log('voice-call-stop', data);
    if (!voiceCall) {
        const senderWindow = BrowserWindow.fromWebContents(event.sender);
        senderWindow.destroy();
        return;
    }
    try {
        if (voiceCall.originMessage) {
            let msg = voiceCall.originMessage;
            setTimeout(async () => {
                const result = await setSession(msg, 1, true);
                if (result.type == 1) {
                    console.log("voice: voice-call-stop setSession success");
                } else {
                    console.log("voice: voice-call-stop setSession failed");
                }
            }, 200);
        }
        // 清除超时计时器
        voiceCall.clearTimeoutTimer();

        if (!data.isAccept) {
            voiceCall.updateLocalData({ callState: voiceCall.isSelf ? 5 : 3, callTime: 0 });;
            voiceCall.sendMessage({
                state: voiceCall.isSelf ? 5 : 3,
                time: 0,
                isNew: false
            });
            const senderWindow = BrowserWindow.fromWebContents(event.sender);
            senderWindow.destroy();
            // voiceCall.window.destroy();

            return;
        }
        if ((data.time && data.time > 0) || data.forceSendMsg) {
            voiceCall.updateLocalData({ callState: data.state || 8, callTime: data.time });
            voiceCall.sendMessage({
                state: data.state || 8,
                time: data.time,
                isNew: false
            });
        }
    } catch (e) {
        console.error('voice-call-stop error', e);
    }
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    senderWindow.destroy();
})

ipcMain.on('voice-call-accept', async (event, data) => {
    if (!voiceCall) return;

    // 清除超时计时器
    voiceCall.clearTimeoutTimer();

    voiceCall.sendMessage({
        state: 2,
        time: 0,
        isNew: false
    });
    voiceCall.isOnCall = true;
});

ipcMain.on('voice-call-status', async (event, data) => {
    if (data.isOnCall && voiceCall) {
        voiceCall.isOnCall = data.isOnCall;
    }
})

ipcMain.on('voice-call-init-callId', async (event, data) => {
    if (!voiceCall) return;
    console.log("voice: voice-call-init-callId", data.callId);
    voiceCall.callId = data.callId;
    voiceCall.sendMessage({
        state: 1,
        time: 0,
    });
})

/**
 * 自己正在通话中(其它端)
 */
ipcMain.on('voice-call-on-call', async (event, data) => {
    if (!voiceCall) return;
    // voiceCall.isOnCall = data.isOnCall;
    // const content = JSON.stringify({ "callState": 4, "callTime": 0, "channelName": voiceCall.channel });
    // const msgData = {
    //     clientMsgID: voiceCall.messageId,
    //     serverMsgID: "",
    //     senderID: voiceCall.thirdID,
    //     msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    //     msgType: 131,
    //     msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
    //     msgTime: Date.now(),
    //     //文本消息内容
    //     msgContent: content
    // };
    // await ChatManager.insertChatData({ ...msgData, sessionID: voiceCall.thirdID, chatType: 0 })
    // pushDataChat({ msgData, thirdID: voiceCall.thirdID, isSelf: false })
    // await setSession(message,1,true);
    voiceCall.clearTimeoutTimer();
    voiceCall.window.destroy();
})

ipcMain.on('voice-call-busy', async (event, data) => {
    if (!voiceCall) return;
    console.log("voice: voice-call-busy", data);
    const { userInfo } = getState();
    const content = JSON.stringify({ "callState": 4, "callTime": 0, "channelName": voiceCall.channel });
    const socketMsg = {
        sendUserId: userInfo.id,
        clientTableId: userInfo.id,
        friendUserId: voiceCall.thirdID,
        messageType: 131,
        messageBody: {
            recordID: voiceCall.messageId,
            friendId: voiceCall.thirdID,
            callData: content,
            msgTime: Date.now(),
            messageId: voiceCall.messageId,
            channelName: voiceCall.channel,
            isNew: true,
            messageDatetime: moment(Date.now()).format('YYYY-MM-DD HH:mm:ss'),
        },
        chartType: 0,
        objectType: '1',
    }
    sendMsg(socketMsg);



    const msgData = {
        clientMsgID: voiceCall.messageId,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: 131,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
        msgTime: Date.now(),
        //文本消息内容
        msgContent: content
    };
    await ChatManager.insertChatData({ ...msgData, sessionID: voiceCall.thirdID, chatType: 0 })
    pushDataChat({ msgData, thirdID: voiceCall.thirdID, isSelf: false })
    // await setSession(message,1,true);
    voiceCall.clearTimeoutTimer();
    voiceCall.window.destroy();
})

powerMonitor.on('suspend', () => {
    if (voiceCall) {
        voiceCall.clearTimeoutTimer();
        voiceCall.window.destroy();
    }
});

let offlineTimeout;
export async function handleOfflineMessage(message) {
    console.log("voice:handleOfflineMessage", message);
    clearTimeout(offlineTimeout);
    const { userInfo } = getState();
    let offlineCall = new VoiceCall();

    offlineCall.isSelf = message.messageBody.channelName.split("-")[0].includes(userInfo.id);
    offlineCall.currentUser = userInfo;
    offlineCall.channel = message.messageBody.channelName;
    offlineCall.thirdID = message.clientTableId;
    offlineCall.messageId = message.messageBody.recordID;
    offlineCall.callId = message.messageBody.callId;

    console.log("process ", message)

    let callData = {};
    try {
        callData = JSON.parse(message.messageBody.callData);
    } catch (e) {
        console.error('Error parsing call offline data:', e);
    }

    const oldData = await ChatManager.getChatDataByClientMsgID(message.messageBody.recordID);
    if (oldData && oldData.msgContent) {
        const d = JSON.parse(oldData.msgContent);
        if (d.callState && d.callState > callData.callState) {
            // 旧数据的通话状态大于新数据的通话状态，忽略新数据
            console.log('offline old voice status skip', callData.callState, d.callState);
            return;
        }
    }

    if (callData.callState == 1) {
        return;
        // const isSelf = message.messageBody.channelName.split("-")[0].includes(userInfo.id);
        // if (isSelf || voiceCall) {
        //     return;
        // }
        // offlineCall.openVoiceWindow();
        // voiceCall = offlineCall;
    } else if (callData.callState >= 2) {

        // offlineCall.originMessage = message;
        await offlineCall.updateLocalData({ ...callData, msgTime: message.messageBody.msgTime });
        offlineCall.window && offlineCall.window.destroy();
        offlineCall = null
    }
}

export async function handleVoiceCallMessage(message) {
    console.log('Handling voice call message:', message);
    sendMsg({
        objectType: 3,
        chartType: 0,
        messageId: message.messageBody.messageId,
    });
    let callData = {};
    const { userInfo } = getState();

    try {
        callData = JSON.parse(message.messageBody.callData);
    } catch (e) {
        console.error('Error parsing call data:', e);
    }


    const oldData = await ChatManager.getChatDataByClientMsgID(message.messageBody.recordID);
    if (oldData && oldData.msgContent) {
        const d = JSON.parse(oldData.msgContent);
        if (d.callState && d.callState >= callData.callState) {
            // 旧数据的通话状态大于新数据的通话状态，忽略新数据
            console.log('old voice status skip', callData.callState, d.callState);
            return;
        }
    }

    switch (callData.callState) {
        case 1:
            if (message.sendUserId === userInfo.id) {
                return;
            };
            if (voiceCall) {
                const { userInfo } = getState();
                const content = JSON.stringify({ "callState": 4, "callTime": 0, "channelName": message.messageBody.channelName });
                const socketMsg = {
                    sendUserId: userInfo.id,
                    clientTableId: userInfo.id,
                    friendUserId: message.sendUserId,
                    messageType: 131,
                    messageBody: {
                        recordID: message.messageBody.recordID,
                        friendId: message.sendUserId,
                        callData: content,
                        msgTime: Date.now(),
                        messageId: message.messageBody.recordID,
                        channelName: message.messageBody.channelName,
                        isNew: true,
                        messageDatetime: moment(Date.now()).format('YYYY-MM-DD HH:mm:ss'),
                    },
                    chartType: 0,
                    objectType: '1',
                }
                sendMsg(socketMsg);



                const msgData = {
                    clientMsgID: message.messageBody.recordID,
                    serverMsgID: "",
                    senderID: message.sendUserId,
                    msgBelong: 1, //谁发送的   0 自己  1 朋友  2 提醒消息
                    msgType: 131,
                    msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
                    msgTime: Date.now(),
                    //文本消息内容
                    msgContent: content
                };
                await ChatManager.insertChatData({ ...msgData, sessionID: message.sendUserId, chatType: 0 })
                pushDataChat({ msgData, thirdID: message.sendUserId, isSelf: false })
                await setSession(message, 1, true);
                return;
            }

            const prefix = import.meta.env.VITE_ENVIRMENT_NAME === "development" ? `simiTest` : `simi`;
            const isSelfMsg = message.messageBody.channelName.split("-")[0].replace(prefix, '') == userInfo.id;
            if (isSelfMsg) {
                return;
            }

            try {
                await systemPreferences.askForMediaAccess('microphone')
            } catch (e) {
                console.error('请求权限错误', e);
            }

            voiceCall = new VoiceCall();
            voiceCall.isSelf = false;
            voiceCall.currentUser = userInfo;
            voiceCall.channel = message.messageBody.channelName;
            voiceCall.thirdID = message.sendUserId || message.clientTableId;
            voiceCall.messageId = message.messageBody.recordID;
            voiceCall.callId = message.messageBody.callId;
            console.log("voice: before open", message.messageBody);
            // voiceCall.sendMessage();
            // voiceCall.addLocalData(callData);
            voiceCall.openVoiceWindow();
            voiceCall.startTimeoutTimer({ isSendMsg: false });
            voiceCall.originMessage = message;

            break;
        case 2:
            // 对方接听,不采取操作，清除超时计时器
            if (voiceCall) {
                voiceCall.clearTimeoutTimer();
                // voiceCall.updateLocalData(callData);
                voiceCall.isOnCall = true;
            }
            break;

        case 4:
            await delay(2000);
            const isSelf = message.messageBody.channelName.split("-")[0].includes(userInfo.id);
            const thirdID = message.clientTableId;
            const msgData = {
                clientMsgID: message.messageBody.recordID,
                serverMsgID: "",
                senderID: isSelf ? userInfo.id : message.clientTableId,
                msgBelong: isSelf ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
                msgType: 131,
                msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
                msgTime: Date.now(),
                //文本消息内容
                msgContent: message.messageBody.callData
            };
            await ChatManager.insertChatData({ ...msgData, sessionID: thirdID, chatType: 0 })
            pushDataChat({ msgData, thirdID: message.clientTableId, isSelf: false })
            if (isSelf) {
                await setSession(message, 0, true);
            } else {
                await setSession(message, 1, true);
            }
            if (voiceCall && (voiceCall.thirdID === thirdID || voiceCall.thirdID === message.sendUserId)) {
                voiceCall.clearTimeoutTimer();
                voiceCall.window && voiceCall.window.destroy();
                voiceCall = null;
            }

            // if(voiceCall && voiceCall.isOnCall && voiceCall.thirdID === message.clientTableId) {
            break;
        // }

        case 5:
            if (voiceCall && voiceCall.thirdID != message.sendUserId) {
                break;
            }
        case 3:
        case 6:
        case 7:
        case 8:
        case 9:
        case 10:
        case 11:
            if (voiceCall) {
                if (voiceCall.thirdID == message.sendUserId || callData.callState == 11 || callData.callState == 10) {
                    voiceCall.clearTimeoutTimer();
                    voiceCall.updateLocalData(callData);
                    voiceCall.window && voiceCall.window.destroy();
                    voiceCall = null;
                }

            } else {
                // 兼容同步移动端消息
                voiceCall = new VoiceCall();
                voiceCall.isSelf = message.messageBody.channelName.split("-")[0].includes(userInfo.id);
                voiceCall.currentUser = userInfo;
                voiceCall.channel = message.messageBody.channelName;
                voiceCall.thirdID = message.clientTableId;
                voiceCall.messageId = message.messageBody.recordID;
                await voiceCall.updateLocalData(callData);
                voiceCall = null;
            }
            if (message.messageBody.channelName.split("-")[0].includes(userInfo.id)) {
                await setSession(message, 0, true);
                // console.log("self message");
            } else {
                await setSession(message,1,true);
            }


            break;
    }
}


class VoiceCall {
    // 是否自己发起
    isSelf = false;
    currentUser = null;
    thirdID = "";
    channel = "";
    previewWindowOptions = {}
    messageId = "";
    window = null;
    timeoutTimer = null; // 超时计时器
    isOnCall = false; //是否正在通话中
    callId = "";

    constructor() {
        this.previewWindowOptions = {
            width: 360,
            height: 640,
            x: myWindow.getBounds().x + 400,
            y: myWindow.getBounds().y + 100,
            backgroundColor: '#f7f7f7',
            frame: true,
            autoHideMenuBar: true,
            alwaysOnTop: true,
            titleBarStyle: "hidden",
            titleBarOverlay: process.platform !== "darwin" ? {
                color: "#00000000",
                height: 30
            } : {
                color: "transparent",
            },

        };


    }
    async openVoiceWindow() {
        const friendInfo = await FriendManager.getFriendByUserId(this.thirdID);
        this.window = windowManager.createWindow(
            'voice-call', // 窗口唯一标识名
            this.previewWindowOptions,
            'voiceCall', // 路由路径
            {
                friendName: friendInfo.markName || friendInfo.userName,
                thirdID: this.thirdID,
                channel: this.channel,
                isSelf: this.isSelf,
                userId: this.currentUser.id,
                callId: this.callId,
            }
        );
        this.window.on('closed', () => {
            this.clearTimeoutTimer();
            voiceCall = null;
        })
    }

    // 启动60秒超时计时器
    startTimeoutTimer({ isSendMsg = true } = {}) {
        console.log('debug: startTimeoutTimer', this.callId);
        this.clearTimeoutTimer(); // 清除之前的计时器

        this.timeoutTimer = setTimeout(() => {
            console.log('debug: 通话超时，自动挂断', this.callId);

            // 更新本地数据状态为超时未接听
            this.updateLocalData({
                callState: 6, // 超时对方未接听
                callTime: 0
            });

            if (isSendMsg) {
                // 发送超时消息
                this.sendMessage({
                    state: 6,
                    time: 0,
                    isNew: false
                });
            }

            // 关闭窗口
            if (this.window && !this.window.isDestroyed()) {
                this.window.destroy();
            }

            // 清理资源
            voiceCall = null;
        }, 60000); // 60秒超时
    }

    // 清除超时计时器
    clearTimeoutTimer() {
        if (this.timeoutTimer) {
            clearTimeout(this.timeoutTimer);
            this.timeoutTimer = null;
        }
    }

    sendMessage({ state, time, isNew = true }) {
        const socketMsg = {
            sendUserId: this.currentUser.id,
            clientTableId: this.thirdID,
            friendUserId: this.thirdID,
            messageType: 131,
            messageBody: {
                recordID: this.messageId,
                friendId: this.thirdID,
                callData: JSON.stringify({ "callState": state, "callTime": time || 0, "channelName": this.channel }),
                msgTime: Date.now(),
                messageId: this.messageId,
                channelName: this.channel,
                isNew: true,
                messageDatetime: moment(Date.now()).format('YYYY-MM-DD HH:mm:ss'),
                callId: this.callId,
            },
            chartType: 0,
            objectType: '1',
        }
        if (this.isSelf && state == 1) {
            this.originMessage = socketMsg;
        }
        sendMsg(socketMsg);
    }

    async addLocalData(content = {}) {
        const msgData = {
            clientMsgID: this.messageId,
            serverMsgID: "",
            senderID: this.isSelf ? this.currentUser.id : this.thirdID,
            msgBelong: this.isSelf ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
            msgType: 131,
            msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
            msgTime: Date.now(),
            //文本消息内容
            msgContent: JSON.stringify(content),
        };
        await ChatManager.insertChatData({ ...msgData, sessionID: this.thirdID, chatType: 0 })
        pushDataChat({ msgData, thirdID: this.thirdID, isSelf: this.isSelf })
    }

    async updateLocalData(content = {}) {
        const msgData = {
            clientMsgID: this.messageId,
            serverMsgID: "",
            senderID: this.isSelf ? this.currentUser.id : this.thirdID,
            msgBelong: this.isSelf ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
            msgType: 131,
            msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
            msgTime: content.msgTime || Date.now(),
            //文本消息内容
            msgContent: JSON.stringify(content),
        };
        await ChatManager.insertChatData({ ...msgData, sessionID: this.thirdID, chatType: 0, isUnread: this.isSelf ? 0 : 1 })
        pushDataChat({ msgData, thirdID: this.thirdID, isSelf: this.isSelf })
        // const newData = await ChatManager.getChatDataByClientMsgID(this.messageId);
        // updateDataChat({
        //     thirdID: this.thirdID,
        //     ...msgData
        // })
    }
}


function messageIdGenerator() {
    return 'xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx'.replace(/[xy]/g, c => {
        let r = (Math.random() * 16) | 0,
            v = c == 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
    })
}

async function isOnlineTest(id, channel) {
    const res = await useAsyncData("voiceToken", {
        uid: id,
        channelName: channel,
        role: 1,
    })
    return !!res;
}

async function checkIsFriend(thirdID) {
    const { userInfo } = getState();
    const res = await useAsyncData("isFriend", {
        userId: userInfo.id,
        friendUserId: thirdID,
    })
    return res.resultCode == 0;
}