import { ipcMain } from "electron";
import CollectionManager from "../SQLite/collectionManager";
import { useAsyncData } from "../http/index";
import CollectFileSliceDownloader from "../file/fileSliceDownCollect";
import { userStore } from '../ipcMain/ipcMainUserStore'

export const collectFileSliceDownloaderMap = new Map();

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
    let lastUpdateTime = await userStore.getState('collectLastUpdateTime')||''

    let currentPage = 1;
    let totalSynced = 0;
    const pageSize = 200;

    // 循环获取数据直到没有更多数据
    while (true) {
      console.log('collectLastUpdateTime', lastUpdateTime);

      const requestParams = {
        page: currentPage,
        pageSize: pageSize,
      };

      if (lastUpdateTime) {
        requestParams.lastUpdateTime = lastUpdateTime;
      }

      console.log(`正在同步第 ${currentPage} 页数据...`);
      const response = await useAsyncData('getMyCollectionList', requestParams);
      console.log(121212,response.content?.page.list)
      if (response?.resultCode === '200') {
        const lastUpdateTime = response.content?.lastUpdateTime
        userStore.updateState('collectLastUpdateTime',lastUpdateTime)
        const pageData = response.content?.page;
        const { list } = pageData;

        if (list && list.length > 0) {
          await CollectionManager.batchAddCollection(list);
          totalSynced += list.length;
          console.log(`第 ${currentPage} 页同步完成，本页 ${list.length} 条，累计 ${totalSynced} 条`);

          // 如果当前页数据少于pageSize，说明已经是最后一页
          if (list.length < pageSize) {
            console.log('数据同步完成，已获取所有数据');
            break;
          }

          currentPage++;
        } else {
          // 没有数据了，退出循环
          console.log('没有更多数据需要同步');
          break;
        }
      } else {
        throw new Error(response?.resultDesc || '获取收藏列表失败');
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
ipcMain.on('startDownloadCollect', async (event, params) => {
  const { collectId } = params
  if (collectFileSliceDownloaderMap.has(collectId)) {
    collectFileSliceDownloaderMap.delete(collectId);
  } else {
    const fileSliceDownloader = new CollectFileSliceDownloader(params);
    collectFileSliceDownloaderMap.set(collectId, fileSliceDownloader);
    fileSliceDownloader
      .downloadFile(params)
      .then(() => {
        // 下载成功后删除实例
        if (collectFileSliceDownloaderMap.has(collectId)) {
          collectFileSliceDownloaderMap.delete(collectId);
        }
      })
      .catch((error) => {
        console.error("文件下载失败:", error);
        // 下载失败也需要清理实例
        if (collectFileSliceDownloaderMap.has(collectId)) {
          collectFileSliceDownloaderMap.delete(collectId);
        }
      });
  }
});
export {
  // 导出函数供其他模块使用
};