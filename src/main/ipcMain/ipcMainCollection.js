import { ipcMain } from "electron";
import CollectionManager from "../SQLite/collectionManager";
import { useAsyncData } from "../http/index";
import CommonFileSliceDownader from "../file/commonFileSliceDown";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";
import { getChatPreviewWindow } from './ipcMainChatPreview'
import { userStore } from "../ipcMain/ipcMainUserStore";
import { fileSliceDownloaderMap } from "../ipcMain/ipcMainFile";
import windowManager from '../utils/windowManager.js'
import { myWindow } from '../index'

function notifyChatPreviewRenderer(methodName, data) {
  const chatWindow = getChatPreviewWindow();
  chatWindow?.webContents.send(methodName, data);
}

/**
 * 专门用于收藏相关的通知
 * 会发送到主窗口和所有收藏相关窗口（collect 窗口）
 */
function notifyCollectionRenderers(methodName, data) {
  const delivered = new Set();
  
  // 发送到主窗口
  try {
    if (myWindow && !myWindow.isDestroyed()) {
      myWindow.webContents.send(methodName, data);
      delivered.add(myWindow.webContents.id);
    }
  } catch (e) {
    console.error('notifyCollectionRenderers to myWindow failed', e);
  }
  
  // 发送到所有 collect 窗口
  try {
    const collectWindow = windowManager.getWindow('collect-window');
    if (collectWindow && !collectWindow.isDestroyed() && !delivered.has(collectWindow.webContents.id)) {
      collectWindow.webContents.send(methodName, data);
      delivered.add(collectWindow.webContents.id);
    }
  } catch (e) {
    console.error('notifyCollectionRenderers to collect window failed', e);
  }
}
const STATUS = {
  SILENCE: "silence",
  PENDING: "pending",
  DOWNLOADING: "downloading",
  COMPLETED: "completed",
  PAUSED: "paused",
  ERROR: "error",
};
// 删除收藏
ipcMain.handle("removeFromCollection", async (event, collectionId) => {
  try {
    await CollectionManager.removeCollection(collectionId);
    return { success: true };
  } catch (error) {
    console.error("removeFromCollection error:", error);
    return { success: false, error: error.message };
  }
});

// 按类型获取收藏列表
ipcMain.handle("getCollectionListByType", async (event, fileType) => {
  try {
    const result = await CollectionManager.getCollectionListByType(fileType);
    return result;
  } catch (error) {
    console.error("getCollectionListByType error:", error);
    return [];
  }
});

ipcMain.handle("syncCollectToTable", async (event) => {
  try {
    let lastUpdateTime =
      (await userStore.getState("collectLastUpdateTime")) || "";
    let currentPage = 1;
    let totalSynced = 0;
    const pageSize = 200;

    // 循环获取数据直到没有更多数据
    while (true) {
      const requestParams = {
        page: currentPage,
        pageSize: pageSize,
        lastUpdateTime: await userStore.getState("collectLastUpdateTime")||''
      };
     
      console.log(`正在同步第 ${currentPage} 页数据...`);
      const response = await useAsyncData("getMyCollectionList", requestParams);
      if (response?.resultCode === "200") {
        const lastUpdateTime = response.content?.lastUpdateTime;
        lastUpdateTime&&userStore.updateState("collectLastUpdateTime", lastUpdateTime);
        userStore.updateState("collectMaxFileSize", response.content?.maxFileSize);
        userStore.updateState("collectFileSum", response.content?.fileSum);
        const pageData = response.content?.page;
        const { list } = pageData;

        if (list && list.length > 0) {
          await CollectionManager.batchAddCollection(list);
          totalSynced += list.length;
          console.log(
            `第 ${currentPage} 页同步完成，本页 ${list.length} 条，累计 ${totalSynced} 条`
          );

          // 如果当前页数据少于pageSize，说明已经是最后一页
          if (list.length < pageSize) {
            console.log("数据同步完成，已获取所有数据");
            break;
          }

          currentPage++;
        } else {
          // 没有数据了，退出循环
          console.log("没有更多数据需要同步");
          break;
        }
      } else {
        throw new Error(response?.resultDesc || "获取收藏列表失败");
      }
    }

    console.log(`收藏数据同步完成，总共同步了 ${totalSynced} 条记录`);
    return { success: true, totalSynced };
  } catch (error) {
    console.error("syncCollectToTable error:", error);
    return { success: false, error: error.message };
  }
});

