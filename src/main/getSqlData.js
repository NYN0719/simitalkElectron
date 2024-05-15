import { getChatAllTable } from './SQLite/chatSQLiteManager'
import { getGroupChatAllTable } from './SQLite/groupChatSQLiteManager'
const getChat = async (event,friendID) => {
  const data = await getChatAllTable(friendID)
	return data
}

const getGroupChat = async (event,groupID) => {
  const data = await getGroupChatAllTable(groupID)
	return data
}

export { getChat,getGroupChat }
