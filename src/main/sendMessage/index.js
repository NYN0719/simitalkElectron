import { ipcMain } from "electron";
import { MESSAGETYPE } from "../constant";
import sendTextMsg from "./sendTextMsg";
import { sendImageMsg } from "./sendImageMsg";
import { sendFileMsg } from "./sendFileMsg";
import { sendRevokeMsg } from "./sendRevokeMsg";
import { sendForward } from "./sendForward";
import { sendQuoteMessage } from "./sendQuoteMessage";
import { sendBanAdminMsg } from "./sendGroupDuptyManage";

import sendAddFriendMsg from "./sendAddFriendMsg";
import sendGroupAnnouncement from "./sendGroupAnnouncement";
import sendChangeGroupNameMsg from "./sendChangeGroupNameMsg ";
import sendCardMsg from "./sendCardMsg";
import sendSystemForwardMsg from "./sendSystemForwardMsg";
import { sendArticleMsg } from "./sendArticleMsg";
import sendGroupDisbandsMsg from "./sendGroupDisbandsMsg";

ipcMain.handle("sendMessage", async (event, arg) => {
  if (!arg || typeof arg !== "object") {
    return;
  }
  if (arg.messageType === MESSAGETYPE.ARTICLE) {
    console.log('[main.sendMessage] article input', {
      messageType: arg.messageType,
      chartType: arg.chartType,
      targetID: arg.targetID,
      isReStart: arg.isReStart,
      clientMessageId: arg?.messageBody?.clientMessageId,
      messageContentType: typeof arg?.messageBody?.messageContent,
    });
  }
  switch (arg.messageType) {
    case MESSAGETYPE.TEXT:
      return sendTextMsg(arg);
      break;
    case MESSAGETYPE.IMAGE:
      return sendImageMsg(arg);
      break;
    case MESSAGETYPE.FILE:
      return sendFileMsg(arg);
      break;
    case MESSAGETYPE.REVOKE:
      return sendRevokeMsg(arg);
      break;
    // 引用消息
    case MESSAGETYPE.QUOTE:
      return sendQuoteMessage(arg);
      break;
    // 转发消息
    case MESSAGETYPE.FORWARD:
      return sendForward(arg);
      break;
    // 新朋友
    case MESSAGETYPE.NEWFRIEND:
      return sendAddFriendMsg(arg);
      break;
    // 群公告
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      return sendGroupAnnouncement(arg);
      break;
    case MESSAGETYPE.CHANGEDGROUPNAME:
      return sendChangeGroupNameMsg(arg);
    case MESSAGETYPE.BANADMIN:
      return sendBanAdminMsg(arg);
    case MESSAGETYPE.CARD:
      return sendCardMsg(arg);
      break;
    case MESSAGETYPE.SYSTEM_FORWARD:
      return sendSystemForwardMsg(arg);
      break;
    case MESSAGETYPE.ARTICLE:
      return sendArticleMsg(arg);
      break;
    case MESSAGETYPE.GROUPDISBANDS:
      return sendGroupDisbandsMsg(arg);
      break;
  }
});



export default {};
