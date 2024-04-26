import { handleTextMessage } from './textMsg'
import { createChatTable } from '../SQLite/chatSQLiteManager'
import { deleteTable } from '../SQLite/SQLiteUtils'

function handleFirendMessage(unreadList) {
	unreadList.forEach(element => {
		deleteTable('friend_msg_360')
		//创建好友消息表
		createChatTable(element.friendUserId)
		setTimeout(() => {
			element.chartList.forEach(item => {
				switch (
					item.messageType //0  文本消息  1 图片   2 语音  4 红包   5 文件   6 个人名片  13 视频
				) {
					case '0':
						handleTextMessage(item)
						break
					case '1':
						break
					case '2':
						break
					case '4':
						break
					case '5':
						break
					case '6':
						break
					case '13':
						break
					default:
						console.log(`switch default:未处理的消息类型`)
				}
			})
		}, 0)
	})
}
export default handleFirendMessage
