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
    const { callback } = data;
    const res = await ipcRenderer.invoke('report-window', data);
    if (callback && typeof callback === 'function') {
      callback(res);
    }
    return;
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

