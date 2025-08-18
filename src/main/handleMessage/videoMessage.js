import { handleReadCallback } from '../socket/readCallback'
import FileDownloader from '../file/fileDown'
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'
import path from 'path'
import { getImageWidthAndHeight } from '../utils/ffmpegUtils'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
export async function downloadVideoImage(msgItem, msgData) {
	// 检查 videoImageUrl 是否存在且有效
	if (!msgItem.messageBody.videoImageUrl) {
		console.log('视频缩略图URL不存在，跳过下载');
		return Promise.resolve({ success: false, message: '视频缩略图URL不存在' });
	}

	try {
		const parsedUrl = new URL(msgItem.messageBody.videoImageUrl);
		const fileNameWithExt = path.basename(parsedUrl.pathname);
		const fileSliceDownloader = new FileDownloader({ fileName: `${fileNameWithExt}`, fileUrl: msgItem.messageBody.videoImageUrl })
		const msgContentString = msgData.msgContent
		const msgContent = JSON.parse(msgContentString)
		msgContent.videoImageDownloadStatus = 0
		const res = await fileSliceDownloader.downloadFile()
		msgContent.videoImageLocalUrl = res
		msgContent.videoImageDownloadStatus = 1

		const { width, height } = await getImageWidthAndHeight(res)
		msgContent.videoImageWidth = width
		msgContent.videoImageHeight = height
		msgData.msgContent = JSON.stringify(msgContent)
		return { success: true, localUrl: res };
		
	} catch (error) {
		console.error(`无效的视频缩略图URL: ${msgItem.messageBody.videoImageUrl}`, error);
		return Promise.resolve({ success: false, error: error.message });
	} finally {
		const thirdID = msgItem.chartType === 0?msgItem.clientTableId:msgItem.groupId
		updateDataChat({ thirdID: thirdID, clientMsgID: msgItem.messageBody.clientMessageId, msgContent: msgData.msgContent })
		await ChatManager.updateChatData(msgItem.messageBody.clientMessageId, thirdID, {msgContent:msgData.msgContent})
		console.log('视频缩略图下载成功，已更新数据库')
	}
}

function downloadImage(msgItem, msgData) {
	return downloadVideoImage(msgItem, msgData);
}

async function handleVideoMessage(msgItem, isHistory) {
	const msgData = Object.assign(await genMsgData(msgItem),{
		msgContent: JSON.stringify({
			fileURL: msgItem.messageBody.videoUrl,
			fileName: Date.now() + '_video',
			fileSize: msgItem.messageBody.videoSize,
			fileType: 5,
			fileSuffix: msgItem.messageBody.videoSuffix,
			filePayPrice: '',
			filePayCurrency: '',
			fileState: 0,
			fileIsPay: 0,
			videoImageUrl: msgItem.messageBody.videoImageUrl,
			videoImageLocalUrl: '',
			//进度
			percentage: 0,
			localUrl: '',
			videoImageWidth:msgItem.messageBody.videoImageWidth,
			videoImageHeight:msgItem.messageBody.videoImageHeight,
			videoImageDownloadStatus:0
		})
	})
	//插入好友消息
	try {
		await ChatManager.insertChatData(msgData);
		//入库成功 渲染页面
		if (!isHistory) {
			pushDataChat({
				thirdID: msgData.sessionID,
				thirdType: msgItem.chartType,
				msgData,
			})
		}
		callback()
		downloadImage(msgItem, { ...msgData })
	} catch (error) {
		console.error('handleVideoMessage insertChatToTable error', error)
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
