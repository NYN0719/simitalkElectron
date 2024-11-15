// 在渲染进程中
const { ipcRenderer } = window.electron;
import { useAsyncData } from "@/api";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import { logoutFunction } from "@/common/utils";
import refreshToken from "@/common/utils/refreshToken";
import { ElMessageBox } from "element-plus";

ipcRenderer.on("getGroupInfo", async (event, data) => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    groupId: data,
  };
  const groupInfoObj = await useAsyncData("groupGroupInfo", reData);
  ipcRenderer.send("groupInfoResult", groupInfoObj.content.groupInfo);
});

ipcRenderer.on("sendSessionData", (event, data) => {
  const chatStore = useChatStore();
  chatStore.setSessionList(data);
});

ipcRenderer.on("renderChatPage", async (event, data) => {
  const chatStore = useChatStore();
  chatStore.setChatList({ thirdID: data.targetID });
});

ipcRenderer.on("refreshToken", async () => {
  // 发送请求刷新访问令牌
  const refreshTokenObj = await refreshToken();
  if (refreshTokenObj.type === 1) {
    ipcRenderer.send("refreshTokenResult", refreshTokenObj);
  } else if (refreshTokenObj.type === 0) {
    logoutFunction();
  } else if (refreshTokenObj.type === 2) {
    ipcRenderer.send("refreshTokenResult", refreshTokenObj);
  }
});

ipcRenderer.on("send-friend-request", async () => {
  const chatStore = useChatStore();
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
  };
  const userFriendReqListObj = await useAsyncData("userFriendReqList", reData);
  if (userFriendReqListObj.resultCode === "200") {
    const reqStateOneElements = userFriendReqListObj.content.data.filter(
      (element) => element.reqState === 0
    );
    chatStore.setFriendRequestNum(reqStateOneElements.length);
  }
});

ipcRenderer.on("other-device-login", () => {
  ElMessageBox.alert(
    "您的账号已在其他设备登录，如果不是您本人操作请修改密码！",
    "警告",
    {
      confirmButtonText: "确定",
      type: "warning",
      callback: () => {
        logoutFunction();
      },
    }
  );
});

function sendMessage(data) {
  let sendData;
  switch (data.messageType) {
    case 0:
      sendData = {
        messageType: data.messageType,
        chartType: data.chartType,
        msgID: messageIdGenerator(),
        msgContent: data.msgContent,
        targetID: data.targetID,
        disturbSetting: data.disturbSetting,
        isTop: data.isTop, //是否置顶
      };
      break;
    case 1:
      sendData = {
        messageType: data.messageType,
        chartType: data.chartType,
        targetID: data.targetID,
        localUrl: data.localUrl,
        disturbSetting: data.disturbSetting,
        isTop: data.isTop, //是否置顶
        messageBody: {
          ...data.messageBody,
        },
      };
      break;
    case 2:
      // sendVoiceMsg(data)
      break;
    case 3:
      // sendVideoMsg(data)
      break;
    case 4:
      // sendRedPacketMsg(data)
      break;
    case 5:
      sendData = {
        messageType: data.messageType,
        chartType: data.chartType,
        targetID: data.targetID,
        disturbSetting: data.disturbSetting,
        isTop: data.isTop, //是否置顶
        messageBody: {
          ...data.messageBody,
        },
      };
      // sendFileMsg(data)
      break;
    case 9:
      sendData = {
        messageType: data.messageType,
        disturbSetting: data.disturbSetting,
        isTop: data.isTop, //是否置顶
        msgID: messageIdGenerator(),
        targetID: data.targetID,
        chartType: data.chartType,
        chatData: data.chatData,
      };
      break;
    case 11:
      sendData = {
        messageType: 0,
        chartType: data.chartType,
        msgID: messageIdGenerator(),
        msgContent: data.msgContent,
        targetID: data.targetID,
        messageBody: {
          ...data.messageBody,
        },
      };
      break;
    case 21:
      sendData = {
        ...data,
        msgID: messageIdGenerator(),
      };
    case 25:
      sendData = {
        messageType: data.messageType,
        disturbSetting: data.disturbSetting,
        isTop: data.isTop, //是否置顶
        chartType: data.chartType,
        msgID: messageIdGenerator(),
        msgContent: data.msgContent,
        targetID: data.targetID,
        messageBody: {
          ...data.messageBody,
        },
      };
      break;
    case 30:
      sendData = data;
      break;
  }
  ipcRenderer.send("sendMessage", sendData);
}

function insertImageChat(data) {
  const sendData = {
    messageType: data.messageType,
    chartType: data.chartType,
    targetID: data.targetID,
    messageBody: {
      ...data.messageBody,
    },
  };
  ipcRenderer.send("insertImageChat", sendData);
}

// 异步插入或者更新文件
function insertFileChat(data) {
  const sendData = {
    messageType: data.messageType,
    chartType: data.chartType,
    targetID: data.targetID,
    messageBody: {
      ...data.messageBody,
    },
  };
  ipcRenderer.send("insertFileChat", sendData);
}
// 同步插入或者更新文件
function insertFileChatSync(data) {
  ipcRenderer.invoke("insertFileChatSync", data);
}


function changeSessionTable(data) {
  const ipcData = {
    thirdID: data.thirdID,
    unreadNum: 0,
  };
  ipcRenderer.send("changeSessionTable", ipcData);
}

function updateSessionTable(data) {
  ipcRenderer.send("changeSessionTable", data);
}

function changeSessionTableDist(data) {
  const ipcData = {
    thirdID: data.thirdID,
    disturbSetting: data.disturbSetting,
  };
  ipcRenderer.send("changeSessionTable2", ipcData);
}

async function addSessionColumn(data) {
  await ipcRenderer.invoke("addSessionColumn", data);
}

function deleteChatFromTable(data) {
  const chatStore = useChatStore();
  let ipcData = {
    thirdType: chatStore.nowSession.thirdType,
    thirdID: chatStore.nowSession.thirdID,
    msgID: data.clientMsgID,
  };
  ipcRenderer.send("delete-chat-from-table", ipcData);
}
// 更新左侧名称信息
function updateSessionobj(data) {
  ipcRenderer.send("update-sessionobj", { ...data });
}
// 删除群聊天记录
function deleteSessionHistory(args) {
  ipcRenderer.send("delete-chat-all-from-table", { ...args });
}
// 删除左侧会话
function deleteSessionGroud(args) {
  ipcRenderer.send("delete-session-group", { ...args });
}
// 更新会话列表中的某一项
function updateChartItem(args) {
  ipcRenderer.send("update-chart-item", { ...args });
}

function getSessionList() {
  ipcRenderer.send("get-session-list");
}
export {
  sendMessage,
  changeSessionTable,
  insertImageChat,
  insertFileChat,
  insertFileChatSync,
  deleteChatFromTable,
  updateSessionobj,
  deleteSessionHistory,
  updateChartItem,
  deleteSessionGroud,
  changeSessionTableDist,
  addSessionColumn,
  updateSessionTable,
  getSessionList,
};
