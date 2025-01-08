/*
 * @Author: your name
 * @Date: 2025-01-08 15:38:21
 * @LastEditTime: 2025-01-08 15:42:05
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/SQLite/chatAndGroupLiteManager.js
 */

import {
  updateChatToTable,
  insertOrReplaceChatToTable,
} from "./SQLite/chatSQLiteManager";
import {
  updateGroupChatToTable,
  insertOrReplaceGruopChatToTable,
} from "../SQLite/groupChatSQLiteManager";

export async function updateDataToChatOrGroup(data) {
  const { thirdType, thirdID, ...other } = data
  if (thirdType === 0) {
    await updateChatToTable(thirdID, { ...other })
    updateDataChat({
      thirdID: data.thirdID,
      ...other,
    })
  } else if (thirdType === 1) {
    await updateGroupChatToTable(thirdID, { ...other })
    updateDataChat({
      thirdID: data.thirdID,
      ...other
    })
  }
}


export async function insertOrReplaceDataToChatOrGroup(data) {
  const { thirdType, thirdID, ...other } = data
  if (thirdType === 0) {
    await insertOrReplaceChatToTable(thirdID, { ...other })
    updateDataChat({
      thirdID: data.thirdID,
      ...other,
    })
  } else if (thirdType === 1) {
    await insertOrReplaceGruopChatToTable(thirdID, { ...other })
    updateDataChat({
      thirdID: data.thirdID,
      ...other,
    })
  }

}