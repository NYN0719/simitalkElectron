import { contextBridge, ipcRenderer } from 'electron'

// 自定义的主进程方法API
const thirdPartyAPI = {
  getToken: () => {
    return ipcRenderer.invoke('get-token')
  },
  getUserInfo: () => {
    return ipcRenderer.invoke('get-user-info')
  },
  focusMainWindow: () => {
    ipcRenderer.send('focus-main-window')
  },
  uploadFile: (data) => {
    return ipcRenderer.invoke('start-common-upload-file', {
      uploadId: data.uploadId || Date.now(),
      filePath: data.filePath,
      fileName: data.fileName,
      chunkSize: data.chunkSize || 5 * 1024 * 1024,
    });
  },
  uploadImage: (data) => {
    return ipcRenderer.invoke('upload-image-for-h5', {
      uploadId: data.uploadId || Date.now(),
      filePath: data.filePath,
      fileName: data.fileName,
      chunkSize: data.chunkSize || 5 * 1024 * 1024,
    });
  },
  reportWindow: (data) => {
    const { callback, ...rest } = data;
    ipcRenderer.send('report-window', rest);
    ipcRenderer.removeAllListeners('report-window-response');
    if (typeof callback === 'function') {
      ipcRenderer.once('report-window-response', (event, response) => {
        callback(response);
      });
    }
  },
  // 转发成功后通知 H5 刷新（同举报逻辑，可带回调）
  forwardSuccessRefresh: (data = {}) => {
    const { callback, ...rest } = data;
    ipcRenderer.send('forward-success-refresh-h5', rest);
    ipcRenderer.removeAllListeners('forward-success-refresh-h5-response');
    if (typeof callback === 'function') {
      ipcRenderer.once('forward-success-refresh-h5-response', (event, response) => {
        callback(response);
      });
    }
  },
  forwardWindow: (data) => {
    ipcRenderer.send('forward-window', data)
  },
  openH5DetailWindow: (data) => {
    ipcRenderer.send('open-h5-detail-window', data)
  },
  setUserStore(attribute, data) {
    ipcRenderer.send('update-user-state', attribute, data)
  },
  getUserStore(attribute) {
    return ipcRenderer.invoke('get-user-state', attribute)
  },
  openAdminModule: (options = {}) => {
    return ipcRenderer.invoke('open-admin-module', options)
  },
  // 跳转到对话框
  navigateToChat: (data) => {
    return ipcRenderer.invoke('navigate-to-chat', data)
  },
  // 打开协议弹窗（添加好友/加入群聊）
  // H5需要传递加密后的参数，格式如：
  // { chatId: "加密后的用户ID" } 或 { groupChatId: "加密后的群组ID" }
  openProtocolModal: (encryptedData) => {
    return ipcRenderer.invoke('open-protocol-modal', encryptedData)
  },
  // 直接暴露 ipcRenderer 的方法到顶层
  ipcRendererOn: (channel, listener) => {
    return ipcRenderer.on(channel, listener);
  },
  getVideoInfo: (data) => {
    return ipcRenderer.invoke('get-video-info', data)
  },
  getWebLinkInfo: (data) => {
    return ipcRenderer.invoke('get-web-link-info', data)
  },
  // 获取好友列表
  getFriendList: () => {
    return ipcRenderer.invoke('get-friend-list')
  },
  refreshGroupList: () => {
    // 通知主进程 刷新群组列表
    ipcRenderer.send('refresh-group-list-to-main');
  },
  updateFriendStatus: (userId, data) => {
    // 通知主进程 更新好友状态
    ipcRenderer.send("updateFriendStatus", userId, data);
  },
  // 打开编辑个人资料弹窗
  openEditProfile: () => {
    return ipcRenderer.invoke('open-edit-profile')
  }
}

// 使用contextBridge将Electron API和自定义的主进程方法API暴露给渲染进程页面。
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('thirdPartyAPI', thirdPartyAPI)
  } catch (error) {
    console.error(error)
  }
} else {
  window.thirdPartyAPI = thirdPartyAPI
}

