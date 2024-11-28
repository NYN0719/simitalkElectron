/*
 * @Author: your name
 * @Date: 2024-11-20 16:40:45
 * @LastEditTime: 2024-11-28 10:06:45
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderChat.js
 */

const { ipcRenderer } = window.electron;


/**
 * 
 * @returns 获取聊天记录 promise 
 */
export function getChat(data) {
    return ipcRenderer.invoke("getChat", data)
}
