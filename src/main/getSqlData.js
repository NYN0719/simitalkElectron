
import { getState } from "./ele-store";
import { setOrUpdateGroupUserAll } from "./ipcMain/ipcMainGroupUser";
import { notifyRenderer } from "./ipcMain/ipcMainEvents";
import { getImageWidthAndHeight } from './utils/ffmpegUtils'
import { MESSAGETYPE } from "./constant";
import {
  fileSliceUploaderMap,
  fileSliceDownloaderMap,
} from "./ipcMain/ipcMainFile";
import { getDataFromTable } from "./utils/index";
import { useAsyncData } from "./http/index";
import { getI18nMainPath } from "./utils/i18n";
import { sendMsg } from "./socket";
import FriendManager from "./SQLite/friendManager";
import ChatManager from "./SQLite/chatManager";
import GroupUserManager from "./SQLite/groupUserManager.ts";
import SessionManager from "./SQLite/sessionManager";
import { it } from "node:test";
// 计算一个文字等于两个字符
const calculateEffectiveLength = (str) => {
  str = str ? str : "";
  let length = 0;
  for (let char of str) {
    // 判断字符是否为汉字
    if (/[\u4e00-\u9fa5]/.test(char)) {
      length += 2; // 汉字算作2个字符
    } else {
      length += 1; // 字母或其他字符算作1个字符
    }
  }
  return length;
};
// 截取群聊名称到有效长度的函数
const truncateToValidLength = (str, maxLength) => {
  str = str ? str : "";
  let length = 0;
  let result = "";
  for (let char of str) {
    if (/[\u4e00-\u9fa5]/.test(char)) {
      length += 2; // 汉字算作2个字符
    } else {
      length += 1; // 字母或其他字符算作1个字符
    }
    if (length > maxLength) {
      break;
      // return result
    }
    result += char;
  }
  return result;
};

export async function commonModifyItem(item, { thirdID, thirdType }) {
  const { msgType } = item;
  if (msgType === 0&&item.msgContent) {
    item.msgContent = item.msgContent.replace(/\*\\n/g, "\n");
  } else if (msgType === 25) {
    try {
      const quoteDataClientMsgId = item.quoteData._id;
      //从数据库获取数据
      const quoteData = await getDataFromTable({
        id: quoteDataClientMsgId,
        sessionID: thirdID,
      });
      if (quoteData) {
        const { msgType, msgContent } = quoteData;
        if (msgType === MESSAGETYPE.REVOKE || msgType === MESSAGETYPE.REVOKE_MANAGER) {
          item.revoked = true;
          item.qutamsg = msgType === MESSAGETYPE.REVOKE?getI18nMainPath('getSqlData.disappearMsg'):getI18nMainPath('getSqlData.managerRevoke')
          try {
            let msgContentParse = JSON.parse(item.msgContent) || {};
            item.msgContent = JSON.stringify({
              ...msgContentParse,
              revoked:true
            })
          } catch (error) {
            console.log("JSON parse error in commonModifyItem:", error);
            item.msgContent = JSON.stringify({
              revoked:true
            })
          }
        } else {
          item.revoked = false;
          item.qutamsg = msgContent; // 否则赋值找到的消息内容
          item.qutamsg = item.qutamsg.replace(/\*\\n/g, "\n");
          let data = quoteData;
          try {
            let msgContentParse = JSON.parse(data.msgContent);
            data = { ...data, ...msgContentParse };
          } catch (error) {}
          item.quotedMsgInfo = data;
        }
      } else {
        item.qutamsg = getI18nMainPath('getSqlData.disappearMsg'); // 否则赋予提示信息
      }
    } catch (error) {
      console.log("error", error);
      item.qutamsg = getI18nMainPath('getSqlData.noParseMsg');
    }
  } else if (msgType === 9) {
    item.qutamsg = getI18nMainPath('getSqlData.disappearMsg'); // 直接赋值
  }
}

