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
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";

/*
 *   异步设置或更新群用户表中的所有个人信息
*/
export const setOrUpdateGroupUserAll = async (data) => {
    ipcRenderer.send('setOrUpdateGroupUserAll', data)
}


ipcRenderer.on('getGroupUserAll', async (event, args) => {
    const data = await getGroupInfoAll(args)
    ipcRenderer.send('getGroupUserAllResult', data)
})


export const replaceGroupUsers = async (data) => {
    ipcRenderer.send('replaceGroupUsers', data)
}

export const syncReplaceGroupUsers = async (groupId) => {
    const userInfo = await getUserInfo();
    const res = await useAsyncData("getGroupInfo", {
      groupId: groupId,
      userId: userInfo.id,
    });
    if (res && res.resultCode == 200) {
        return await ipcRenderer.invoke('syncReplaceGroupUsers', {
            groupId: groupId,
            groupInfo: res.content.groupInfo,
        })
    }
}
