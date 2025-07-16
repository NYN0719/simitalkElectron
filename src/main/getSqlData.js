import {
  getChatFromTable,
  updateChatToTable,
} from "./SQLite/chatSQLiteManager";
import {
  getGroupChatFromTable,
  updateGroupChatToTable,
} from "./SQLite/groupChatSQLiteManager";
import { getSessionByThirIdFromTable } from "./SQLite/sessionSQLiteManager";
import {getGroupUserByGroupIdFromTable, insertOrReplaceGroupUserToTable} from "./SQLite/groupUserManager";
import { getState, store } from "./ele-store";
import {getGroupUserAll, setOrUpdateGroupUserAll} from "./ipcMain/ipcMainGroupUser";
import { notifyRenderer } from "./ipcMain/ipcMainEvents";
import { getImageWidthAndHeight } from './utils/ffmpegUtils'
import { MESSAGETYPE } from "./constant";
import {
  fileSliceUploaderMap,
  fileSliceDownloaderMap,
} from "./ipcMain/ipcMainFile";
import { getDataFromTable } from "./utils/index";
import { useAsyncData } from "./http/index";
import FileDownloader from '../main/file/fileDown'
import {getGroupUserByGroupIdAndUserIdFromTable} from "./SQLite/groupUserManager";
import { getI18nMainPath } from "./utils/i18n";
import { sendMsg } from "./socket";
let userInfo = null
let flatFriendList = null
const setStateToCache = () => {
  const { userInfo: userInfoData } = getState();
  userInfo = userInfoData
  const friendList = store.get(`fiendList`);
  flatFriendList = friendList.flatMap((fiend) => fiend.data)
}
const getStateFromCache = () => {
  if(!userInfo||!flatFriendList) {
    setStateToCache()
    console.log('9999setStateToCache',Date.now())
  }
  return {
    userInfo,
    flatFriendList
  }
}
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
  if (msgType === 0) {
    item.msgContent = item.msgContent.replace(/\*\\n/g, "\n");
  } else if (msgType === 25) {
    try {
      const quoteDataClientMsgId = item.quoteData._id;
      //从数据库获取数据
      const quoteData = await getDataFromTable({
        thirdID,
        thirdType,
        id: quoteDataClientMsgId,
      });
      if (quoteData && quoteData.length > 0) {
        const { msgType, msgContent } = quoteData[0];
        if (msgType === 9) {
          item.qutamsg = getI18nMainPath('getSqlData.disappearMsg'); // 如果引用的消息是 msgType 9
        } else {
          item.qutamsg = msgContent; // 否则赋值找到的消息内容
          item.qutamsg = item.qutamsg.replace(/\*\\n/g, "\n");
          let data = quoteData[0];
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

export async function modifyChatItem(item, nowSession,userInfo,flatFriendList) {
  // const { userInfo } = getState();
  if (item.msgBelong === 1) {
    // const friendList = store.get(`fiendList`);
    const fiendInfo = flatFriendList.find((info) => info.userId === item.senderID);
    item.avatar = fiendInfo.userHeadUrl;
    item.nickName = fiendInfo.userNick ? fiendInfo.userNick : "";
    item.markName = fiendInfo.markName ? fiendInfo.markName : "";
    item.userNick = fiendInfo.userNick? fiendInfo.userNick : "";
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
  if (item.msgType !== 0 && item.msgType !== 9) {
    try {
      const parsedContent = JSON.parse(item.msgContent);
      if (item.msgType === 5 || item.msgType === 13) {
        const { clientMsgID } = item;
        const { fileState, isUpload } = parsedContent;
        if (fileState == 0 && isUpload) {
          if (!fileSliceUploaderMap.get(clientMsgID)) {
            parsedContent.fileState = 2;
          }
        }
      }
      Object.assign(item, parsedContent);
    } catch (error) {
      console.error("JSON parse error for item:", item, error);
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
  { thirdID: friendID, netChange, msgTime, pageSize,locateMsgId,beforeOrAfter,latest }
) => {
  try {
    // console.log('--------------------------------',friendID,Date.now())
    // console.log('getChat0',Date.now())
    // 获取好友的所有聊天记录
    const args = { friendID, msgTime,locateMsgId,beforeOrAfter,latest };
    if (pageSize) {
      args.pageSize = pageSize;
    }
    const data = await getChatFromTable(args); //获取当前会话数据
    // console.log('getChat1',Date.now())
    const nowSession = await getSessionByThirIdFromTable(friendID);
    // console.log('nowSession',Date.now())
    const { userInfo,flatFriendList } = getStateFromCache();
    // console.log('userInfo',Date.now())
    if(latest){
      setMsgReadStatusToServer({
        msg:data[data.length-1],
        relationType:0,
        thirdID:friendID,
        userId: userInfo.id
      })
    }
  
    // if (netChange) {
    //   for (let i = 0; i < data.length; i++) {
    //     const item = data[i];
    //     if (item.msgState === 1) {
    //       // item.msgState = 3;
    //       if (item.msgType === 5 || item.msgType === 13) {
    //         const { msgContent, clientMsgID } = item;
    //         const parsedContent = JSON.parse(msgContent);
    //         // 文件状态
    //         parsedContent.fileState = 2;
    //         item.msgContent = JSON.stringify(parsedContent);
    //         // 暂停上传
    //         const fileSliceUploader = fileSliceUploaderMap.get(clientMsgID);
    //         if (fileSliceUploader) {
    //           fileSliceUploader.cancelOrPause();
    //           fileSliceUploaderMap.delete(clientMsgID);
    //         }
    //         // 暂停下载
    //         const fileSliceDownloader = fileSliceDownloaderMap.get(clientMsgID);
    //         if (fileSliceDownloader) {
    //           fileSliceDownloader.cancelOrPause({
    //             ...item,
    //             thirdID: groupID,
    //             thirdType: 1,
    //           });
    //           fileSliceDownloader.delete(clientMsgID);
    //         }
    //       }
    //       updateChatToTable(friendID, item);
    //     }
    //     await modifyChatItem(item, nowSession,userInfo,flatFriendList);
    //   }
    //   return data;
    // }
    //获取会当前会话数据
    //  统一由messageStateManager处理
    for (let i = 0; i < data.length; i++) {
      const item = await generateNewChatMsgData(data[i])
      // if (item.msgState === 1) {
      //   const msgTime = item.msgTime;
      //   const nowTime = new Date().getTime();
      //   const time = (nowTime - msgTime) / 1000;
      //   if (item.msgType === 0 || item.msgType === 25) {
      //     if (time > 5) {
      //       item.msgState = 3;
      //       // 异步更新数据库
      //       updateChatToTable(friendID, item);
      //     }
      //   } else if (item.msgType === 1) {
      //     if (time > 60 * 1) {
      //       item.msgState = 3;
      //       // 异步更新数据库
      //       updateChatToTable(friendID, item);
      //     }
      //   } else if (item.msgType === 5) {
      //     if (time > 60 * 3) {
      //       item.msgState = 3;
      //       // 异步更新数据库
      //       updateChatToTable(friendID, item);
      //     }
      //   }
      // }
      await modifyChatItem(item, nowSession,userInfo,flatFriendList);
    }
    // console.log('getChat2',Date.now())
    return data;
  } catch (error) {
    console.error("getChat error", error);
    return [];
  }
};
export const userInfoCache = new Map();

async function modifyGroupItem(item, nowSession,userInfo,flatFriendList) {
  if (item.senderID === userInfo.id) {
    item.avatar = userInfo.userHeadUrl;
    item.nickName = userInfo.userName;
  } else {
    // 设置初始值保证界面渲染
    item.avatar = item.userHeadUrl;
    item.nickName = item.userNick;

    // 异步获取用户信息
    queueMicrotask(async () => {
      // const friendList = store.get(`fiendList`);
      const friend = flatFriendList.find((friend) => friend.userId === item.senderID);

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
  if (item.msgType !== 0 && item.msgType !== 9 && item.msgType !== 15) {
    try {
      const parsedContent = JSON.parse(item.msgContent);
      if (item.msgType === 5 || item.msgType === 13) {
        const { clientMsgID } = item;
        const { fileState, isUpload } = parsedContent;
        if (fileState == 0 && isUpload) {
          if (!fileSliceUploaderMap.get(clientMsgID)) {
            parsedContent.fileState = 2;
          }
        }
      }
      Object.assign(item, parsedContent);
    } catch (error) {
      console.log("JSON parse error for item:", item, error);
    }
  }
  // if (item.msgType == 1 && !item.localUrl && item.msgBelong ==1) {
  //   item.msgState = 3;
  // }
  await commonModifyItem(item, nowSession);
}

export const getGroupChat = async (
  event,
  { thirdID: groupID, netChange, pageSize, msgTime,locateMsgId,beforeOrAfter,forcePage,latest }
) => {
  // 获取信息
  const args = { groupId: groupID, msgTime,locateMsgId,beforeOrAfter,latest };
  if (pageSize && (netChange || forcePage || latest)) {
    args.pageSize = pageSize;
  }
  // console.log('查询群聊',Date.now())
  let groupInfo = await getGroupChatFromTable(args);
  // console.log('数据拿到',Date.now())
  // 查询用户信息开始
  const { userInfo,flatFriendList } = getStateFromCache();
  if(latest&&groupInfo.length>0){
    setMsgReadStatusToServer({
      msg:groupInfo[groupInfo.length-1],
      relationType:1,
      thirdID:groupID,
      userId: userInfo.id
    })
  }
  // const friendList = store.get(`fiendList`);
  // const flatFriendList = friendList.flatMap((fiend) => fiend.data)
  getGroupUserByGroupIdFromTable(groupID).then(async (groupUserList)=>{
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

  // if (netChange) {
  //   // 将 groupInfo 的forEach 修改为for
  //   for (let i = 0; i < groupInfo.length; i++) {
  //     const item = groupInfo[i];
  //     if (item.msgState === 1) {
  //       // item.msgState = 3;
  //       // 文件或者视频
  //       if (item.msgType === 5 || item.msgType === 13) {
  //         const { clientMsgID, msgContent } = item;
  //         const parsedContent = JSON.parse(msgContent);
  //         // 文件状态
  //         parsedContent.fileState = 2;
  //         item.msgContent = JSON.stringify(parsedContent);
  //         // 暂停上传
  //         const fileSliceUploader = fileSliceUploaderMap.get(clientMsgID);
  //         if (fileSliceUploader) {
  //           fileSliceUploader.cancelOrPause();
  //           fileSliceUploaderMap.delete(clientMsgID);
  //         }
  //         // 暂停下载
  //         const fileSliceDownloader = fileSliceDownloaderMap.get(clientMsgID);
  //         if (fileSliceDownloader) {
  //           fileSliceDownloader.cancelOrPause({
  //             ...item,
  //             thirdID: groupID,
  //             thirdType: 1,
  //           });
  //           fileSliceDownloader.delete(clientMsgID);
  //         }
  //       }
  //       updateGroupChatToTable(groupID, {
  //         msgState: 3,
  //         clientMsgID: item.clientMsgID,
  //       });
  //     }
  //     await modifyGroupItem(item, { thirdID: groupID, thirdType: 1 },userInfo,flatFriendList);

  //     const groupUserTableInfo = await getGroupUserByGroupIdAndUserIdFromTable(
  //       item.senderID,
  //       groupID
  //     );
  //     if (groupUserTableInfo && groupUserTableInfo.length > 0) {
  //       item.isDeputyGroupMaster = groupUserTableInfo[0].isDeputyGroupMaster;
  //       item.isGroupMaster = groupUserTableInfo[0].isGroupMaster;
  //     }
  //   }
  //   return groupInfo;
  // }
  // console.log('数据处理1',Date.now())
  if (groupInfo && groupInfo.length) {
    const hasNoHeaderUrl = groupInfo.some((item) => !item.userHeadUrl);
    // 判断是否有没有头像的
    if (hasNoHeaderUrl) {
      groupInfo = await getGroupChatFromTable(args);
    }
    // console.log('数据处理1.1',Date.now())
    // 将 groupInfo 的forEach 改为 for
    for (let i = 0; i < groupInfo.length; i++) {
      // const item = groupInfo[i];
      const item = await generateNewChatMsgData(groupInfo[i]);
      /*
      if (item.msgState === 1) {
        const msgTime = item.msgTime;
        const nowTime = new Date().getTime();
        const time = (nowTime - msgTime) / 1000;
        if (item.msgType === 0 || item.msgType === 25) {
          if (time > 5) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, {
              msgState: 3,
              clientMsgID: item.clientMsgID,
            });
          }
        } else if (item.msgType === 1) {
          if (time > 60 * 1) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, {
              msgState: 3,
              clientMsgID: item.clientMsgID,
            });
          }
        } else if (item.msgType === 5) {
          if (time > 60 * 60 * 24) {
            item.msgState = 3;
            // 异步更新数据库
            updateGroupChatToTable(groupID, {
              msgState: 3,
              clientMsgID: item.clientMsgID,
            });
          }
        }
      }
       */
      await modifyGroupItem(item, { thirdID: groupID, thirdType: 1 },userInfo,flatFriendList);

      const groupUserTableInfo = await getGroupUserByGroupIdAndUserIdFromTable(
        item.senderID,
        groupID
      );
      if (groupUserTableInfo && groupUserTableInfo.length > 0) {
        item.isDeputyGroupMaster = groupUserTableInfo[0].isDeputyGroupMaster;
        item.isGroupMaster = groupUserTableInfo[0].isGroupMaster;
        item.userName = groupUserTableInfo[0].userName;
        item.markName = groupUserTableInfo[0].userMarkName;
        item.nickName = groupUserTableInfo[0].userMarkName || groupUserTableInfo[0].userGroupNick || groupUserTableInfo[0].userNick;
        item.userNick = groupUserTableInfo[0].userNick;
      }
    }
  }
  // console.log('数据处理2',Date.now())
  return groupInfo;
};
// 消息数据处理,将数据表的数据二次处理，供渲染进程使用
const generateNewChatMsgData = async (item) => {
  switch(item.msgType){
    case MESSAGETYPE.VIDEO:
      const parseMsgContent = JSON.parse(item.msgContent)
      if(parseMsgContent.videoImageLocalUrl&&!parseMsgContent.videoImageWidth&&!parseMsgContent.videoImageHeight){
        const { width, height } = await getImageWidthAndHeight(parseMsgContent.videoImageLocalUrl);
        parseMsgContent.videoImageWidth = width
        parseMsgContent.videoImageHeight = height
        item.msgContent = JSON.stringify(parseMsgContent)
        return item
        break
      }
  }
  return item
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