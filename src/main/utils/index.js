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
export async function getDataFromTable({ thirdID, thirdType, id }) {
    let data = null;
    if (thirdType === 0) {
        data = await getChatByclientMsgIDFromTable(thirdID, id)
    } else if (thirdType === 1) {
        data = await getGroupChatByClientMsgIDFromTable(thirdID, id)
    }
    try {
        const { msgContent } = data
        const msgContentParse = JSON.parse(msgContent)
        data = { ...data, ...msgContentParse }
    } catch (error) {

    }
    return data
}