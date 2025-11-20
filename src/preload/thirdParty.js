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

