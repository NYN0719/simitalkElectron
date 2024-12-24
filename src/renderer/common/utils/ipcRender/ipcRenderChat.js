/*
 * @Author: your name
 * @Date: 2024-11-20 16:40:45
 * @LastEditTime: 2024-12-24 17:44:46
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderChat.js
 */

//聊天室相关 ipc

const { ipcRenderer } = window.electron;
import { useChatStore } from "@/store/pinia";



/**
 * 
 * @returns 获取单聊聊天记录 promise 
 */
export function getChat(data) {
    return ipcRenderer.invoke("getChat", data)
}

/**
 * 
 * @returns 获取群聊聊天记录 promise 
 */
export function getGroupChat(data) {
    return ipcRenderer.invoke("getGroupChat", data)
}



// 异步插入或者更新聊天室消息
export function insertChat(data) {
    const sendData = {
        messageType: data.messageType,
        chartType: data.chartType,
        targetID: data.targetID,
        messageBody: {
            ...data.messageBody,
        },
    };
    ipcRenderer.send("insertChat", sendData);
}
// 同步插入或者更新聊天室消息
export function insertChatSync(data) {
    ipcRenderer.invoke("insertChatSync", data);
}


ipcRenderer.on("renderChatPage", async (event, data) => {
    const chatStore = useChatStore();
    chatStore.setChatList({ thirdID: data.targetID });
});


ipcRenderer.on('clearDataChat', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.clearChatList({ thirdID: data.targetID })

})

ipcRenderer.on('pushDataChat', (event, data) => {
    const chatStore = useChatStore();
    chatStore.pushDataChat({ ...data })
})

ipcRenderer.on('pushDataChatSelf', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.pushDataChat({ ...data, isSelf: true })
})
ipcRenderer.on('pushDataChatOther', (event, data) => {
    const chatStore = useChatStore();
    chatStore.pushDataChat({ ...data, isSelf: true })
})

ipcRenderer.on('updateDataChat', async (event, data) => {
    const chatStore = useChatStore();
    chatStore.updateDataChat(data)
})

ipcRenderer.on('updateDataChatSelf', async (event, data) => {
    const chatStore = useChatStore();
    console.log('updateDataChatSelf', data)
    chatStore.updateDataChat(data)
})



