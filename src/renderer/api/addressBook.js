/*
 * @Author: your name
 * @Date: 2024-11-20 10:49:42
 * @LastEditTime: 2024-11-20 11:42:51
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/api/addressBook.js
 */
import { useAsyncData } from '@/api'
import { useChatStore } from '@/store/pinia'
import { getUserInfo } from '@/store'
import { setState, setStateSync } from '@/store'

/**
 * @description: 获取好友请求
 * @param {*}
 * @return {*}
 */
export async function getFriendReq() {
    console.log('getFriendReq:获取好友请求')
    const chatStore = useChatStore();
    const userInfo = await getUserInfo()
    const reData = {
        userId: userInfo.id,
    }
    try {
        const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
        if (userFriendReqListObj.resultCode == '200') {
            const reqStateOneElements = userFriendReqListObj.content.data.filter(element => element.reqState === 0);
            chatStore.setFriendRequestNum(reqStateOneElements.length)
        }
    } catch (error) {
        console.error('getFriendReq:获取好友请求失败', error)
    }
}
/**
 * @description: 获取好友列表同步到store, 
 * @param isSync 是否是同步方法 ,默认是非同步
 * @return {*}
 */

export async function getFriendList({ isSync = false }) {
    const userInfo = await getUserInfo()
    const reData = {
        userId: userInfo.id,
    }
    const userFiendListObj = await useAsyncData('userFiendList', reData)
    if (isSync) {
        await ipcRenderer.invoke('syncCreateFriendTables', userFiendListObj?.content.data)
    } else {
        ipcRenderer.send('createFriendTables', userFiendListObj?.content.data)
    }
}