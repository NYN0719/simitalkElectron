/*
 * @Author: your name
 * @Date: 2024-11-12 11:16:39
 * @LastEditTime: 2024-11-27 17:12:26
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/groupUserManage.js
 */

import { useAsyncData } from '@/api'
import { setOrUpdateGroupUser } from "@/common/utils/ipcRender/ipcRenderGroupUser"

export const getGroupInfoAll = async ({ userId, groupId, noNikeNameArray }) => {
    const reData = {
        userId: userId,
        groupId: groupId,
        orderName: 4
    }
    const result = await useAsyncData('groupGetGroupUserByOrder', reData)
    console.log('----result', result)
    if (noNikeNameArray) {
        for (let r = 0; r < noNikeNameArray.length; r++) {
            for (let i = 0; i < result.content.data.length; i++) {
                if (noNikeNameArray[r].senderID == result.content.data[i].userId) {
                    noNikeNameArray[r].avatar = result.content.data[i].userHeadUrl
                    noNikeNameArray[r].nickName = result.content.data[i].userMarkName || result.content.data[i].userNick
                    const sendData = {
                        groupId: groupId,
                        userId: result.content.data[i].userId,
                        userHeadUrl: result.content.data[i].userHeadUrl,
                        userMarkName: result.content.data[i].userMarkName,
                        userNick: result.content.data[i].userNick,
                        userGroupNick: result.content.data[i].userGroupNick,
                        userGroupHead: result.content.data[i].userGroupHead,
                        isFriend: result.content.data[i].isFriend
                    }
                    // ipcRenderer.send('setOrUpdateGroupUser', sendData)
                    // setOrUpdateGroupUser(sendData)
                }
            }
        }
        return noNikeNameArray
    } else {
        let data = []
        for (let i = 0; i < result.content.data.length; i++) {
            const sendData = {
                groupId: groupId,
                userId: result.content.data[i].userId,
                userHeadUrl: result.content.data[i].userHeadUrl,
                userMarkName: result.content.data[i].userMarkName,
                userNick: result.content.data[i].userNick,
                userGroupNick: result.content.data[i].userGroupNick,
                userGroupHead: result.content.data[i].userGroupHead,
                isFriend: result.content.data[i].isFriend
            }
            data.push(sendData)
        }
        return data
    }


}

export const getGroupUserInfo = async (userID, groupID) => {

}
