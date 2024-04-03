<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'

import { useAsyncData } from '@/api'
import { useGlobal } from '@/store'
import { generateSignature } from '@/common/utils'

import chatListItem from '@/components/chatListItem.vue'
// router钩子，返回路由器实例
const router = useRouter()

const { ipcRenderer } = window.electron

// 登录
const goto = path => {
	router.push(path)
}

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

//测试socket
const testSocket = () => {
	const { state: global } = useGlobal()
	const timestamp = new Date().getTime()
	let Authorization = global.token ? `Bearer ${global.token}` : ''
	const config = {
		headers: {
			timestamp,
			signature: generateSignature({}, Authorization, timestamp),
			Authorization,
		},
	}
	console.log('config==>', config)
	ipcRenderer.send('createWebSocket', config)
}

//接口测试
async function test() {
	const { state: global } = useGlobal()
	const reData = {
		userId: global.userInfo.id,
		userSex: 1,
	}
	const userUpdateUserSexObj = await useAsyncData('userUpdateUserSex', reData)
	console.log('userUpdateUserSexObj==>', userUpdateUserSexObj)
}

//窗口可拖动
const isDragging = ref(false)
const dragBarwidth = ref(2)
const startX = ref(0)
const startWidth = ref(0)
const sidebarWidth = ref(260)
const startDrag = event => {
	isDragging.value = true
	startX.value = event.pageX || event.touches[0].pageX
	startWidth.value = sidebarWidth.value

	document.addEventListener('mousemove', doDrag)
	document.addEventListener('touchmove', doDrag)
	document.addEventListener('mouseup', stopDrag)
	document.addEventListener('touchend', stopDrag)
}
const doDrag = event => {
	if (isDragging.value) {
		document.body.style.cursor = 'url("../../assets/images/svg/cursor-left-right.svg") 16 16,move'
		const pageX = event.pageX || event.touches[0].pageX
		const offset = startX.value - pageX
		startWidth.value - offset > 400 ? (sidebarWidth.value = 400) : (sidebarWidth.value = Math.max(220, startWidth.value - offset))
	}
}
const stopDrag = () => {
	isDragging.value = false
	document.body.style.cursor = 'default'
	document.removeEventListener('mousemove', doDrag)
	document.removeEventListener('touchmove', doDrag)
	document.removeEventListener('mouseup', stopDrag)
	document.removeEventListener('touchend', stopDrag)
}
</script>

<template>
	<div class="home">
		<div class="sidebar" :style="{ width: `${sidebarWidth}px` }">
			<div class="sidebar-top">
				<el-icon @click="testSocket" class="el-icon-menu"><Expand /></el-icon>
				<el-input v-model="input" :prefix-icon="Search" class="sidebar-top-search" placeholder="Search" />
			</div>
			<ul class="chat-list">
				<chatListItem v-for="item in 6" />
			</ul>
		</div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="main" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }">
			<p>Select a chat to start messaging</p>
		</div>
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
	.sidebar {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		max-width: 400px;
		height: 100%;
		background-color: #fff;
		.sidebar-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			width: 100%;
			padding: 12px;
			box-sizing: border-box;
			.el-icon-menu {
				width: 1.5em;
				height: 1.5em;
				cursor: pointer;
			}
			.sidebar-top-search {
				margin-left: 12px;
			}
		}
		.chat-list {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: flex-start;
			height: calc(100% - 56px);
			width: 100%;
		}
	}
	.drag-bar {
		width: 2px;
		height: 100%;
		background-color: rgba(255, 255, 255, 0.8);
		cursor:
			url('../../assets/images/svg/cursor-left-right.svg') 16 16,
			move;
	}
	.main {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
		white-space: nowrap; /*让文字不换行*/
		overflow: hidden; /*超出要隐藏*/
		P {
			padding: 6px 10px;
			color: #fff;
			border-radius: 16px;
			line-height: 20px;
			font-size: 14px;
			background-color: rgba(0, 0, 0, 0.3);
		}
	}
}
</style>
