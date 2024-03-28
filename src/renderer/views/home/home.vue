<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { useAsyncData } from '@/api'
import { useGlobal } from '@/store'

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
const sidebarWidth = ref(200)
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
		startWidth.value - offset > 400 ? (sidebarWidth.value = 400) : (sidebarWidth.value = Math.max(150, startWidth.value - offset))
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
				<el-icon @click="test" class="el-icon-menu"><Expand /></el-icon>
				<el-input v-model="input" :prefix-icon="Search" class="sidebar-top-search" placeholder="Search" />
			</div>
			<ul class="chat-list">
				<li>
					<el-image class="img-head" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg" fit="cover" />
					<div class="chat-list">
						<p>
							<span>十万个为什么</span>
							<span>2020/03/22</span>
						</p>
						<p>
							Upgrade to the latest version to get Telegram Business, free premium giveaways, name and profile colors, improved call
							quality, new features for stories including stories from channels and groups, read time for private messages, plenty of
							battery optimizations and much more.
						</p>
					</div>
				</li>
			</ul>
		</div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="main" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }"></div>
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
		height: 100%;
		text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
		white-space: nowrap; /*让文字不换行*/
		overflow: hidden; /*超出要隐藏*/
	}
}
</style>
