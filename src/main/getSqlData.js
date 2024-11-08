import { getChatAllTable } from './SQLite/chatSQLiteManager'
import { getGroupChatAllTable } from './SQLite/groupChatSQLiteManager'
import { getGroupUserFromTable } from './SQLite/groupUserManager'
const getChat = async (event,friendID) => {
  const data = await getChatAllTable(friendID)
  console.log('---data---',data)
  data.forEach(item => {
    if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 25) {
      try {
        const parsedContent = JSON.parse(item.msgContent);
        Object.assign(item, parsedContent);
      } catch (error) {
        console.error('JSON parse error for item:', item, error);
      }
    }
  });
  return data
}

const getGroupChat = async (event,groupID) => {
  const data = await getGroupChatAllTable(groupID)
  data.forEach(item => {
    if (item.msgType !== 0 && item.msgType !== 9) {
      try {
        const parsedContent = JSON.parse(item.msgContent);
        Object.assign(item, parsedContent);
      } catch (error) {
        console.error('JSON parse error for item:', item, error);
      }
    }
  });
	return data
}

const getGroupUserInfo = async (event,userId,groupId) => {
  const data = await getGroupUserFromTable(userId,groupId)
	return data
}

export { getChat,getGroupChat,getGroupUserInfo }
