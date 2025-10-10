const Store = require('electron-store')
import { app } from "electron";
const path = require("path");
import packageJSON from '../../package.json'
const appName = import.meta.env.VITE_APP_NAME
// 创建一个新的 Store 实例，传入一个唯一的名字
const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development"
const userDataPath = isDev
	? path.join(app.getPath('appData'), `${appName}Dev`)
	: path.join(app.getPath('appData'), appName);

const store = new Store({
	cwd: userDataPath
});

// 设置版本号
// const packageVersion = process.env.npm_package_version || '5.5.0';
const packageVersion = packageJSON.version || '5.5.0';
store.set('appVersion', packageVersion)

function getState(event, attribute) {
	let reData = null
	if (attribute) {
		reData = store.get(`${attribute}`)
		return reData
	} else {
		reData = store.get(`state`)
		return reData ?? { userInfo: null }
	}
}
function updateState(event, data, attribute) {
	if (attribute) {
    if(isEmpty(data)){
      store.delete(`${attribute}`)
    }else{
		  store.set(`${attribute}`, data)
    }
	} else {
    if(isEmpty(data)){
      store.delete(`state`)
    }else{
		  store.set(`state`, data)
    }
	}
}
function updateStateNoFilter(event, data, attribute) {
  if (attribute) {
    store.set(`${attribute}`, data)
  } else {
    store.set(`state`, data)
  }
}

function isEmpty(value) {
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

export { store, updateState, getState,updateStateNoFilter }
