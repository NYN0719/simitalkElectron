import { insertChatToTable, insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable, insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import FileDownloader from '../file/fileDown'
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'
import path from 'path'
import fs from 'fs'



// 创建一个下载队列来管理并发下载
const downloadQueue = [];
let isProcessingQueue = false;

// 处理下载队列
function processDownloadQueue() {
  if (isProcessingQueue || downloadQueue.length === 0) {
    return;
  }
  
  isProcessingQueue = true;
  const task = downloadQueue.shift();
  
  task.execute().finally(() => {
    isProcessingQueue = false;
    // 继续处理队列中的下一个任务
    setTimeout(processDownloadQueue, 100);
  });
}

// 添加任务到队列
function addToDownloadQueue(task) {
  downloadQueue.push(task);
  if (!isProcessingQueue) {
    processDownloadQueue();
  }
}

function downloadImage(msgItem, msgData) {
	if (!msgItem.messageBody.videoImageUrl) {
		console.log('视频缩略图URL不存在，无法下载缩略图');
		return;
	}

	// 创建下载任务并添加到队列
	addToDownloadQueue({
		execute: async () => {
			const parsedUrl = new URL(msgItem.messageBody.videoImageUrl);
			const fileNameWithExt = path.basename(parsedUrl.pathname);
			// 添加时间戳和随机数，确保文件名唯一
			const uniqueFileName = `${Date.now()}_${Math.floor(Math.random() * 1000)}_${fileNameWithExt}`;
			const fileSliceDownloader = new FileDownloader({ 
				fileName: uniqueFileName, 
				fileUrl: msgItem.messageBody.videoImageUrl 
			});
			
			// 添加重试机制
			const maxRetries = 3;
			let retryCount = 0;
			
			const attemptDownload = async () => {
				try {
					const res = await fileSliceDownloader.downloadFile();
					// 验证下载的图片是否有效
					if (!res || res === '') {
						console.log(`下载的缩略图路径为空，重试下载: ${msgItem.messageBody.clientMessageId}`);
						return await retryDownload();
					}
					
					const msgContentString = msgData.msgContent;
					const msgContent = JSON.parse(msgContentString);
					msgContent.videoImageLocalUrl = res;
					msgData.msgContent = JSON.stringify(msgContent);
					
					if (msgItem.chartType === 0) {
						updateDataChat({ 
							thirdID: msgItem.clientTableId, 
							clientMsgID: msgItem.messageBody.clientMessageId, 
							msgContent: msgData.msgContent 
						});
						await insertOrReplaceChatToTable(msgItem.clientTableId, msgData);
						console.log(`视频缩略图下载成功，已更新数据库: ${msgItem.messageBody.clientMessageId}`);
					} else if (msgItem.chartType === 1) {
						updateDataChat({ 
							thirdID: msgItem.groupId, 
							clientMsgID: msgItem.messageBody.clientMessageId, 
							msgContent: msgData.msgContent 
						});
						await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData);
						console.log(`群聊视频缩略图下载成功，已更新数据库: ${msgItem.messageBody.clientMessageId}`);
					}
					// 验证文件是否存在且可访问
					try {
						await fs.promises.access(res, fs.constants.F_OK);
					} catch (error) {
						console.log(`下载的缩略图文件不存在，重试下载: ${msgItem.messageBody.clientMessageId}`);
						return await retryDownload();
					}
					
					return res;
				} catch (error) {
					console.log(`imageMsg downloadImage fileSliceDownloader error: ${error.message}`);
					return await retryDownload();
				}
			};
			
			const retryDownload = async () => {
				if (retryCount < maxRetries) {
					retryCount++;
					console.log(`重试下载视频缩略图，第${retryCount}次尝试: ${msgItem.messageBody.clientMessageId}`);
					// 递增延迟重试
					await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
					return attemptDownload();
				} else {
					console.log(`视频缩略图下载失败，已达到最大重试次数: ${msgItem.messageBody.clientMessageId}`);
					// 下载失败后，可以设置一个默认的缩略图
					const msgContentString = msgData.msgContent;
					const msgContent = JSON.parse(msgContentString);
					// 这里可以设置一个默认的缩略图路径
					// msgContent.videoImageLocalUrl = '默认缩略图路径';
					msgData.msgContent = JSON.stringify(msgContent);
					
					if (msgItem.chartType === 0) {
						updateDataChat({ 
							thirdID: msgItem.clientTableId, 
							clientMsgID: msgItem.messageBody.clientMessageId, 
							msgContent: msgData.msgContent 
						});
					} else if (msgItem.chartType === 1) {
						updateDataChat({ 
							thirdID: msgItem.groupId, 
							clientMsgID: msgItem.messageBody.clientMessageId, 
							msgContent: msgData.msgContent 
						});
					}
					return null;
				}
			};
			
			// 开始下载
			return attemptDownload();
		}
	});
}

