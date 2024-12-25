/*
 * @Author: your name
 * @Date: 2024-11-26 14:44:09
 * @LastEditTime: 2024-12-25 13:27:12
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderFile.js
 */

const { ipcRenderer } = window.electron;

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

