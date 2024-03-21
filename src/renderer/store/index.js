import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useGlobal = defineStore('global', () => {
	const isRouterLoading = ref(false) // 全局loading标志
	const state = ref({
		token: '',
		appVersion: '2.1',
	}) // 全局数据入口

	function changeRouter() {
		isRouterLoading.value = state
	}
	function updateState(param) {
		state.value = param
	}
	return {
		isRouterLoading,
		changeRouter,
		state,
		updateState,
	}
})
