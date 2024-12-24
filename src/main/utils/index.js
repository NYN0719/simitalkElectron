/*
 * @Author: your name
 * @Date: 2024-12-23 18:21:46
 * @LastEditTime: 2024-12-24 10:32:01
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/utils/index.js
 */
import { getChatFromTable } from "../SQLite/chatSQLiteManager"
import { getGroupChatFromTable } from "../SQLite/groupChatSQLiteManager"
export async function getDataFromTable({ thirdID, thirdType, id }) {
    console.log('thirdID', thirdID)
    console.log('thirdType', thirdType)
    console.log('id', id)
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
    console.log('---getDataFromTable---', data)
    return data
}