/*
 * @Author: your name
 * @Date: 2024-11-26 17:25:19
 * @LastEditTime: 2024-11-27 11:06:57
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderImg.js
 */

const { ipcRenderer } = window.electron;
/**
 * 异步插入图片消息
 * @param {*} data 
 */
export async function insertImageChat(data) {
    const sendData = {
        messageType: data.messageType,
        chartType: data.chartType,
        targetID: data.targetID,
        messageBody: {
            ...data.messageBody,
        },
    };
    await ipcRenderer.invoke("insertImageChat", sendData);
}
/**
 * 更新图片消息
 *  
 */
export function updateImageChat(data) {
    ipcRenderer.send("updateImageChat", data);
}