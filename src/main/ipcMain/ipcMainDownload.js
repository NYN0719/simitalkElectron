import { ipcMain } from "electron";
import FileDownloader from "../file/fileDown";
import { insertOrReplaceChatToTable } from "../SQLite/chatSQLiteManager";
import { insertOrReplaceGroupChatToTable } from "../SQLite/groupChatSQLiteManager";
import { updateDataChat } from "./ipcMainChat";
ipcMain.handle("download-image", async (event, msgItem) => {
  try {
    const fileSliceDownloader = new FileDownloader({
      fileName: `${msgItem.clientMsgID}.${msgItem.picSuffix}`,
      fileUrl: msgItem.thumbURL,
    });
    const localUrl = await fileSliceDownloader.downloadFile();
    const msgContentString = msgItem.msgContent;
    const msgContent = JSON.parse(msgContentString);
    msgContent.localUrl = localUrl;
    msgContent.msgState = 2;
    msgItem.localUrl = localUrl;
    msgItem.msgState = 2;

    msgItem.msgContent = JSON.stringify(msgContent);

    if (msgItem.thirdType == 0) {
      updateDataChat({
        thirdID: msgItem.thirdID,
        clientMsgID: msgItem.clientMsgID,
        msgContent: msgItem.msgContent,
        msgState: 2,
      });
      const {
        ID,
        clientMsgID,
        serverMsgID,
        senderID,
        msgBelong,
        msgType,
        msgState,
        msgTime,
        msgContent,
      } = msgItem;
      const data = {
        ID,
        clientMsgID,
        serverMsgID,
        senderID,
        msgBelong,
        msgType,
        msgState,
        msgTime,
        msgContent,
      };
      await insertOrReplaceChatToTable(msgItem.thirdID, data)
        .then(() => {})
        .catch((error) => {
          console.error(
            "imageMsg downloadImage insertOrReplaceChatToTable error",
            error
          );
        });
    } else if (msgItem.thirdType == 1) {
      console.log("msgItem.msgContent", msgItem);
      updateDataChat({
        thirdID: msgItem.thirdID,
        clientMsgID: msgItem.clientMsgID,
        msgContent: msgItem.msgContent,
        msgState: 2,
      });
      const {
        ID,
        clientMsgID,
        serverMsgID,
        senderID,
        msgBelong,
        msgType,
        msgState,
        msgTime,
        msgContent,
      } = msgItem;
      const data = {
        ID,
        clientMsgID,
        serverMsgID,
        senderID,
        msgBelong,
        msgType,
        msgState,
        msgTime,
        msgContent,
      };
      await insertOrReplaceGroupChatToTable(msgItem.groupId, data)
        .then(() => {})
        .catch((error) => {
          console.error(
            "imageMsg downloadImage insertOrReplaceGroupChatToTable error111",
            error
          );
        });
    }
    return { success: true, localUrl };
  } catch (error) {
    console.error("下载图片失败:", error);
    return { success: false, error: error.message };
  }
});
