import { getChatAllTable } from './SQLite/chatSQLiteManager'
import { getGroupChatAllTable } from './SQLite/groupChatSQLiteManager'
import { getGroupUserFromTable } from './SQLite/groupUserManager'
const getChat = async (event,friendID) => {
  const data = await getChatAllTable(friendID)
	return data
}

const getGroupChat = async (event,groupID) => {
  const data = await getGroupChatAllTable(groupID)
	return data
}

const getGroupUserInfo = async (event,userId,groupId) => {
  const data = await getGroupUserFromTable(userId,groupId)
	return data
}

export { getChat,getGroupChat,getGroupUserInfo }
