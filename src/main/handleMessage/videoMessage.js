import { insertChatToTable, insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable, insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import FileDownloader from '../file/fileDown'
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'
import path from 'path'
import { getImageWidthAndHeight } from '../utils/ffmpegUtils'

export function downloadVideoImage(msgItem, msgData) {
	// 检查 videoImageUrl 是否存在且有效
	if (!msgItem.messageBody.videoImageUrl) {
		console.log('视频缩略图URL不存在，跳过下载');
		return Promise.resolve({ success: false, message: '视频缩略图URL不存在' });
	}

	try {
		const parsedUrl = new URL(msgItem.messageBody.videoImageUrl);
		const fileNameWithExt = path.basename(parsedUrl.pathname);
		const fileSliceDownloader = new FileDownloader({ fileName: `${fileNameWithExt}`, fileUrl: msgItem.messageBody.videoImageUrl })
		return fileSliceDownloader.downloadFile().then(async(res) => {
			const msgContentString = msgData.msgContent
			const msgContent = JSON.parse(msgContentString)

			msgContent.videoImageLocalUrl = res
			const { width, height } = await getImageWidthAndHeight(res)
			msgContent.videoImageWidth = width
			msgContent.videoImageHeight = height
			msgData.msgContent = JSON.stringify(msgContent)
			
			if (msgItem.chartType === 0) {
				updateDataChat({ thirdID: msgItem.clientTableId, clientMsgID: msgItem.messageBody.clientMessageId, msgContent: msgData.msgContent })
				
				insertOrReplaceChatToTable(msgItem.clientTableId, msgData).then(() => {
					console.log('私聊视频缩略图下载成功，已更新数据库');
				}).catch((error) => {
					console.error('imageMsg downloadImage insertOrReplaceChatToTable error', error)
				})
			} else if (msgItem.chartType === 1) {
				updateDataChat({ thirdID: msgItem.groupId, clientMsgID: msgItem.messageBody.clientMessageId, msgContent: msgData.msgContent })
				insertOrReplaceGroupChatToTable(msgItem.groupId, msgData).then(() => {
					console.log('群聊视频缩略图下载成功，已更新数据库');
				}).catch((error) => {
					console.error('imageMsg downloadImage insertOrReplaceGroupChatToTable error', error)
				})
			}
			return { success: true, localUrl: res };
		}).catch((error) => {
			console.log('imageMsg downloadImage fileSliceDownloader error', error)
			return { success: false, error: error };
		})
	} catch (error) {
		console.error(`无效的视频缩略图URL: ${msgItem.messageBody.videoImageUrl}`, error);
		return Promise.resolve({ success: false, error: error.message });
	}
}

function downloadImage(msgItem, msgData) {
	return downloadVideoImage(msgItem, msgData);
}

async function handleVideoMessage(msgItem, isHistory) {
	const global = await getState()
	const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);


	// 下载图片
	if (msgItem.chartType === 0) {
		//chartType=0 私聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: msgItem.isSelf?global.userInfo.id:senderID,
			msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,
			msgContent: JSON.stringify({
				fileURL: msgItem.messageBody.videoUrl,
				fileName: Date.now() + '_video',
				fileSize: msgItem.messageBody.videoSize,
				fileType: 5,
				fileSuffix: msgItem.messageBody.videoSuffix,
				filePayPrice: '',
				filePayCurrency: '',
				//0
				fileState: 0,
				fileIsPay: 0,
				videoImageUrl: msgItem.messageBody.videoImageUrl,
				videoImageLocalUrl: '',
				//进度
				percentage: 0,
				localUrl: '',
			})
		}
		//插入好友消息
		try {
			await insertChatToTable(msgItem.clientTableId, msgData)
			//入库成功 渲染页面
			if (!isHistory) {
				pushDataChat({
					thirdID: msgItem.clientTableId,
					thirdType: msgItem.chartType,
					msgData,
					fromServer:true
				})
			}

		} catch (error) {
			console.error('handleVideoMessage insertChatToTable error', error)
		}
		callback()
		// 异步下载封面图，不阻塞消息插入
		downloadImage(msgItem, { ...msgData }).catch(error => {
			console.error('私聊视频封面图下载失败:', error);
		});
	} else if (msgItem.chartType === 1) {
		//chartType=1 群聊
		const msgData = {
			clientMsgID: msgItem.messageBody.clientMessageId,
			serverMsgID: msgItem.messageBody.messageId,
			senderID: senderID,
			msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
			msgType: msgItem.messageType,
			msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
			msgTime: msgItem.msgTime,

			msgContent: JSON.stringify({
				fileURL: msgItem.messageBody.videoUrl,
				videoImageUrl: msgItem.messageBody.videoImageUrl,
				fileName: Date.now() + '_video',
				fileSize: msgItem.messageBody.videoSize,
				fileType: 5,
				fileSuffix: msgItem.messageBody.videoSuffix,
				filePayPrice: '',
				filePayCurrency: '',
				fileState: 0,
				fileIsPay: 0,
				//进度
				percentage: 0,
				vidoeLocalUrl: '',
			}),
			callIdList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		}
		try {
			await insertGroupChatToTable(msgItem.groupId, msgData)
			//入库成功 渲染页面
			if (!isHistory) {
				pushDataChat({
					thirdID: msgItem.groupId,
					thirdType: msgItem.chartType,
					msgData,
					fromServer:true
				})
			}

		} catch (error) {
			console.error('handleVideoMessage insertGroupChatToTable', error)
		}
		callback()
		// 异步下载封面图，不阻塞消息插入
		downloadImage(msgItem, { ...msgData }).catch(error => {
			console.error('群聊视频封面图下载失败:', error);
		});
	}

	function callback() {
		const reData = {
			objectType: 3,
			chartType: msgItem.chartType,
			messageId: msgItem.messageBody.messageId,
		}
		handleReadCallback(reData)
	}
}

export { handleVideoMessage }
