/*
 * @Author: your name
 * @Date: 2024-11-26 14:44:09
 * @LastEditTime: 2024-12-03 18:28:33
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


/**
 * 
 * 在渲染进程中发送上传文件
 *
 **/

export function uploadFile(id) {
    ipcRenderer.send(`upload-file-${id}`);
}
export function cancleUploadFile(id) {
    ipcRenderer.send(`cancle-upload-file-${id}`);
}