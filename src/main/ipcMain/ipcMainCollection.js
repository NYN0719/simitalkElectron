import { ipcMain } from "electron";
import CollectionManager from "../SQLite/collectionManager";
import { useAsyncData } from "../http/index";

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
    let lastRowId = null
    
    let currentPage = 1;
    let totalSynced = 0;
    const pageSize = 200;
    
    // 循环获取数据直到没有更多数据
    while (true) {
      lastRowId = await CollectionManager.getLastRowId();
      console.log('lastRowId', lastRowId);

      const requestParams = {
        page: currentPage,
        pageSize: pageSize,
      };
      
      if (lastRowId) {
        requestParams.id = lastRowId;
      }
      
      console.log(`正在同步第 ${currentPage} 页数据...`);
      const response = await useAsyncData('getMyCollectionList', requestParams);
      
      if (response?.resultCode === '200') {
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
    await CollectionManager.updateCollectionOperateTime(collectionId);
    return { success: true };
  } catch (error) {
    console.error("updateCollectOperateTime error:", error);
    return { success: false, error: error.message };
  }
});

export {
  // 导出函数供其他模块使用
};