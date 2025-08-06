import { ipcMain } from 'electron'
import { UserStoreManager } from '../user-store'
import { store } from "../ele-store.js";

let userStore = null
ipcMain.on("initUserStore",(e,id)=>{
    let userId = id || store.get(`state.userInfo.id`);
    const storeName = `user_config_${userId}`
    userStore = new UserStoreManager(storeName)
    userStore.updateState('userId',userId)
})

//全局数据存储与读取
ipcMain.on('update-user-state', (event, attribute,data) => {
    userStore.updateState(attribute, data)
})
ipcMain.handle('update-user-state-sync', (event, attribute, data) => {
    userStore.updateState(attribute, data)
})
ipcMain.handle('get-user-state', (event, attribute) => {
    return userStore.getState(attribute)
})
export { userStore }