export async function modifyChatItem(item, nowSession,userInfo,) {
  // 解析 thumbnailImagesPreview（从数据库读取的是 JSON 字符串）
  if (item.thumbnailImagesPreview && typeof item.thumbnailImagesPreview === 'string') {
    try {
      item.thumbnailImagesPreview = JSON.parse(item.thumbnailImagesPreview);
    } catch (e) {
      console.error('解析 thumbnailImagesPreview 失败:', e);
      item.thumbnailImagesPreview = [];
    }
  }
  
  if (item.msgBelong === 1) {
    const friendInfo = await FriendManager.getFriendByUserId(item.senderID)||{}
    item.avatar = friendInfo.userHeadUrl;
    item.nickName = friendInfo.userNick ? friendInfo.userNick : "";
    item.markName = friendInfo.markName ? friendInfo.markName : "";
    item.userNick = friendInfo.userNick? friendInfo.userNick : "";
    if (calculateEffectiveLength(item.nickName) > 20) {
      item.nickName = truncateToValidLength(item.nickName, 20) + "...";
    }
    if (calculateEffectiveLength(item.markName) > 20) {
      item.markName = truncateToValidLength(item.markName, 20) + "...";
    }
  } else if (item.msgBelong === 0) {
    item.avatar = userInfo.userHeadUrl;
    item.nickName = userInfo.userName;
  }
  if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 29 && item.msgType !==33) {
    try {
      const parsedContent = JSON.parse(item.msgContent) || {};
      if (parsedContent && (item.msgType === 5 || item.msgType === 13)) {
        const { clientMsgID } = item;
        const { fileState, isUpload, percentage } = parsedContent;
        // 处理上传状态
        if (fileState == 0 && isUpload) {
          if (!fileSliceUploaderMap.get(clientMsgID)) {
            // 应用重启后，所有未完成的上传都设置为暂停状态，以便用户可以继续上传
            if (parsedContent.uploadId || parsedContent.taskFileName || percentage > 1) {
              parsedContent.fileState = 2;
            }
          }
        }
        // 处理下载状态
        if (fileState == 0 && !isUpload) {
          if (!fileSliceDownloaderMap.get(clientMsgID)) {
            // 应用重启后，所有未完成的下载都设置为暂停状态，以便用户可以继续下载
            if (parsedContent.uploadId || parsedContent.taskFileName || percentage > 1) {
              parsedContent.fileState = 2;
            }
          }
        }
      }
      if (parsedContent) {
        Object.assign(item, parsedContent);
      }
    } catch (error) {
      // console.error("JSON parse error for item:", item, error);
    }
  }
  // if (item.msgType == 1 && !item.localUrl && item.msgBelong ==1) {
  //   item.msgState = 3;
  // }
  // if (item.msgType == 13 && !item.videoImageUrl) {
  //   const fileSliceDownloader = new FileDownloader({ fileName:item.fileName, fileUrl: item.fileURL })
	// 	fileSliceDownloader.downloadFile().then((res) => {
  //     item.videoImageUrl = res;
  //     const content = JSON.parse(item.msgContent);
  //     content.videoImageUrl = res;
  //     item.msgContent = JSON.stringify(content);
	// 	})
  // }
  // 处理 msgType 为 25 的消息 如果是引用本人消息的话 处理引用的名字
  if (item.msgType === 25) {
    let msgContent;
    // 尝试解析 msgContent
    try {
      msgContent = JSON.parse(item.msgContent);
    } catch (error) {
      return; // 如果解析失败，跳过当前 item
    }
    // 检查 quoteData 和 user 是否存在
    if (msgContent.quoteData && msgContent.quoteData.user) {
      // 检查用户 ID 是否匹配
      if (msgContent.quoteData.user._id === userInfo.id) {
        msgContent.quoteData.user.name = userInfo.userNick; // 修改用户名称
      }
    }
    // 如果需要，将修改后的 msgContent 重新赋值给 item.msgContent
    item.msgContent = JSON.stringify(msgContent);
  }
  await commonModifyItem(item, nowSession[0]);
}

//所有单聊的数据都在这里处理
export const getChat = async (
  event,
  { thirdID: friendID, msgTime, pageSize,locateMsgId,beforeOrAfter,isFirst,latest }
) => {
  try {
    // 获取好友的所有聊天记录
    const args = { friendID, msgTime,locateMsgId,beforeOrAfter,latest,sessionID:friendID ,isFirst};
    if (pageSize) {
      args.pageSize = pageSize;
    }
    const data = await getChatDataFromTable(args,0); //获取当前会话数据
    const nowSession = await SessionManager.getSessionByThirdID(friendID);
    const { userInfo } = getState();
    if(latest&&data.length>0){
      setMsgReadStatusToServer({
        msg:data[data.length-1],
        relationType:0,
        thirdID:friendID,
        userId: userInfo.id
      })
    }
    //获取会当前会话数据
    //  统一由messageStateManager处理
    for (let i = 0; i < data.length; i++) {
      const item = await generateNewChatMsgData(data[i])
      await modifyChatItem(item, nowSession,userInfo);
    }
    return data;
  } catch (error) {
    console.error("getChat error", error);
    return [];
  }
};
export const userInfoCache = new Map();