// 更新收藏操作时间
ipcMain.handle("updateCollectOperateTime", async (event, collectionId) => {
  try {
    await CollectionManager.updateOperateTime(collectionId);
    return { success: true };
  } catch (error) {
    console.error("updateCollectOperateTime error:", error);
    return { success: false, error: error.message };
  }
});

// 获取全部收藏数据
ipcMain.handle("getAllCollectionList", async (event) => {
  try {
    const result = await CollectionManager.getAllCollectionList();
    return result;
  } catch (error) {
    console.error("getAllCollectionList error:", error);
    return [];
  }
});
// 获取收藏的聊天记录类似数据
const getHebingCollectData = async(collectId)=>{
  const currentCollectData = await CollectionManager.getCollectionById(collectId);
  const chatContent = currentCollectData.chatContent ? JSON.parse(currentCollectData.chatContent) : [];
  return chatContent
}
// 下载收藏文件
ipcMain.on("startDownloadCollect", async (event, params) => {
  // type normal 或者 hebing
  const { collectId, fileUrl, fileName, updateUrlDbKey, updateStatusDbKey, type = 'normal', hebingId } = params;
  let downloadId = collectId 
  if (type === 'hebing') {
    downloadId = hebingId 
  }
  
  // 首先尝试继续现有下载
  const canContinue = await CommonFileSliceDownader.continueDownloadIfExists(downloadId);
  if (!canContinue) {
    const FileSliceDownloader = new CommonFileSliceDownader({
      downloadId,
      fileUrl,
      fileName,
      downloadPath: "collect",
      downloadStartFunc: async () => {
        if (type === 'hebing') {
          const chatContent = await getHebingCollectData(collectId)
          chatContent.forEach((item) => {
            if (item._id === hebingId) {
              item[updateStatusDbKey] = STATUS.PENDING
              item.progress = 1
            }
          })
          CollectionManager.updateCollectionById(collectId, {
            chatContent: JSON.stringify(chatContent),
          });
          notifyChatPreviewRenderer("updateCollectData", {
            collectId: collectId,
            chatContent: chatContent,
          });
        } else {
          CollectionManager.updateCollectionById(collectId, {
            [updateStatusDbKey]: STATUS.PENDING,
          });
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            [updateStatusDbKey]: STATUS.PENDING,
            progress: 1,
          });
        }
      },
      downloadContinueFunc: async () => {
        if (type === 'hebing') {
          const chatContent = await getHebingCollectData(collectId)
          chatContent.forEach((item) => {
            if (item._id === hebingId) {
              item[updateStatusDbKey] = STATUS.DOWNLOADING
            }
          })
          CollectionManager.updateCollectionById(collectId, {
            chatContent: JSON.stringify(chatContent),
          });
          notifyChatPreviewRenderer("updateCollectData", {
            collectId: collectId,
            chatContent: chatContent,
          });
        } else {
          CollectionManager.updateCollectionById(collectId, {
            [updateStatusDbKey]: STATUS.DOWNLOADING,
          });
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            [updateStatusDbKey]: STATUS.DOWNLOADING,
          });
        }
      },
      downloadingFunc: async (progress) => {
        if (type === 'hebing') {
          const chatContent = await getHebingCollectData(collectId)
          chatContent.forEach((item) => {
            if (item._id === hebingId) {
              item[updateStatusDbKey] = STATUS.DOWNLOADING,
              item.progress = progress
            }
          })
          CollectionManager.updateCollectionById(collectId, {
            chatContent: JSON.stringify(chatContent),
          });
          notifyChatPreviewRenderer("updateCollectData", {
            collectId: collectId,
            chatContent: chatContent,
          });
        } else {
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            [updateStatusDbKey]: STATUS.DOWNLOADING,
            progress: progress,
          });
          CollectionManager.updateCollectionById(collectId, {
            [updateStatusDbKey]: STATUS.DOWNLOADING,
          });
        }
      },
      downloadComplateFunc: async (finalFilePath) => {
        if (type === 'hebing') {
          const chatContent = await getHebingCollectData(collectId)
          chatContent.forEach((item) => {
            if (item._id === hebingId) {
              item[updateStatusDbKey] = STATUS.COMPLETED,
                item[updateUrlDbKey] = finalFilePath
            }
          })
          CollectionManager.updateCollectionById(collectId, {
            chatContent: JSON.stringify(chatContent),
          });
          notifyChatPreviewRenderer("updateCollectData", {
            collectId: collectId,
            chatContent: chatContent,
          });
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            chatContent: JSON.stringify(chatContent),
          });
        } else {
          CollectionManager.updateCollectionById(collectId, {
            [updateUrlDbKey]: finalFilePath,
            [updateStatusDbKey]: STATUS.COMPLETED,
          });
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            [updateStatusDbKey]: STATUS.COMPLETED,
            [updateUrlDbKey]: finalFilePath,
          });
        }
      },
      downloadErrorFunc: async (error) => {
        console.log('收藏文件下载失败：collectId',collectId,type)
        if (type === 'hebing') {
          const chatContent = await getHebingCollectData(collectId)
          chatContent.forEach((item) => {
            if (item._id === hebingId) {
              item[updateStatusDbKey] = STATUS.SILENCE
            }
          })
          CollectionManager.updateCollectionById(collectId, {
            chatContent: JSON.stringify(chatContent),
          });
          notifyChatPreviewRenderer("updateCollectData", {
            collectId: collectId,
            chatContent: chatContent,
          });
        } else {
          CollectionManager.updateCollectionById(collectId, {
            [updateStatusDbKey]: STATUS.SILENCE,
          });
          notifyCollectionRenderers("updateCollectData", {
            collectId: collectId,
            [updateStatusDbKey]: STATUS.SILENCE,
          });
        }
      },
    });
    // 如果没有可继续的下载，开始新下载
    console.log('开始新的下载');
    await FileSliceDownloader.start();
  }
});

