/*
 * @Author: your name
 * @Date: 2024-11-20 16:40:45
 * @LastEditTime: 2025-02-13 16:24:20
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderChat.js
 */
import { getState } from "@/store/index";
import { getFriendListAndGroupList,getGroupList } from "../init";
//聊天室相关 ipc

const { ipcRenderer } = window.electron;
import { useChatStore } from "@/store/pinia";
import {MESSAGE_TYPE} from '../../../constants/index';

/**
 * 
 * @returns 获取单聊聊天记录 promise 
 */
export function getChat(data) {
    return ipcRenderer.invoke("getChat", data)
}

export function getSystemNotice(data) {
    return ipcRenderer.invoke("getSystemNotice", data)
}

/**
 * 
 * @returns 获取群聊聊天记录 promise 
 */
export function getGroupChat(data) {
    // console.log('通信',Date.now())
    return ipcRenderer.invoke("getGroupChat", data)
}

export function getUnReadInfo(data){
    return ipcRenderer.invoke("getUnReadInfo",data);
}

export function getSingleChatById(data) {
    return ipcRenderer.invoke("getSingleChatById", data);
}


// 异步插入或者更新聊天室消息
export function updateFileToChatOrGroup(data) {
    // const sendData = {
    //     messageType: data.messageType,
    //     chartType: data.chartType,
    //     targetID: data.targetID,
    //     messageBody: {
    //         ...data.messageBody,
    //     },
    // };
    ipcRenderer.send("updateFileToChatOrGroup",data );
}
// 同步插入或者更新聊天室消息
export function insertChatSync(data) {
    ipcRenderer.invoke("insertChatSync", data);
}

// 更新聊天室消息到数据表
export function updateChatMsgToTable(data) {
    ipcRenderer.send("updateChatMsgToTable", data);
}

export function getHistoryChat(data, timeout = 300) { // 默认超时时间为300毫秒
    return new Promise((resolve, reject) => {
        let listener = null;
        let timeoutId = null;
        
        // 创建一个清理函数，确保在所有情况下都会移除监听器和清除超时
        const cleanup = () => {
            if (listener) {
                ipcRenderer.removeListener('getHistoryChatResult', listener);
                listener = null;
            }
            if (timeoutId) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
        };
        
        // 创建监听器
        listener = (event, result) => {
            cleanup();
            resolve(result);
        };
        
        // 添加事件监听器
        ipcRenderer.on('getHistoryChatResult', listener);
        
        // 设置超时处理
        timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error('Request timed out'));
        }, timeout);
        
        // 调用invoke
        ipcRenderer.invoke("getHistoryChat", data)
            .catch((error) => {
                cleanup();
                reject(error);
            });
    });
}

export function getInitHistoryChat(data) {
    return new Promise((resolve, reject) => {
        resolve()
        // 发送获取最近消息的请求
        ipcRenderer.send('getRecentHistoryChat', { limit: 50 });
        console.log('加载最近的历史消息50条')
        // 在后台继续加载剩余消息
        setTimeout(() => {
            ipcRenderer.send('getRemainingHistoryChat');
            console.log('加载剩余的历史消息')
        }, 1000);
    });
}


ipcRenderer.on('reloadCurrentChatRoomData',async (event, data) => {
    const chatStore = useChatStore();
    //获取当前会话
    const nowSession = chatStore.nowSession
    if(nowSession && nowSession.thirdID){
        chatStore.getChaList({ thirdID: nowSession.thirdID ,isFirst:true});
    }
})

ipcRenderer.on("renderChatPage", async (event, data) => {
    const chatStore = useChatStore();
    chatStore.getChaList({ thirdID: data.targetID });
});



