/*
 * @Author: your name
 * @Date: 2024-11-20 10:49:42
 * @LastEditTime: 2024-11-20 11:09:24
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/api/addressBook.js
 */
import { useAsyncData } from '@/api'
import { useChatStore } from '@/store/pinia'
import { getUserInfo } from '@/store'

/**
 * @description: 获取好友列表
 * @param {*}
 * @return {*}
 */
export async function getFriendReq() {
    const chatStore = useChatStore();
    const userInfo = await getUserInfo()
    const reData = {
        userId: userInfo.id,
    }
    const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
    if (userFriendReqListObj.resultCode == '200') {
        const reqStateOneElements = userFriendReqListObj.content.data.filter(element => element.reqState === 0);
        chatStore.setFriendRequestNum(reqStateOneElements.length)
    }
}