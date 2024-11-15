import { ipcMain } from "electron";
import { MESSAGETYPE } from "../constant";
import sendTextMsg from "./sendTextMsg";
import { sendImageMsg, insertImageChat } from "./sendImageMsg";
import { sendFileMsg, insertFileChat } from "./sendFileMsg";
import { sendRevokeMsg } from "./sendRevokeMsg";
import { sendForward } from "./sendForward";
import { sendQuoteMessage } from "./sendQuoteMessage";
import sendAddFriendMsg from "./sendAddFriendMsg";
import sendGroupAnnouncement from "./sendGroupAnnouncement";

ipcMain.on("sendMessage", (event, arg) => {
  switch (arg.messageType) {
    case MESSAGETYPE.TEXT:
      sendTextMsg(arg);
      break;
    case MESSAGETYPE.IMAGE:
      sendImageMsg(arg);
      break;
    case MESSAGETYPE.FILE:
      sendFileMsg(arg);
      break;
    case MESSAGETYPE.REVOKE:
      sendRevokeMsg(arg);
      break;
    // 引用消息
    case MESSAGETYPE.QUOTE:
      sendQuoteMessage(arg);
      break;
    // 转发消息
    case MESSAGETYPE.FORWARD:
      sendForward(arg);
      break;
    // 新朋友
    case MESSAGETYPE.NEWFRIEND:
      sendAddFriendMsg(arg);
      break;
    // 群公告
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      sendGroupAnnouncement(arg);
      break;
  }
});
ipcMain.on("insertImageChat", (event, arg) => {
  insertImageChat(arg);
});
ipcMain.on("insertFileChat", (event, arg) => {
  insertFileChat(arg);
});
ipcMain.handle("insertFileChatSync", async (event, arg) => {
  await insertFileChat(arg);
})
export default {};