ipcRenderer.on('clearDataChat', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.clearChatList({ thirdID: data.targetID })

})
//添加聊天室消息
ipcRenderer.on('pushDataChat', async (event, data) => {
    const chatStore = useChatStore();
    // chatStore.pushDataChat({ ...data, isSelf: true })
    // console.log('pushDataChat', data)
    
    // 先添加消息（群聊确认通过的消息）到聊天列表
    chatStore.pushDataChat(data);
    console.log(data);
    if(data.msgData.senderID === chatStore.userInfo.id && data.msgData.msgType === MESSAGE_TYPE.GROUPTRANSFER){
        chatStore.hideGroupInviteBanner(data.thirdID);
    }
    
    if(data.msgData.msgType === MESSAGE_TYPE.EXITGROUP ||
         data.msgData.msgType === MESSAGE_TYPE.ADDGROUP ||
          data.msgData.msgType === MESSAGE_TYPE.INFORMEXITGROUP){
        chatStore.setCheckSessionStatusId(data.thirdID);
        setTimeout(()=>{
            chatStore.setCheckSessionStatusId(null);
        },100)
        // 退群 添加群 主动退群，更新群信息
        if(chatStore.nowSession.thirdID == data.thirdID){
            await getGroupList();
            const nowGroup = await window.api.getGroupByGroupId(data.thirdID)
            chatStore.setNowGroup(nowGroup);
        }
    }
    // 只有当消息是自己发送并且目标会话是当前正在查看的会话时，才刷新并滚动到底部
    // 如果是转发产生的本地插入（isForwarding）也不触发滚动
        if (data.isSelf) {
            // 如果当前处于转发期间，或该消息标记为转发产生，则不要自动滚动到底部
            if (!data.isForwarding && !chatStore.suppressForwardAutoScroll) {
                chatStore.getNowSessionLatestChatList(data);
            }
            return;
        }
    if(!chatStore.chatListIsScrolledToBottom){
        // console.log("chatStore.unreadInfo.unreadNewMsgCount",chatStore.unreadInfo.unreadNewMsgCount)
        if(data.thirdID == chatStore.nowSession.thirdID && chatStore.nowSession.thirdType != 2){
            ipcRenderer.send('clearSessionMsgUnreadStatus', { thirdID: chatStore.nowSession.thirdID, thirdType: chatStore.nowSession.thirdType })
            if(data.msgData.senderID != chatStore.userInfo.id){
                chatStore.updateUnreadInfo({
                    unreadNewMsg: chatStore.unreadInfo.unreadNewMsg || data.msgData.clientMsgID,
                    unreadNewMsgCount: (chatStore.unreadInfo.unreadNewMsgCount || 0) + 1,
                })
            }

        }
        
        return;
    }
    if(data.thirdID !== chatStore.nowSession.thirdID) return;
    chatStore.getChaList({ 
        thirdID: chatStore.nowSession.thirdID, 
        isFirst: false, 
        isScrollToBottom: true,
        // beforeOrAfter:"after",
        //-1000兼容无数据的情况
        // msgTime: chatStore.chatList[chatStore.chatList.length-1]?chatStore.chatList[chatStore.chatList.length-1].msgTime:Date.now()-10000,
        latest:true
    })
})
// 更新聊天室消息
ipcRenderer.on('updateDataChat', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.updateDataChat(data)
})

//删除聊天室消息
ipcRenderer.on('deleteDataChat', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.deleteDataChat(data)
})

// 更新群用户信息
ipcRenderer.on("updateGroupUserInfo",(event, {thirdID,groupUserList})=>{
    const chatStore = useChatStore();
    if(chatStore.nowSession.thirdID != thirdID) return;
    if(!groupUserList || groupUserList.length ===0) return;
    const list = chatStore.chatList.map(item=>{
        const user = groupUserList.find(u=> u.userId === item.senderID);
        if(user){
            item.userName = user.userName;
            item.isDeputyGroupMaster = user.isDeputyGroupMaster?1:0;
            item.isGroupMaster = user.isGroupMaster?1:0;
            item.avatar = user.userHeadUrl;
            item.userNick = user.userNick;
        }
        return item;
    })
    chatStore.updateChatList(list);
})

ipcRenderer.on("system-resume", () => {
    const chatStore = useChatStore();
    try {
        if (chatStore.nowSession && chatStore.nowSession.thirdID) {
            chatStore.getChaList({ thirdID: chatStore.nowSession.thirdID, isFirst: true });
        }
    } catch (e) {
        console.error('system-resume handler error', e);
    }
})
