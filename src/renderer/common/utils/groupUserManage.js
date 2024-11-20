/*
 * @Author: your name
 * @Date: 2024-11-12 11:16:39
 * @LastEditTime: 2024-11-20 18:31:00
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/groupUserManage.js
 */

const { ipcRenderer } = window.electron
import { useAsyncData } from '@/api'
import { setOrUpdateGroupUser } from "@/common/utils/ipcRender/ipcRenderGroupUser"

export const setGroupUserInfo = async (userID, groupID, noNikeNameArray) => {
    const reData = {
        userId: userID,
        groupId: groupID,
        orderName: 4
    }
    const groupGetGroupUserByOrderObj = await useAsyncData('groupGetGroupUserByOrder', reData)
    for (let r = 0; r < noNikeNameArray.length; r++) {
        for (let i = 0; i < groupGetGroupUserByOrderObj.content.data.length; i++) {
            if (noNikeNameArray[r].senderID == groupGetGroupUserByOrderObj.content.data[i].userId) {
                noNikeNameArray[r].avatar = groupGetGroupUserByOrderObj.content.data[i].userHeadUrl
                noNikeNameArray[r].nickName = groupGetGroupUserByOrderObj.content.data[i].userMarkName || groupGetGroupUserByOrderObj.content.data[i].userNick
                const sendData = {
                    groupId: groupID,
                    userId: groupGetGroupUserByOrderObj.content.data[i].userId,
                    userHeadUrl: groupGetGroupUserByOrderObj.content.data[i].userHeadUrl,
                    userMarkName: groupGetGroupUserByOrderObj.content.data[i].userMarkName,
                    userNick: groupGetGroupUserByOrderObj.content.data[i].userNick,
                    userGroupNick: groupGetGroupUserByOrderObj.content.data[i].userGroupNick,
                    userGroupHead: groupGetGroupUserByOrderObj.content.data[i].userGroupHead,
                    isFriend: groupGetGroupUserByOrderObj.content.data[i].isFriend
                }
                // ipcRenderer.send('setOrUpdateGroupUser', sendData)
                setOrUpdateGroupUser(sendData)
            }
        }
    }

}

export const getGroupUserInfo = async (userID, groupID) => {

}
