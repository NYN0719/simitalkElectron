import { ipcMain } from "electron";
import windowManager from "../utils/windowManager.js";
import CollectionManager from "../SQLite/collectionManager";

// 聊天预览窗口配置
const chatPreviewWindowOptions = {
  width: 800,
  height: 600,
  minWidth: 600,
  minHeight: 400,
  resizable: true,
  maximizable: true,
  minimizable: true,
  closable: true,
  alwaysOnTop: false,
  frame: true,
  backgroundColor: '#f7f7f7',
  autoHideMenuBar: true,
  titleBarStyle: 'hidden',
  titleBarOverlay: process.platform !== "darwin" ? {
    color: "#00000000",
    height: 30
  } : {
    color: "transparent",
  },
  fullscreenable: false,
  parent: null,
};

// 打开聊天预览窗口
ipcMain.on("open-chat-preview-window", (event, chatData) => {
  const { chatId, title } = chatData;
  
  // 使用窗口管理器创建聊天预览窗口
  windowManager.createWindow(
    'chat-preview', // 窗口唯一标识名
    chatPreviewWindowOptions,
    'chatPreview', // 路由路径
    { 
      chatId: chatId,
      title: title || ''
    }
  );
});

// 获取收藏的聊天消息
ipcMain.handle("get-collected-chat-messages", async (event, chatId) => {
  try {
    // 使用已导入的收藏管理器
    
    // 根据ID获取收藏记录
    const collectionItem = await CollectionManager.getCollectionById(parseInt(chatId));
    
    if (!collectionItem) {
      console.log('未找到收藏记录:', chatId);
      return { messages: [], data: {}, nowSession: {} };
    }

    // 解析聊天记录
    let messages = [];
    if (collectionItem.chatContent) {
      try {
        messages = JSON.parse(collectionItem.chatContent);
        if(Array.isArray(messages)){
          messages.forEach((message) => {
            // 补充缺失字段
            if(!message.downloadStatus){
              message.downloadStatus = 'silence'
              message.localUrl = message.localUrl??''
            }
            // isNaN 判断是否为数字，因为之前消息表结构有过这个字段，所以需要重新定义一下
            if(!message.videoImageDownloadStatus||!isNaN(message.videoImageDownloadStatus)){
              message.videoImageDownloadStatus = 'silence'
              message.videoImageLocalUrl = message.videoImageLocalUrl??''
            }
          });
        }
      } catch (error) {
        console.error('解析聊天记录失败:', error);
        messages = [];
      }
    }

    // 构造返回数据
    const result = {
      messages: messages,
      data: {
        collectionItem: collectionItem
      }
    };
    
    return result;
  } catch (error) {
    console.error('获取聊天记录失败:', error);
    return { messages: [], data: {} };
  }
});
const getChatPreviewWindow = () => {
  return windowManager.getWindow('chat-preview')
}

export {
  getChatPreviewWindow
}