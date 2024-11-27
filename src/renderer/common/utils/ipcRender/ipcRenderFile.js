/*
 * @Author: your name
 * @Date: 2024-11-26 14:44:09
 * @LastEditTime: 2024-11-27 11:07:31
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderFile.js
 */

const { ipcRenderer } = window.electron;

/**
 * 更新文件消息
 *  
 */
export function updateFileChat(data) {
    ipcRenderer.send("updateFileChat", data);
}