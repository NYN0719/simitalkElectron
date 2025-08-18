import { ipcMain } from "electron";
import FileDownloader from "../file/fileDown";
import { updateDataChat } from "./ipcMainChat";
import ChatManager from "../SQLite/chatManager";
ipcMain.handle("download-image", async (event, msgItem) => {
  const maxRetries = 3;
  let retryCount = 0;
  let lastError = null;
  
  async function attemptDownload() {
    try {
      // 每次重试前重新创建下载器实例
      const fileSliceDownloader = new FileDownloader({
        fileName: `${msgItem.clientMsgID}.${msgItem.picSuffix}`,
        fileUrl: msgItem.thumbURL,
      });
      
      // 添加超时处理
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('下载超时')), 30000); // 30秒超时
      });
      
      const downloadPromise = fileSliceDownloader.downloadFile();
      const localUrl = await Promise.race([downloadPromise, timeoutPromise]);
      const msgContentString = msgItem.msgContent;
      const msgContent = JSON.parse(msgContentString);
      msgContent.localUrl = localUrl;
      msgContent.msgState = 2;
      msgItem.localUrl = localUrl;
      msgItem.msgState = 2;

      msgItem.msgContent = JSON.stringify(msgContent);
      updateDataChat({
        thirdID: msgItem.thirdID,
        clientMsgID: msgItem.clientMsgID,
        msgContent: msgItem.msgContent,
        msgState: 2,
      });
      await ChatManager.updateChatData(msgItem.clientMsgID,msgItem.thirdID,{msgContent:msgItem.msgContent})
      .catch((error) => {
        console.error(
          "imageMsg downloadImage insertOrReplaceChatToTable error",
          error
        );
      });
     return { success: true, localUrl };
    } catch (error) {
      lastError = error;
      console.error(`图片文件下载失败 (尝试 ${retryCount + 1}/${maxRetries}):`, error);
      retryCount++;
      
      if (retryCount < maxRetries) {
        // 使用指数退避策略
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        console.log(`等待 ${delay}ms 后进行第 ${retryCount + 1} 次重试...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return await attemptDownload();
      }
        updateDataChat({
          thirdID: msgItem.thirdID,
          clientMsgID: msgItem.clientMsgID,
          msgState: 3,
        });
      return { 
        success: false, 
        error: `图片文件下载失败，已重试${maxRetries}次`, 
        details: lastError?.message || '未知错误',
        canRetry: true // 标记可以手动重试
      };
    }
  }
  
  return await attemptDownload();
});
// 下载合并转发的图片
ipcMain.handle("download-forward-image", async (event, {msgItem,imgData}) => {
  const maxRetries = 3;
  let retryCount = 0;
  let lastError = null;
  
  async function attemptDownload() {
    try {
      // 每次重试前重新创建下载器实例
      const fileSliceDownloader = new FileDownloader({
        fileName: `${imgData.clientMsgID}.${imgData.picSuffix}`,
        fileUrl: imgData.thumbURL,
      });
      
      // 添加超时处理
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('下载超时')), 30000); // 30秒超时
      });
      
      const downloadPromise = fileSliceDownloader.downloadFile();
      const localUrl = await Promise.race([downloadPromise, timeoutPromise]);
      const msgContentString = msgItem.msgContent;
      const msgContent = JSON.parse(msgContentString);
      for(let i=0;i<msgContent.length;i++){
        const item = msgContent[i]
        if(item._id == imgData.clientMsgID){
          // 视频封面
          if(item.messageType==13){
            item.videoImageLocalUrl = localUrl
          }else{
            item.localUrl = localUrl;
            if(item.msgContent){
              const parseContent = JSON.parse(item.msgContent)
              item.msgContent = JSON.stringify(Object.assign(parseContent,{localUrl}))
            }
          }
        }
      }
      msgItem.msgContent = JSON.stringify(msgContent);
      updateDataChat({
        thirdID: msgItem.thirdID,
        clientMsgID: msgItem.clientMsgID,
        msgContent: msgItem.msgContent,
      });
       
      await ChatManager.updateChatData(msgItem.clientMsgID,msgItem.thirdID,{msgContent:msgItem.msgContent})
      .catch((error) => {
        console.error(
          "imageMsg downloadImage insertOrReplaceChatToTable error",
          error
        );
      });
     return { success: true, forwardMsgList:msgContent };
    } catch (error) {
      lastError = error;
      console.error(`图片文件下载失败 (尝试 ${retryCount + 1}/${maxRetries}):`, error);
      retryCount++;
      
      if (retryCount < maxRetries) {
        // 使用指数退避策略
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        console.log(`等待 ${delay}ms 后进行第 ${retryCount + 1} 次重试...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return await attemptDownload();
      }
        updateDataChat({
          thirdID: msgItem.thirdID,
          clientMsgID: msgItem.clientMsgID,
        });
      return { 
        success: false, 
        error: `图片文件下载失败，已重试${maxRetries}次`, 
        details: lastError?.message || '未知错误',
        canRetry: true // 标记可以手动重试
      };
    }
  }
  
  return await attemptDownload();
});