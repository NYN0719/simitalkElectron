/*
 * @Author: your name
 * @Date: 2024-12-23 18:21:46
 * @LastEditTime: 2024-12-25 12:51:34
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/utils/index.js
 */
import { getChatByclientMsgIDFromTable } from "../SQLite/chatSQLiteManager"
import { getGroupChatByClientMsgIDFromTable } from "../SQLite/groupChatSQLiteManager"
import ChatManager from "../sqlManager/chatManager"
export async function getDataFromTable({ thirdID, thirdType, id }) {
    let data = null;
    // if (thirdType === 0) {
    //     data = await getChatByclientMsgIDFromTable(thirdID, id)
    // } else if (thirdType === 1) {
    //     data = await getGroupChatByClientMsgIDFromTable(thirdID, id)
    // }
    data = await ChatManager.getChatDataByClientMsgID({sessionID:thirdID,chatType:thirdType,clientMsgID:id})
    // console.log(111,data)
    try {
        const { msgContent } = data
        const msgContentParse = JSON.parse(msgContent)
        data = { ...data, ...msgContentParse }
    } catch (error) {

    }
    return data
}

export function debounce(func, delay) {
    let timerId
    return function (...args) {
      // 每次调用防抖函数时，先清除之前的定时器
      clearTimeout(timerId)
      // 创建一个新的定时器，在指定的延迟时间后执行传入的函数
      timerId = setTimeout(() => {
        func.apply(this, args)
      }, delay)
    }
  }