/*
 * @Author: your name
 * @Date: 2024-11-20 16:40:45
 * @LastEditTime: 2025-01-03 17:56:28
 * @LastEditors: guoweikaideMacBook-Pro-2.local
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





export function getHistoryChat(data, timeout = 300) { // 默认超时时间为500毫秒
    return new Promise((resolve, reject) => {
        // 先调用 invoke
        ipcRenderer.invoke("getHistoryChat", data)
            .then(() => {
                // 监听结果
                const listener = (event, result) => {
                    // 处理结果并解析 Promise
                    resolve(result);
                    // 移除事件监听器
                    ipcRenderer.removeListener('getHistoryChatResult', listener);
                };
                // 添加事件监听器
                ipcRenderer.on('getHistoryChatResult', listener);

                // 设置超时处理
                const timeoutId = setTimeout(() => {
                    // 移除事件监听器
                    ipcRenderer.removeListener('getHistoryChatResult', listener);
                    // 触发超时
                    reject(new Error('Request timed out'));
                }, timeout);

                // 在成功接收到结果后清除超时
                const originalResolve = resolve;
                resolve = (result) => {
                    clearTimeout(timeoutId); // 清除超时
                    originalResolve(result); // 调用原始的 resolve
                };
            })
            .catch((error) => {
                // 处理 invoke 的错误
                reject(error);
            });
    });
}

export function getAllHistoryChat(data) {
    return new Promise((resolve, reject) => {
        const listener = (event, result) => {
            // 移除事件监听器
            ipcRenderer.removeListener("getAllHistoryChatResult", listener);
            resolve();
        };

        // 添加事件监听器
        ipcRenderer.on("getAllHistoryChatResult", listener);

        // 你可以在这里添加错误处理逻辑，例如超时或其他条件
        // 例如，如果在一定时间内没有收到响应，可以调用 reject
    });
}


ipcRenderer.on('reloadCurrentChatRoomData',async (event, data) => {
    const chatStore = useChatStore();
    //获取当前会话
    const nowSession = chatStore.nowSession
    console.log("当前会话",nowSession)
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
ipcRenderer.on('pushDataChat', (event, data) => {
    console.log('pushDataChat')
    const chatStore = useChatStore();
    chatStore.pushDataChat({ ...data, isSelf: true })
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







