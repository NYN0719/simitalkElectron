import { ipcRenderer,contextBridge } from "electron"

const _stat = {
    push(eventName, value, extraData = {}) {
        ipcRenderer.send("_stat", {
            method: "push",
            data: {
                eventName,
                value,
                ...extraData
            }
        })
    },
    init(){
        ipcRenderer.send("_stat", {
            method: "init"
        })
    }
}


if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('_stat', _stat)
    } catch (error) {
        console.error(error)
    }
} else {
    window._stat = _stat
}