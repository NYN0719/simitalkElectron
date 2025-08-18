import { ipcMain, app } from 'electron';
import windowManager from '../utils/windowManager';
import { getState } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import { genMsgData } from '../handleMessage/msgDataFactory';
import ChatManager from '../SQLite/chatManager.ts';
import FriendManager from '../SQLite/friendManager.ts';
import { updateDataChat, pushDataChat } from "./ipcMainChat";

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
 */

app.allowRendererProcessReuse = false;
let voiceCall = null;

// 监听预览请求
ipcMain.on('voice-call-start', async (event, data) => {
    const { userInfo } = getState();
    const { thirdID } = data;

    const channel = `${userInfo.id}-${thirdID}`
    console.log(data);

    voiceCall = new VoiceCall();
    voiceCall.isSelf = true;
    voiceCall.currentUser = userInfo;
    voiceCall.channel = channel;
    voiceCall.thirdID = thirdID;
    voiceCall.messageId = messageIdGenerator();
    voiceCall.sendMessage({
        state:1,
        time:0,
    });
    voiceCall.addLocalData();
    voiceCall.openVoiceWindow()
});

ipcMain.on('voice-call-stop', async (event, data) => {
    console.log(data);
    if (!voiceCall) return;
    if (!data.isAccept) {
        voiceCall.updateLocalData(voiceCall.isSelf ? '取消通话' : '已拒绝通话');
        voiceCall.sendMessage({
            state: voiceCall.isSelf ? 5 : 3,
            time: 0,
            isNew: false
        });
        voiceCall.window.close();
        return;
    }
    if (data.time && data.time > 0) {
        voiceCall.updateLocalData(`通话时长：${formatTime(data.time)}`);
        voiceCall.sendMessage({
            state: 7,
            time: 0,
            isNew: false
        });
    }
    voiceCall.window.close();
})

ipcMain.on('voice-call-accept', async (event, data) => {
    voiceCall.sendMessage({
        state: 2,
        time: 0,
        isNew: false
    });
});

export function handleVoiceCallMessage(message) {
    console.log('Handling voice call message:', message);
    let callData = {};
    const { userInfo } = getState();

    try {
        callData = JSON.parse(message.messageBody.callData);
    } catch (e) {
        console.error('Error parsing call data:', e);
    }

    switch (callData.callState) {
        case 1:
            if(voiceCall){
                voiceCall.sendMessage({
                    state: 4,
                    time: 0,
                    isNew: false
                });
                return;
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
            break;
        case 2:
            // 对方接听,不采取操作

            // 自己接听
            if(message.sendUserId === userInfo.id) {
                voiceCall.updateLocalData('已在移动端接听');
                voiceCall.window.close();
                voiceCall = null;
            }
            
            break;
        case 3:
            voiceCall.updateLocalData('已拒绝通话');
            voiceCall.window.close();
            voiceCall = null;
            break;
        case 4:
            voiceCall.updateLocalData(voiceCall.isSelf ? '对方占线' : '通话中');
            voiceCall.window.close();
            voiceCall = null;
            break;
        case 5:
            voiceCall.updateLocalData(voiceCall.isSelf ? '取消通话' : '通话已结束');
            voiceCall.window.close();
            voiceCall = null;
            break;
        case 6:
            voiceCall.updateLocalData(voiceCall.isSelf ? '超时未接听' : '通话已结束');
            voiceCall.window.close();
            voiceCall = null;
            break;
        case 7:
            // 什么时候会触发
            voiceCall.updateLocalData(voiceCall.isSelf ? '通话中断' : '通话已结束');
            voiceCall.window.close();
            voiceCall = null;
            break;
        case 8:
            voiceCall.updateLocalData(`通话时长：${formatTime(callData.time)}`);
            voiceCall.window.close();
            voiceCall = null;   
            break;
        case 9:
            // 什么时候会触发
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
            }
        );
        this.window.on('close',()=>{
            voiceCall = null;
        })
    }

    sendMessage({state,time,isNew=true}) {
        const socketMsg = {
            sendUserId: this.currentUser.id,
            clientTableId: this.thirdID,
            friendUserId: this.thirdID,
            messageType: 131,
            messageBody: {
                friendId: this.thirdID,
                callData: JSON.stringify({ "callState": state, "callTime": time || 0, "channelName": this.channel }),
                msgTime: Date.now(),
                messageId: this.messageId,
                channelName: this.channel,
                isNew: true,
            },
            chartType: 0,
            objectType: '1',
        }
        console.log('send voice msg',socketMsg)
        sendMsg(socketMsg);
    }

    async addLocalData() {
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
        await ChatManager.insertChatData({ ...msgData, sessionID: this.thirdID, chatType: 0 })
        pushDataChat({ msgData, thirdID: this.thirdID, isSelf: this.isSelf })
    }

    async updateLocalData(content="") {
        await ChatManager.updateChatData(this.messageId, {
            msgContent: content
        })
        const newData = await ChatManager.getChatDataByClientMsgID(this.messageId);
        updateDataChat({
            thirdID: this.thirdID,
            ...newData
        })
    }

    async playSound(){
        const resource = path.join(app.getPath("userData"), "resources/sounds/ringTone.mp3");
        this.window.webContents.send('play-sound', {
            soundPath: resource
        })
    }

}


function messageIdGenerator() {
    return 'xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx'.replace(/[xy]/g, c => {
        let r = (Math.random() * 16) | 0,
            v = c == 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
    })
}

function formatTime(time) {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
