/*
 * @Author: your name
 * @Date: 2024-11-20 16:22:10
 * @LastEditTime: 2024-11-20 16:55:36
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender/ipcRenderGroup.js
 */
/*
 * @Author: your name
 * @Date: 2024-11-20 16:13:33
 * @LastEditTime: 2024-11-20 16:15:55
 * @LastEditors: localhost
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