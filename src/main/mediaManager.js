import { ipcMain, dialog } from "electron";
import fs from "fs/promises";
import ChatManager from "./SQLite/chatManager";
import CollectionManager from "./SQLite/collectionManager";
// 异步检查文件是否存在
const checkFileExists = async (filePath) => {
  if (!filePath) return false;
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

// 获取媒体列表
export async function getMediaList({ source, clientMsgID, thirdID:sessionID, thirdType }) {
  let results = [];
  try {
    if (source === "hebingMsg") {
      const chatInfo = await ChatManager.getChatDataByClientMsgID(
        clientMsgID,sessionID,
      );
     
      if (chatInfo) {
        results = chatInfo.msgContent
          ? JSON.parse(chatInfo.msgContent)
          : [];
      }
    }
    if (source === "chat") {
      if (!sessionID) {
        console.error("sessionID is required");
        return [];
      }
      results = await ChatManager.getMediaList(sessionID);
    }

    const mediaItems = [];

    for (const item of results) {
      // 合并转发messageType
      let magType = item.msgType||item.messageType
      try {
        if (magType !== 1 && magType !== 13) continue;

        const content = item.msgContent ? JSON.parse(item.msgContent) : {};

        if (!content.localUrl) continue;

        const fileExists = await checkFileExists(content.localUrl);
        if (!fileExists) continue;

        mediaItems.push({
          ...item,
          localUrl: content.localUrl,
          type: magType === 1 ? "image" : "video",
        });
      } catch (error) {
        console.error("Parse message content error:", error);
        continue;
      }
    }

    return mediaItems;
  } catch (error) {
    console.error("Get media list error:", error);
    return [];
  }
}

export async function getCollectMediaList() {
  let results = [];
  try {
    results = await CollectionManager.getMediaList();
    const mediaItems = [];
    for (const item of results) {
      // 合并转发messageType
      try {
        const fileExists = await checkFileExists(item.localUrl);
        if (!fileExists) continue;
        mediaItems.push({
          ...item,
          localUrl: item.localUrl,
          type: item.fileType == 6 ? "image" : "video",
        });
      } catch (error) {
        console.error("Parse message content error:", error);
        continue;
      }
    }

    return mediaItems;
  } catch (error) {
    console.error("Get media list error:", error);
    return [];
  }
}

// 保存媒体文件
export async function saveMedia(sourceUrl, type) {
  if (!sourceUrl || !type) {
    console.error("Source URL and type are required");
    return false;
  }

  try {
    const fileExists = await checkFileExists(sourceUrl);
    if (!fileExists) {
      console.error("Source file does not exist:", sourceUrl);
      return false;
    }

    const defaultName = `media_${Date.now()}.${type === "image" ? "png" : "mp4"}`;

    const { filePath, canceled } = await dialog.showSaveDialog({
      defaultPath: defaultName,
      filters: [
        {
          name: type === "image" ? "Images" : "Videos",
          extensions:
            type === "image" ? ["jpg", "png", "gif"] : ["mp4", "webm"],
        },
      ],
    });

    if (canceled || !filePath) return false;

    await fs.copyFile(sourceUrl, filePath);
    return true;
  } catch (error) {
    console.error("Save media error:", error);
    return false;
  }
}

// 注册IPC处理函数
export function registerMediaHandlers() {
  ipcMain.handle(
    "get-media-list",
    async (event, {module='chat',...rest}) => {
      console.log(222,module)
      const { id } = rest
      if(module=='collect'){
        return await getCollectMediaList((id))
      }else{
        const { sessionID, source, clientMsgID, thirdID, thirdType } = rest
        return await getMediaList({ sessionID, source, clientMsgID, thirdID, thirdType });
      }
    }
  );

  ipcMain.handle("save-media", async (event, { sourceUrl, type }) => {
    return await saveMedia(sourceUrl, type);
  });
}
