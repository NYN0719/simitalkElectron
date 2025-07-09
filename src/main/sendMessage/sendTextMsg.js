import { store } from "../ele-store";
import { aesEncrypt } from "../utils";
import { sendMsg } from "../socket/index.js";
import {
  createChatTable,
  insertChatToTable,
  insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager";
import {
  createGroupChatTable,
  insertGroupChatToTable,
} from "../SQLite/groupChatSQLiteManager";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session";
import { pushDataChat,updateDataChat } from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";

async function sendTextMsg(data) {
  const userInfo = store.get(`state.userInfo`);
  console.log(111,data)
  if (data.chartType === 0) {
    // 如果不存在就创建
    await createChatTable(data.targetID);
    const timestamp = new Date().getTime();
    const msgData = {
      clientMsgID: data.msgID,
      serverMsgID: "",
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      //文本消息内容
      msgContent: data.msgContent,
    };
    const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData)
    msgData.msgRiskInfo = msgRiskInfo

    //插入好友消息
    try {
      await insertOrReplaceChatToTable(
        data.targetID,
        msgData
      );
      if (data.isReStart) {
        updateDataChat({...msgData, msgState: 1,thirdID: data.targetID, isSelf: true})
      } else {
        pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
      }

    } catch (error) {
      console.error('sendTextMsg error', error)
    }
    const socketMsg = {
      objectType: 1,
      chartType: data.chartType, //聊天类型：1-群聊   0 单聊    2 转发消息
      messageType: 0,
      userBody: {
        userId: userInfo.id,
        userCode: userInfo.countryCode,
        userHeadUrl: userInfo.userHeadUrl,
        userSex: userInfo.userSex,
        userNick: userInfo.userNick,
        userSign: userInfo.userSign,
        userPk: userInfo.userPk,
      },
      friendUserId: data.targetID,
      messageBody: {
        cryptoVersion: 1,
        clientMessageId: data.msgID,
        clientMessageContent: aesEncrypt(data.msgID, data.msgContent), // 加密后的文本
      },
    };
    sendMsg(socketMsg);
    const friendList = store.get(`fiendList`);
    const friend =
      friendList
        .flatMap((group) => group.data)
        .find((friend) => friend.userId === data.targetID) || null;
    const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: localSession[0].isTop,
      sessionContent: data.msgContent,
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
      disturbSetting: localSession[0].disturbSetting,
    };
    // 更新会话列表
   await updateSessionToTableAndNotifyRenderer(sessionItem);
  } else if (data.chartType === 1) {
    await createGroupChatTable(data.targetID);
    const timestamp = new Date().getTime();
    const msgData = {
      clientMsgID: data.msgID,
      serverMsgID: "",
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      //文本消息内容
      msgContent: data.msgContent,
      // callIdList:data.messageBody.callIdList? JSON.stringify(data.messageBody?.callIdList) :[],
    };
    const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,'group')
    msgData.msgRiskInfo = msgRiskInfo
    if (data.messageBody) {
      msgData.callIdList = JSON.stringify(data.messageBody?.callIdList)
    }

    try {
      await insertGroupChatToTable(
        data.targetID,
        msgData
      );
      pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
    } catch (error) {
      console.error('sendTextMsg insertGroupChatToTable error', error)
    }

    const socketMsg = {
      sendUserId: userInfo.id,
      objectType: 1,
      chartType: data.chartType, //聊天类型：1-群聊   0 单聊    2 转发消息
      messageType: 0,
      groupId: data.targetID,
      messageBody: {
        cryptoVersion: 1,
        clientMessageId: data.msgID,
        clientMessageContent: aesEncrypt(data.msgID, data.msgContent), // 加密后的文本
        // callNameList: data.messageBody.callNameList ? JSON.parse(data.messageBody.callNameList) : [], // 如果存在则解析，否则传递空数组
        // callIdList: data.messageBody.callIdList ? JSON.parse(data.messageBody.callIdList) : [], // 如果存在则解析，否则传递空数组
      },
    };
    if (data.messageBody) {
      try {
        socketMsg.messageBody.callNameList = JSON.parse(data.messageBody.callNameList)
        socketMsg.messageBody.callIdList = JSON.parse(data.messageBody.callIdList)
      } catch (error) {

      }

    }
    console.log(222,socketMsg)
    sendMsg(socketMsg);
    const groupList = store.get(`groupList`);
    const group =
      groupList
        .flatMap((group) => group.data)
        .find((group) => group.id === data.targetID) || null;
    const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: localSession[0].isTop,
      sessionContent: data.msgContent,
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
      disturbSetting: localSession[0].disturbSetting,
    };
   await updateSessionToTableAndNotifyRenderer(sessionItem);
  }
}

