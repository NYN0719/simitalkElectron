import { ipcMain, dialog } from "electron";
import fs from "fs/promises";
import { selectTable, getDataFromTableRow } from "./SQLite/SQLiteUtils";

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
export async function getMediaList({ tableName, source, clientMsgID }) {
  let results = [];
  try {
    if (source === "hebingMsg") {
      const chatInfo = await getDataFromTableRow(
        tableName,
        "clientMsgID",
        clientMsgID
      );
      if (chatInfo.length === 1) {
        results = chatInfo[0].msgContent
          ? JSON.parse(chatInfo[0].msgContent)
          : [];
      }
    }
    if (source === "chat") {
      if (!tableName) {
        console.error("Table name is required");
        return [];
      }
      results = await selectTable(tableName, "msgTime", "asc");
    }

    const mediaItems = [];

    for (const item of results) {
      try {
        if (item.msgType !== 1 && item.msgType !== 13) continue;

        const content = item.msgContent ? JSON.parse(item.msgContent) : {};

        if (!content.localUrl) continue;

        const fileExists = await checkFileExists(content.localUrl);
        if (!fileExists) continue;

        mediaItems.push({
          ...item,
          localUrl: content.localUrl,
          type: item.msgType === 1 ? "image" : "video",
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
    async (event, { tableName, source, clientMsgID }) => {
      console.log("444444", tableName, source, clientMsgID);
      return await getMediaList({ tableName, source, clientMsgID });
    }
  );

  ipcMain.handle("save-media", async (event, { sourceUrl, type }) => {
    return await saveMedia(sourceUrl, type);
  });
}
