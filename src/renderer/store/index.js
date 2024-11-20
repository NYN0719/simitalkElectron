// 将消息及文件等等存至本地json里 
const { ipcRenderer } = window.electron
function setState(newGlobal, attribute) {
  ipcRenderer.send('update-state', newGlobal, attribute)
}

async function setStateSync(newGlobal, attribute) {
  await ipcRenderer.invoke('update-state-sync', newGlobal, attribute)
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

export { setState, getState, getUserInfo, setStateSync }
