import { ipcMain, app } from 'electron';
import windowManager from '../utils/windowManager';
import { getState } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import { genMsgData } from '../handleMessage/msgDataFactory';
import ChatManager from '../SQLite/chatManager.ts';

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
 */

app.allowRendererProcessReuse = false;
let voiceCall = null;

// 监听预览请求
ipcMain.on('start-voice-call', async (event, data) => {
    const { userInfo } = getState();
    const { thirdID } = data;

    const channel = `${userInfo.id}-${thirdID}`

    voiceCall = new VoiceCall();
    voiceCall.isSelf = true;
    voiceCall.currentUser = userInfo;
    voiceCall.channel = channel;
    voiceCall.thirdID = thirdID;
    voiceCall.messageId = messageIdGenerator();
    voiceCall.sendMessage();
    voiceCall.addLocalData();
    voiceCall.openVoiceWindow()
});

export function handleVoiceCallMessage(message) {
    console.log('Handling voice call message:', message);
    let callData = {};
    try {
        callData = JSON.parse(message.messageBody.callData);
    } catch (e) {
        console.error('Error parsing call data:', e);
    }

    voiceCall = new VoiceCall();
    voiceCall.isSelf = false;
    voiceCall.currentUser = userInfo;
    voiceCall.channel = message.messageBody.channelName;
    voiceCall.thirdID = message.sendUserId;
    voiceCall.messageId = message.messageBody.messageId;
    // voiceCall.sendMessage();
    voiceCall.addLocalData();
    voiceCall.openVoiceWindow()
}


class VoiceCall {
    // 是否自己发起
    isSelf = false;
    currentUser = null;
    thirdID = "";
    channel = "";
    previewWindowOptions = {}
    messageId = "";
    constructor() {
        this.previewWindowOptions = {
            width: 1000 || 360,
            height: 640,
            backgroundColor: '#f7f7f7',
            frame: true,
            autoHideMenuBar: true,
            titleBarStyle: 'hidden',
            titleBarOverlay: {
                color: 'transparent'
            }

        };
    }
    openVoiceWindow(data) {
        windowManager.createWindow(
            'voice-call', // 窗口唯一标识名
            this.previewWindowOptions,
            'voiceCall', // 路由路径
            {
                thirdID: this.thirdID,
                channel: this.channel,
                isSelf: this.isSelf
            }
        );
    }

    sendMessage() {
        const socketMsg = {
            sendUserId: this.currentUser.id,
            clientTableId: this.thirdID,
            messageType: 131,
            messageBody: {
                friendId: this.thirdID,
                callData: JSON.stringify({ "callState": 1, "callTime": 0, "channelName": this.channel }),
                msgTime: Date.now(),
                messageId: this.messageId,
                channelName: this.channel,
                isNew: true,
            },
            chartType: 0,
            objectType: '1',
        }
        sendMsg(socketMsg);
    }

    addLocalData() {
        const msgData = {
            clientMsgID: this.messageId,
            serverMsgID: "",
            senderID: this.isSelf ? this.currentUser.id : this.thirdID,
            msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
            msgType: 131,
            msgState: 2, //消息状态  0原生  1  发送中  2 成功 3 失败
            msgTime: Date.now(),
            //文本消息内容
            msgContent: "语音通话",
        };
        ChatManager.insertChatData({ ...msgData, sessionID: this.thirdID, chatType: 0 })
    }
}


function messageIdGenerator() {
    return 'xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx'.replace(/[xy]/g, c => {
        let r = (Math.random() * 16) | 0,
            v = c == 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
    })
}
