const { ipcRenderer } = window.electron
function setState(newGlobal, attribute) {
	ipcRenderer.send('update-state', newGlobal, attribute)
}
function getState(attribute) {
	return new Promise((resolve, reject) => {
		ipcRenderer.send('get-state', attribute)
		window.api.getStateReply((event, result) => {
			resolve(result)
		})
	})
}

export { setState, getState }
