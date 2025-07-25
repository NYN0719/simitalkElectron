// 和用户绑定的配置文件，存储用户信息，群开关，会话read时间等
const { ipcRenderer } = window.electron
function setUserState(attribute, data) {
  try {
    ipcRenderer.send('update-user-state', attribute, data)
  } catch (error) {
    console.error('存储状态失败:', error)
    throw error
  }
}

async function setUserStateSync(attribute, data) {
  await ipcRenderer.invoke('update-user-state-sync', attribute, data)
}

async function getUserState(attribute) {
  return new Promise((resolve, reject) => {
    ipcRenderer.invoke('get-user-state', attribute).then(res => {
      resolve(res)
    })
  })
}



export { setUserState, getUserState, setUserStateSync }
