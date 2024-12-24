/*
 * @Author: your name
 * @Date: 2024-12-23 18:21:46
 * @LastEditTime: 2024-12-24 10:52:33
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/utils/index.js
 */
import { getChatFromTable } from "../SQLite/chatSQLiteManager"
import { getGroupChatFromTable } from "../SQLite/groupChatSQLiteManager"
export async function getDataFromTable({ thirdID, thirdType, id }) {
    let data = null;
    if (thirdType === 0) {
        data = await getChatFromTable(thirdID, id)
    } else if (thirdType === 1) {
        data = await getGroupChatFromTable(thirdID, id)
    }
    try {
        const { msgContent } = data
        const msgContentParse = JSON.parse(msgContent)
        data = { ...data, ...msgContentParse }
    } catch (error) {

    }
    return data
}