async function updateChartSession(data) {
  const timestamp = new Date().getTime();
  const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
  const sessionItem = {
    ...localSession[0],
    thirdID: data.targetID,
    thirdType: data.chartType,
    sessionContent: data.msgContent,
    sessionTime: timestamp,
    unreadNum: 0,
    show: 0,
  };
  if (data.chartType === 0) {
    const friendList = store.get(`fiendList`);
    const friend =
      friendList
        .flatMap((group) => group.data)
        .find((friend) => friend.userId === data.targetID) || null;
    sessionItem.sessionPic = friend.userHeadUrl;
    sessionItem.sessionName = friend.markName || friend.userNick;
  } else if (data.chartType === 1) {
    const groupList = store.get(`groupList`);
    const group =
      groupList
        .flatMap((group) => group.data)
        .find((group) => group.id === data.targetID) || null;
    sessionItem.sessionPic = group.groupHeadUrl;
    sessionItem.sessionName = group.groupName;
  }

  await updateSessionToTableAndNotifyRenderer(sessionItem);
}

// 插入单人
async function insertPersonChart(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: data.messageType,
    msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: timestamp,
    //文本消息内容
    msgContent: data.msgContent,
  };
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData)
  msgData.msgRiskInfo = msgRiskInfo
  // 插入好友消息
  try {
    await insertChatToTable(
      data.targetID,
      msgData
    );
   await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
  } catch (error) {
    console.error('insertPersonChart insertChatToTable error', error)
  }



}

// 插入群聊
async function insertGroupChat(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: data.messageType,
    msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: timestamp,
    //文本消息内容
    msgContent: data.msgContent,
    callIdList: JSON.stringify([]),
  };
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData,'group')
  msgData.msgRiskInfo = msgRiskInfo
  try {
    await insertGroupChatToTable(
      data.targetID,
      msgData
    );
   await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true })
  } catch (error) {
    console.error('insertGroupChat insertGroupChatToTable error', error)
  }

}

async function insertChart(data) {
  if (data.chartType === 0) {
    await insertPersonChart(data);
  } else if (data.chartType === 1) {
    await insertGroupChat(data);
  }
}

function getTextMsg(data) {
  const userInfo = store.get(`state.userInfo`);
  const socketMsg = {
    objectType: 1,
    chartType: data.chartType, //聊天类型：1-群聊   0 单聊    2 转发消息
    messageType: 0,
    userBody: {
      userId: userInfo.id,
      userCode: userInfo.countryCode,
      userHeadUrl: userInfo.userHeadUrl,
      userSex: userInfo.userSex,
      userNick: userInfo.userNick,
      userSign: userInfo.userSign,
      userPk: userInfo.userPk,
    },
    messageBody: {
      cryptoVersion: 1,
      clientMessageId: data.msgID,
      clientMessageContent: aesEncrypt(data.msgID, data.msgContent), // 加密后的文本
    },
  };
  if (data.chartType === 0) {
    // 单聊
    socketMsg.friendUserId = data.targetID;
  } else if (data.chartType === 1) {
    // 群聊
    socketMsg.groupId = data.targetID;
  }
  // console.log("----getTextMsg----", socketMsg);
  return socketMsg;
}

export { getTextMsg, insertChart, updateChartSession, insertGroupChat };

export default sendTextMsg;