// 暂停下载
ipcMain.on("pauseDownloadCollect", async (event, params) => {
  const { collectId, type = 'normal', hebingId, updateStatusDbKey } = params;
  let downloadId = collectId
  if (type === 'hebing') {
    downloadId = hebingId
  } 
  if(fileSliceDownloaderMap.has(downloadId)) {
    fileSliceDownloaderMap.get(downloadId).pause(async()=>{
      if(type=='hebing'){
        const chatContent = await getHebingCollectData(collectId)
        chatContent.forEach((item) => {
          if (item._id === hebingId) {
            item[updateStatusDbKey] = STATUS.PAUSED
          }
        })
        CollectionManager.updateCollectionById(collectId, {
          chatContent: JSON.stringify(chatContent),
        });
        notifyChatPreviewRenderer("updateCollectData", {
          collectId: collectId,
          chatContent: chatContent,
        });
      }else{
        CollectionManager.updateCollectionById(collectId, {
          [updateStatusDbKey]: STATUS.PAUSED,
        });
        notifyCollectionRenderers("updateCollectData", {
          collectId: collectId,
          [updateStatusDbKey]: STATUS.PAUSED,
        });
      }
    });
  }else{
    // 状态设置为silence
    if(type=='hebing'){
      const chatContent = await getHebingCollectData(collectId)
      chatContent.forEach((item) => {
        if (item._id === hebingId) {
          item[updateStatusDbKey] = STATUS.SILENCE
        }
      })
      CollectionManager.updateCollectionById(collectId, {
        chatContent: JSON.stringify(chatContent),
      });
      notifyChatPreviewRenderer("updateCollectData", {
        collectId: collectId,
        chatContent: chatContent,
      });
    }else{
      CollectionManager.updateCollectionById(collectId, {
        [updateStatusDbKey]: STATUS.SILENCE,
      });
      notifyCollectionRenderers("updateCollectData", {
        collectId: collectId,
        [updateStatusDbKey]: STATUS.SILENCE,
      });
    }
  }
});