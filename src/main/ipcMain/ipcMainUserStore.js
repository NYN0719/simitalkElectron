import { ipcMain } from 'electron'
import { UserStoreManager } from '../user-store'

let userStore = null
ipcMain.on("initUserStore",(e,id)=>{
    const storeName = `user_config_${id}`
    userStore = new UserStoreManager(storeName)
    userStore.updateState('','userId',id)
})

//全局数据存储与读取
ipcMain.on('update-user-state', (event, attribute,data) => {
    userStore.updateState(event, attribute, data)
})
ipcMain.handle('update-user-state-sync', (event, attribute, data) => {
    userStore.updateState(event, attribute, data)
})
ipcMain.handle('get-user-state', (event, attribute) => {
    return userStore.getState(event, attribute)
})
export { userStore }