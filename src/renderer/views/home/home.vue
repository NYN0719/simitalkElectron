<script setup>
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import draggableRegion from '@/components/draggableRegion.vue'
import homeMain from '@/components/homeMain.vue'

const { ipcRenderer } = window.electron

// 读取目录文件列表
const readDir = () => {
	// 给主进程发送消息
	ipcRenderer.send('readDir', { msg: 'test' })
	// 通过preload接收主进程的回调信息
	window.api.readDirReply((event, result) => {
		if (!result.canceled) {
			console.log(result)
		} else {
			console.log('取消选择操作。')
		}
	})
}

// 获取Electron版本号 - 给主进程发送消息并异步等待结果
const getElectronVersion = () => {
	ipcRenderer.invoke('getElectronVersion').then(result => {
		ElMessageBox.alert(result, 'Electron版本号', {
			confirmButtonText: 'OK',
		})
	})
}
</script>

<template>
	<div class="home">
		<draggable-region></draggable-region>
		<home-main></home-main>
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
