const { ipcRenderer } = window.electron
function setState(newGlobal) {
	ipcRenderer.send('update-state', newGlobal)
}
function getState() {
	return new Promise((resolve, reject) => {
		ipcRenderer.send('get-state', arguments[0] || '')
		window.api.getStateReply((event, result) => {
			resolve(result)
		})
	})
}

export { setState, getState }