// 添加下载视频文件的函数
function downloadVideo(msgItem, msgData) {
	if (!msgItem.messageBody.videoUrl) {
		console.log('视频URL不存在，无法下载视频');
		return;
	}

	const parsedUrl = new URL(msgItem.messageBody.videoUrl);
	const fileNameWithExt = path.basename(parsedUrl.pathname);
	const fileSliceDownloader = new FileDownloader({ fileName: `${fileNameWithExt}`, fileUrl: msgItem.messageBody.videoUrl })
	
	fileSliceDownloader.downloadFile().then((res) => {
		const msgContentString = msgData.msgContent
		const msgContent = JSON.parse(msgContentString)
		
		// 更新本地视频路径
		if (msgItem.chartType === 0) {
			msgContent.localUrl = res;
		} else if (msgItem.chartType === 1) {
			msgContent.vidoeLocalUrl = res; // 注意这里有个拼写错误 vidoe，但为保持一致先不改
		}
		
		msgContent.fileState = 1; // 更新文件状态为已下载
		msgContent.percentage = 100; // 更新下载进度为100%
		msgData.msgContent = JSON.stringify(msgContent)
		
		if (msgItem.chartType === 0) {
			updateDataChat({ thirdID: msgItem.clientTableId, clientMsgID: msgItem.messageBody.clientMessageId, msgContent: msgData.msgContent })
			insertOrReplaceChatToTable(msgItem.clientTableId, msgData).then(() => {
				console.log('视频文件下载完成，已更新数据库');
			}).catch((error) => {
				console.error('videoMsg downloadVideo insertOrReplaceChatToTable error', error)
			})
		} else if (msgItem.chartType === 1) {
			updateDataChat({ thirdID: msgItem.groupId, clientMsgID: msgItem.messageBody.clientMessageId, msgContent: msgData.msgContent })
			insertOrReplaceGroupChatToTable(msgItem.groupId, msgData).then(() => {
				console.log('群聊视频文件下载完成，已更新数据库');
			}).catch((error) => {
				console.error('videoMsg downloadVideo insertOrReplaceGroupChatToTable error', error)
			})
		}
	}).catch((error) => {
		console.log('videoMsg downloadVideo fileSliceDownloader error', error)
	})
}

async function handleVideoMessage(msgItem, isHistory) {
	const global = await getState()
	const senderID = Number(msgItem.userId || msgItem.sendUserId || msgItem.friendUserId);


	// 下载图片
	if (msgItem.chartType === 0) {
		console.log(msgItem.messageBody,'1122333')
		// console.log(msgItem,'123123')
		//chartType=0 私聊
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
				fileName: 'video',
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
					msgData
				})
			}

		} catch (error) {
			console.error('handleVideoMessage insertChatToTable error', error)
		}
		callback()
		downloadImage(msgItem, { ...msgData })
		downloadVideo(msgItem, { ...msgData }) // 添加视频下载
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
				videoImageUrl: '',
				fileName: 'video',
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
			callIDList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null,
		}
		try {
			await insertGroupChatToTable(msgItem.groupId, msgData)
			//入库成功 渲染页面
			if (!isHistory) {
				pushDataChat({
					thirdID: msgItem.groupId,
					thirdType: msgItem.chartType,
					msgData
				})
			}

		} catch (error) {
			console.error('handleVideoMessage insertGroupChatToTable', error)
		}
		callback()
		downloadImage(msgItem, { ...msgData })
		downloadVideo(msgItem, { ...msgData }) // 添加视频下载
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
