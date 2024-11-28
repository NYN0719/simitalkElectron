/*
 * @Author: your name
 * @Date: 2024-11-20 16:40:56
 * @LastEditTime: 2024-11-28 10:03:39
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderGroupChat.js
 */
const { ipcRenderer } = window.electron;
/**
 * 
 * @returns 获取聊天记录 promise 
 */
export function getGroupChat(data) {
    return ipcRenderer.invoke("getGroupChat", data)
}