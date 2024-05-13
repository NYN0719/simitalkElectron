const Store = require('electron-store')

// 创建一个新的 Store 实例，传入一个唯一的名字
const store = new Store()

// 设置版本号
const packageVersion = process.env.npm_package_version;
store.set('appVersion', packageVersion)

function getState(event, attribute) {
	let reData = null
	if (attribute) {
		reData = store.get(`${attribute}`)
	} else {
		reData = store.get(`state`)
	}
	// 将处理结果返回给渲染进程
	event.reply('getState-reply', reData)
}
function updateState(event, data, attribute) {
	if (attribute) {
		store.set(`${attribute}`, data)
	} else {
		store.set('state', data)
	}
}

export { store, updateState, getState }
