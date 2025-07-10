/*
 * @Author: your name
 * @Date: 2024-11-20 16:13:33
 * @LastEditTime: 2025-01-15 17:48:54
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/ipcRender.js
 */
// 群聊相关的ipcRenderer
const { ipcRenderer } = window.electron;
import { getGroupInfoAll } from "@/common/utils/groupUserManage";


/*
 *   异步设置或更新群用户表中的某个人信息
*/
export const setOrUpdateGroupUser = async (sendData) => {
    ipcRenderer.send('setOrUpdateGroupUser', sendData)
}


/*
 *   异步设置或更新群用户表中的所有个人信息
*/
export const setOrUpdateGroupUserAll = async (data) => {
    ipcRenderer.send('setOrUpdateGroupUserAll', data)
}

/*
 *   异步更新群用户表中的某个人信息
*/

export const upateGroupUser = async (sendData) => {
    ipcRenderer.send('upateGroupUser', sendData)
}


ipcRenderer.on('getGroupUserAll', async (event, args) => {
    const data = await getGroupInfoAll(args)
    ipcRenderer.send('getGroupUserAllResult', data)
})


export const getGroupUserByGroupId = async (groupId) => {
    return ipcRenderer.invoke('getGroupUserByGroupId', groupId)
}

export const replaceGroupUsers = async (data) => {
    ipcRenderer.send('replaceGroupUsers', data)
}