import { getSessionTable } from './SQLite/sessionSQLiteManager'
const getSessionData = async () => {
  const data = await getSessionTable()
	return data
}

export { getSessionData }