async function modifyGroupItem(item, nowSession,userInfo) {
  // 解析 thumbnailImagesPreview（从数据库读取的是 JSON 字符串）
  if (item.thumbnailImagesPreview && typeof item.thumbnailImagesPreview === 'string') {
    try {
      item.thumbnailImagesPreview = JSON.parse(item.thumbnailImagesPreview);
    } catch (e) {
      console.error('解析 thumbnailImagesPreview 失败:', e);
      item.thumbnailImagesPreview = [];
    }
  }
  
  if (item.senderID === userInfo.id) {
    item.avatar = userInfo.userHeadUrl;
    item.nickName = userInfo.userName;
  } else {
    // 设置初始值保证界面渲染
    item.avatar = item.userHeadUrl;
    item.nickName = item.userNick;

    // 异步获取用户信息
    queueMicrotask(async () => {
      const friend = await FriendManager.getFriendByUserId(item.senderID)
      if (friend) {
        Object.assign(item, {
          avatar: friend.userHeadUrl,
          markName: friend.markName,
          userNick: friend.userNick,
          nickName: friend.markName,
          userName: friend.userName,
        });
      } else if (!userInfoCache.has(item.senderID)) {
        const info = await useAsyncData("userUserInfo", {
          userId: item.senderID,
        })
          .then((res) => {
            return Number(res.resultCode) === 200 ? res.content.data : null
          })
          .catch(() => null);
        if (info) userInfoCache.set(item.senderID, info);
      }

      const cachedInfo = userInfoCache.get(item.senderID);
      if (cachedInfo) {
        Object.assign(item, {
          avatar: cachedInfo.userHeadUrl,
          userName: cachedInfo.userName,
          userNick: cachedInfo.userNick,
          nickName: cachedInfo.userNick,
        });
      }

      // 触发界面更新
      notifyRenderer("updateChatItem", {
        thirdID: nowSession.thirdID,
        clientMsgID: item.clientMsgID,
        updates: {
          avatar: item.avatar,
          nickName: item.nickName,
          userName: item.userName,
        },
      });
    });
  }
  if (item.avatar) {
    if (calculateEffectiveLength(item.userNick) > 20) {
      item.userNick = truncateToValidLength(item.userNick, 20) + "...";
    }
    if (calculateEffectiveLength(item.userMarkName) > 20) {
      item.markName = truncateToValidLength(item.markName, 20) + "...";
    }
    item.nickName = item.userNick ? item.userNick : "";
    item.markName = item.markName ? item.markName : "";
  }
  if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 15 && item.msgType !== 29&&item.msgType !== 50&& item.msgType !==33) {
    try {
      const parsedContent = JSON.parse(item.msgContent) || {};
      if (parsedContent && (item.msgType === 5 || item.msgType === 13)) {
        const { clientMsgID } = item;
        const { fileState, isUpload, percentage } = parsedContent;
        // 处理上传状态
        if (fileState == 0 && isUpload) {
          if (!fileSliceUploaderMap.get(clientMsgID)) {
            // 应用重启后，所有未完成的上传都设置为暂停状态，以便用户可以继续上传
            if (parsedContent.uploadId || parsedContent.taskFileName || percentage > 1) {
              parsedContent.fileState = 2;
            }
          }
        }
        // 处理下载状态
        if (fileState == 0 && !isUpload) {
          if (!fileSliceDownloaderMap.get(clientMsgID)) {
            // 应用重启后，所有未完成的下载都设置为暂停状态，以便用户可以继续下载
            if (parsedContent.uploadId || parsedContent.taskFileName || percentage > 1) {
              parsedContent.fileState = 2;
            }
          }
        }
      }
      if (parsedContent) {
        Object.assign(item, {...parsedContent, ...item});
      }
    } catch (error) {
      // console.log("JSON parse error for item:", item, error);
    }
  }
  // if (item.msgType == 1 && !item.localUrl && item.msgBelong ==1) {
  //   item.msgState = 3;
  // }
  await commonModifyItem(item, nowSession);
}

