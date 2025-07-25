const Store = require('electron-store')
import { app } from "electron";
const path = require("path");
const appName = import.meta.env.VITE_APP_NAME
// 创建一个新的 Store 实例，传入一个唯一的名字
const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development"
const userDataPath = isDev
	? path.join(app.getPath('appData'), `${appName}Dev`)
	: path.join(app.getPath('appData'), appName);


class UserStoreManager {
  userStore = null
  constructor(nameId) {
    this.userStore = new Store({
      cwd: userDataPath,
      name: nameId
    });
  }
   getState(event, attribute) {
    let reData = null
    if (attribute) {
      reData = this.userStore.get(`${attribute}`)
    } else {
      reData = this.userStore.get(`state`)
    }
    return reData
  }
   updateState(event, attribute, data) {
    if (attribute) {
      if(this.isEmpty(data)){
        this.userStore.delete(`${attribute}`)
      }else{
        this.userStore.set(`${attribute}`, data)
      }
    } else {
      if(this.isEmpty(data)){
        this.userStore.delete(`state`)
      }else{
        this.userStore.set(`state`, data)
      }
    }
  }
   updateStateNoFilter(event, attribute, data) {
    if (attribute) {
      this.userStore.set(`${attribute}`, data)
    } else {
      this.userStore.set(`state`, data)
    }
  }
  
   isEmpty(value) {
    if (value === undefined || value === null) {
      // 处理 undefined 和 null
      return true;
    }
    if (Array.isArray(value)) {
      // 判断是否为空数组
      return value.length === 0;
    } else if (value && typeof value === 'object' && value.constructor === Object) {
      // 判断是否为空对象
      return Object.keys(value).length === 0;
    } else if (typeof value === 'string') {
      // 判断是否为空字符串
      return value.trim().length === 0;
    } else {
      // 不是数组、对象或字符串，则不为空
      return false;
    }
  }
}

export { UserStoreManager }

