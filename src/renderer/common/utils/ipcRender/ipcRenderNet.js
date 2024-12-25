/*
 * @Author: your name
 * @Date: 2024-12-25 14:38:41
 * @LastEditTime: 2024-12-25 14:39:34
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderNet.js
 */
const { ipcRenderer } = window.electron;


export const changeNetStatas = (status) => {
    ipcRenderer.send('network-status', status);
}