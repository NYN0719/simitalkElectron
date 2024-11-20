/*
 * @Author: your name
 * @Date: 2024-11-20 16:13:33
 * @LastEditTime: 2024-11-20 18:03:20
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender.js
 */
// 群聊相关的ipcRenderer
const { ipcRenderer } = window.electron;

/*
 *   异步设置或更新群用户表中的某个人信息
*/
export const setOrUpdateGroupUser = async (sendData) => {
    ipcRenderer.send('setOrUpdateGroupUser', sendData)
}

/*
 *   异步更新群用户表中的某个人信息
*/

export const upateGroupUser = async (sendData) => {
    ipcRenderer.send('upateGroupUser', sendData)
}