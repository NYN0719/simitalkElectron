import { contextBridge,ipcRenderer } from 'electron'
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
      uploadId: data.uploadId||Date.now(),
      filePath: data.filePath,
      fileName: data.fileName,
      chunkSize: data.chunkSize||5 * 1024 * 1024,
    });
  },
  uploadImage: (data) => {
    return ipcRenderer.invoke('upload-image-for-h5', {
      uploadId: data.uploadId||Date.now(),
      filePath: data.filePath,
      fileName: data.fileName,
      chunkSize: data.chunkSize||5 * 1024 * 1024,
    });
  },
  reportWindow: async (data) => {
    const { callback,...rest } = data;
    ipcRenderer.send('report-window', rest);
    const responseHandler = (event, response) => {
      if (callback && typeof callback === 'function') {
        callback(response);
      }
      // 移除事件监听器，避免内存泄漏
      ipcRenderer.removeListener('report-window-response', responseHandler);
    };
    ipcRenderer.on('report-window-response', responseHandler);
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