export const getGroupChat = async (
  event,
  { thirdID: groupID, pageSize, msgTime,locateMsgId,beforeOrAfter,forcePage,latest,isFirst }
) => {
  // 获取信息
  const args = { groupId: groupID, msgTime,locateMsgId,beforeOrAfter,latest,sessionID:groupID ,isFirst};
  if (pageSize && (forcePage || latest || isFirst)) {
    args.pageSize = pageSize;
  }
  // console.time('获取群聊数据')
  let groupInfo = await getChatDataFromTable(args,1);
  // 查询用户信息开始
  const { userInfo } = getState();
  if(latest&&groupInfo.length>0){
    setMsgReadStatusToServer({
      msg:groupInfo[groupInfo.length-1],
      relationType:1,
      thirdID:groupID,
      userId: userInfo.id
    })
  }
  GroupUserManager.getGroupAllUsersByGroupId(groupID).then(async (groupUserList)=>{
    if (groupUserList.length == 0) {
      const res = await useAsyncData("groupGroupInfo", {
        userId: userInfo.id,
        groupId: groupID,
      })
      if (res.resultCode == 200) {
        setOrUpdateGroupUserAll({
          groupInfo: res.content.groupInfo,
          thirdID: groupID,
        });
        notifyRenderer("updateGroupUserInfo", {
          thirdID: groupID,
          groupUserList: res.content.groupInfo.userList
        })
      }
    }
  });
  // 查询用户信息结束
  if (groupInfo && groupInfo.length) {
    for (let i = 0; i < groupInfo.length; i++) {
      const item = await generateNewChatMsgData(groupInfo[i]);
      await modifyGroupItem(item, { thirdID: groupID, thirdType: 1 },userInfo);
      if(item.userName){
        item.markName = item.userMarkName;
        item.nickName = item.userMarkName || item.userGroupNick || item.userNick;
      }
    }
  }
  // console.timeEnd('获取群聊数据')
  return groupInfo;
};
// 消息数据处理,将数据表的数据二次处理，供渲染进程使用
const generateNewChatMsgData = async (item) => {
  switch(item.msgType){
    case MESSAGETYPE.VIDEO:
      try {
        const parseMsgContent = JSON.parse(item.msgContent) || {};
        if(parseMsgContent && parseMsgContent.videoImageLocalUrl&&!parseMsgContent.videoImageWidth&&!parseMsgContent.videoImageHeight){
          const { width, height } = await getImageWidthAndHeight(parseMsgContent.videoImageLocalUrl);
          parseMsgContent.videoImageWidth = width
          parseMsgContent.videoImageHeight = height
          item.msgContent = JSON.stringify(parseMsgContent)
          return item
        }
      } catch (error) {
        console.log("JSON parse error in generateNewChatMsgData:", error);
      }
      break
  }
  return item
}

export const getSystemNotice = async ({ thirdID: systemID, pageSize, msgTime,locateMsgId,beforeOrAfter,latest,isFirst }) => {
  return ChatManager.getChatTableLatest({sessionID:systemID,pageSize:pageSize,chatType:2})
}

// 获取聊天数据
async function getChatDataFromTable(data,chatType) {
  if(data.locateMsgId){
    return ChatManager.getChatInfoByLocateMsgID({clientMsgID:data.locateMsgId,sessionID:data.sessionID,chatType})
  }
  if(data.beforeOrAfter === "after"){
    return ChatManager.getChatInfoTableAfter({pageSize:data.pageSize,msgTime:data.msgTime,sessionID:data.sessionID,chatType})
  }
  if(data.latest||data.isFirst){
    return ChatManager.getChatTableLatest({sessionID:data.sessionID,pageSize:data.pageSize,chatType})
  }
  return ChatManager.getChatInfoTable({pageSize:data.pageSize,msgTime:data.msgTime,sessionID:data.sessionID,chatType})
}
function setMsgReadStatusToServer({msg,relationType,thirdID,userId}){
  sendMsg({
    objectType: "101",
    relationType: relationType,
    thirdId: thirdID,
    msgTime: msg.msgTime,
    userId: userId
  })
}