// 将消息及文件等等存至本地json里 
const { ipcRenderer } = window.electron
function setState(newGlobal, attribute) {
  try {
    // 如果是声音设置，确保是布尔值
    if (attribute === 'notificationSound' && typeof newGlobal !== 'boolean') {
      throw new Error('声音设置必须是布尔值')
    }
    ipcRenderer.send('update-state', newGlobal, attribute)
  } catch (error) {
    console.error('存储状态失败:', error)
    throw error
  }
}

async function setStateSync(newGlobal, attribute) {
  await ipcRenderer.invoke('update-state-sync', newGlobal, attribute)
}
// 不过滤为空的数据
async function setStateSyncNoFilter(newGlobal, attribute) {
  await ipcRenderer.invoke('update-state-sync-no-filter', newGlobal, attribute)
}

async function getState(attribute) {
  return new Promise((resolve, reject) => {
    ipcRenderer.invoke('get-state', attribute).then(res => {
      resolve(res)
    })
  })
}

async function getUserInfo() {
  const global = await getState()
  return global.userInfo
}

export { setState, getState, getUserInfo, setStateSync, setStateSyncNoFilter }
