/*
 * @Author: your name
 * @Date: 2024-11-12 11:16:39
 * @LastEditTime: 2024-11-13 10:36:38
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/groupUserManage.js
 */

const { ipcRenderer } = window.electron
import { useAsyncData } from '@/api'
export const setGroupUserInfo = async (userID, groupID, noNikeNameArray) => {
    const reData = {
        userId: userID,
        groupId: groupID,
        orderName: 4
    }
    const groupGetGroupUserByOrderObj = await useAsyncData('groupGetGroupUserByOrder', reData)
    for (let r = 0; i < noNikeNameArray.length; r++) {
        for (let i = 0; i < groupGetGroupUserByOrderObj.content.data.length; i++) {
            if (noNikeNameArray[r].userId == groupGetGroupUserByOrderObj.content.data[i].userId) {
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
                ipcRenderer.send('setGroupUser', sendData)
            }
        }
    }

}

export const getGroupUserInfo = async (userID, groupID) => {

}
