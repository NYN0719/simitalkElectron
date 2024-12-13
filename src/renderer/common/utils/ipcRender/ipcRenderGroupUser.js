/*
 * @Author: your name
 * @Date: 2024-11-20 16:13:33
 * @LastEditTime: 2024-12-13 14:06:13
 * @LastEditors: localhost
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
 *   异步更新群用户表中的某个人信息
*/

export const upateGroupUser = async (sendData) => {
    ipcRenderer.send('upateGroupUser', sendData)
}


ipcRenderer.on('getGroupUserAll', async (event, args) => {
    console.log('getGroupUserAll', args)
    const data = await getGroupInfoAll(args)
    console.log('data', data)
    ipcRenderer.send('getGroupUserAllResult', data)
})


export const getGroupUserByGroupId = async (groupId) => {
    return ipcRenderer.invoke('getGroupUserByGroupId', groupId)
}