import { ipcMain } from "electron";
import { MESSAGETYPE } from "../constant";
import sendTextMsg from "./sendTextMsg";
import { sendImageMsg } from "./sendImageMsg";
import { sendFileMsg } from "./sendFileMsg";
import { sendRevokeMsg } from "./sendRevokeMsg";
import { sendForward } from "./sendForward";
import { sendQuoteMessage } from "./sendQuoteMessage";
import sendAddFriendMsg from "./sendAddFriendMsg";
import sendGroupAnnouncement from "./sendGroupAnnouncement";
import sendChangeGroupNameMsg from "./sendChangeGroupNameMsg ";
import SensitiveWordsManager from "../sensitiveWordsManager";
ipcMain.on("sendMessage",async (event, argData) => {
  console.log('发送信息2222')
  let arg = null
  try {
     arg = await SensitiveWordsManager.checkText(argData)
    console.log('敏感词检查结果',arg)
  } catch (error) {
    arg = argData
    console.error('敏感词检查失败',error)
  }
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
    case MESSAGETYPE.CHANGEDGROUPNAME:
      sendChangeGroupNameMsg(arg);
  }
});



export default {};
