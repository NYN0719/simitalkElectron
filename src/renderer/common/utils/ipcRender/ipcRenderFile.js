/*
 * @Author: your name
 * @Date: 2024-11-26 14:44:09
 * @LastEditTime: 2024-12-09 17:57:50
 * @LastEditors: guoweikaideMacBook-Pro-2.local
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

export function uploadFile(data) {
    const { id } = data
    ipcRenderer.send(`upload-file-${id}`, data);
}
export function cancleUploadFile(id) {
    ipcRenderer.send(`cancle-upload-file-${id}`);
}


export function uploadProgress(data) {
    const { clientMsgID } = data
    ipcRenderer.on(`upload-progress-${clientMsgID}`, (event, arg) => {
        console.log(`upload-progress-${clientMsgID}`, arg)
    })
}

