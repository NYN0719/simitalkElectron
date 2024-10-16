import { ipcMain } from "electron";
import { MESSAGETYPE } from "../constant";
import sendTextMsg from "./sendTextMsg";
import { sendImageMsg, insertImageChat } from "./sendImageMsg";
import { sendFileMsg, insertFileChat } from "./sendFileMsg";
import { sendRevokeMsg } from "./sendRevokeMsg";
import { sendForward } from "./sendForward";

ipcMain.on("sendMessage", (event, arg) => {
  console.log('---sendMessage---',arg)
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
    case MESSAGETYPE.QUOTE:
      sendTextMsg(arg);
    case MESSAGETYPE.FORWARD:
      sendForward(arg);
      break;
  }
});
ipcMain.on("insertImageChat", (event, arg) => {
  insertImageChat(arg);
});
ipcMain.on("insertFileChat", (event, arg) => {
  insertFileChat(arg);
});
export default {};
