import { ipcMain } from "electron";
import CollectionManager from "../SQLite/collectionManager";
import { useAsyncData } from "../http/index";
import CommonFileSliceDownader from "../file/commonFileSliceDown";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";
import { getChatPreviewWindow } from './ipcMainChatPreview'
import { userStore } from "../ipcMain/ipcMainUserStore";
import { fileSliceDownloaderMap } from "../ipcMain/ipcMainFile";

function notifyChatPreviewRenderer(methodName, data) {
  const chatWindow = getChatPreviewWindow();
  chatWindow?.webContents.send(methodName, data);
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
  console.log("getCollectionListByType fileType:", fileType);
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
      console.log("collectLastUpdateTime", lastUpdateTime);

      const requestParams = {
        page: currentPage,
        pageSize: pageSize,
      };

      if (lastUpdateTime) {
        requestParams.lastUpdateTime = lastUpdateTime;
      }

      console.log(`正在同步第 ${currentPage} 页数据...`);
      const response = await useAsyncData("getMyCollectionList", requestParams);
      if (response?.resultCode === "200") {
        const lastUpdateTime = response.content?.lastUpdateTime;
        userStore.updateState("collectLastUpdateTime", lastUpdateTime);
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

// 下载收藏文件
ipcMain.on("startDownloadCollect", async (event, params) => {
  // type normal 或者 hebing
  const { collectId, fileUrl, fileName, updateUrlDbKey, updateStatusDbKey, type = 'normal', hebingId } = params;
  let chatContent = []
  let currentCollectData = {}
  if (type === 'hebing') {
    currentCollectData = await CollectionManager.getCollectionById(collectId);
    chatContent = currentCollectData.chatContent ? JSON.parse(currentCollectData.chatContent) : [];
  }
  const FileSliceDownloader = new CommonFileSliceDownader({
    downloadId: collectId,
    fileUrl,
    fileName,
    downloadPath: "collect",
    downloadStartFunc: async () => {
      if (type === 'hebing') {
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
        notifyRenderer("updateCollectData", {
          collectId: collectId,
          [updateStatusDbKey]: STATUS.PENDING,
          progress: 1,
        });
      }
    },
    downloadingFunc: async (progress) => {
      if (type === 'hebing') {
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
        notifyRenderer("updateCollectData", {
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
      } else {
        CollectionManager.updateCollectionById(collectId, {
          [updateUrlDbKey]: finalFilePath,
          [updateStatusDbKey]: STATUS.COMPLETED,
        });
        notifyRenderer("updateCollectData", {
          collectId: collectId,
          [updateStatusDbKey]: STATUS.COMPLETED,
          [updateUrlDbKey]: finalFilePath,
        });
      }
    },
    downloadErrorFunc: async (error) => {
      console.log('收藏文件下载失败：collectId',collectId,type)
      if (type === 'hebing') {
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
        notifyRenderer("updateCollectData", {
          collectId: collectId,
          [updateStatusDbKey]: STATUS.SILENCE,
        });
      }
    },
  });

  FileSliceDownloader.downloadFile();
});
// 暂停下载
ipcMain.on("pauseDownloadCollect", async (event, params) => {
  const { collectId, type = 'normal', hebingId,updateStatusDbKey } = params;
  let chatContent = []
  let currentCollectData = {}
  if (type === 'hebing') {
    currentCollectData = await CollectionManager.getCollectionById(collectId);
    chatContent = currentCollectData.chatContent ? JSON.parse(currentCollectData.chatContent) : [];
  } 
  if(fileSliceDownloaderMap.has(collectId)) {
    fileSliceDownloaderMap.get(collectId).cancelOrPause(()=>{
      if(type=='hebing'){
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
        notifyRenderer("updateCollectData", {
          collectId: collectId,
          [updateStatusDbKey]: STATUS.PAUSED,
        });
      }
    });
  }
});