<script setup>
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import draggableRegion from '@/components/draggableRegion.vue'
import homeMain from '@/components/homeMain.vue'
import friendList from '@/components/friendList.vue'

const { ipcRenderer } = window.electron

// 获取Electron版本号 - 给主进程发送消息并异步等待结果
const getElectronVersion = () => {
	ipcRenderer.invoke('getElectronVersion').then(result => {
		ElMessageBox.alert(result, 'Electron版本号', {
			confirmButtonText: 'OK',
		})
	})
}

//切换nav
const navIndex = ref(1)
const toNav = e => {
	navIndex.value = e
}
</script>

<template>
	<div class="home">
		<draggable-region @to-nav="toNav"></draggable-region>
		<home-main v-if="navIndex === 1"></home-main>
		<friend-list v-if="navIndex === 2"></friend-list>
	</div>
</template>

<style scoped lang="less">
.home {
	position: absolute;
	top: 0;
	bottom: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	background: linear-gradient(#f48c8d, #f4c58d);
	overflow: hidden;
}
</style>
