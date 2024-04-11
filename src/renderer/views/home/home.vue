<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { md5 } from 'js-md5'

import { useAsyncData } from '@/api'
import { getState } from '@/store'
import { debounce } from '@/common/utils'

import getHeader from '@/common/utils/getHeader'
import chatListItem from '@/components/chatListItem.vue'
import notificationList from '@/components/notificationList.vue'
// router钩子，返回路由器实例
const router = useRouter()
const searchText = ref('')

const { ipcRenderer } = window.electron

//连接socket
const connectSocket = async () => {
	const headers = await getHeader({}, 'socket')
	ipcRenderer.send('createWebSocket', { headers })
}
connectSocket()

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
	const global = await getState()
	console.log('global==>', global)
	const reData = {
		userId: global.userInfo.id,
		messageType: 8,
	}
	const userUnreadmessagecountObj = await useAsyncData('userUnreadmessagecount', reData)
	console.log('userUnreadmessagecount==>', userUnreadmessagecountObj)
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

//openMenu
const drawer = ref(false)
const innerDrawer = ref(false)
const openMenu = () => {
	drawer.value = true
}
const handleSelect = (key, keyPath) => {
	console.log(key, keyPath)

	switch (key) {
		case '1':
			//编辑个人资料
			break
		case '2':
			//添加好友
			addFriendDialogTableVisible.value = true
			break
		case '3':
			//消息通知
			innerDrawer.value = true
			break
		case '4':
			//设置
			break
		case '5':
			//退出登录
			break
		default:
			break
	}
}

//搜索并添加好友
const addFriendDialogTableVisible = ref(false)
const keyWord = ref('')
const fnkeyWordChange = async val => {
	const global = await getState()
	const reData = {
		myUserId: global.userInfo.id,
		searchContent: val,
	}
	const userInfoByUserNameOrUserAccountObj = await useAsyncData('userInfoByUserNameOrUserAccount', reData)
	console.log('userInfoByUserNameOrUserAccount==>', userInfoByUserNameOrUserAccountObj.content.list)
}
const keyWordChange = debounce(fnkeyWordChange, 500)
</script>

<template>
	<div class="home">
		<div class="sidebar" :style="{ width: `${sidebarWidth}px` }">
			<div class="sidebar-top">
				<el-icon class="el-icon-menu" @click="openMenu"><Expand /></el-icon>
				<el-input v-model="searchText" :prefix-icon="Search" class="sidebar-top-search" placeholder="Search" />
			</div>
			<ul class="chat-list">
				<chatListItem v-for="item in 6" />
			</ul>
		</div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="main" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }">
			<p @click="test">Select a chat to start messaging</p>
		</div>
		<!-- 菜单组件 -->
		<el-drawer v-model="drawer" direction="ltr" :with-header="false" class="menu-drawer">
			<template #default>
				<div class="menu-box">
					<div class="userinfo">
						<el-image class="img-head" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg" fit="cover" />
						<p class="username">十万个为什么</p>
					</div>
					<el-menu @select="handleSelect" active-text-color="#303133">
						<el-menu-item index="1">
							<el-icon><EditPen /></el-icon>
							<span>编辑个人资料</span>
						</el-menu-item>
						<el-menu-item index="2">
							<el-icon><User /></el-icon>
							<span>添加好友</span>
						</el-menu-item>
						<el-menu-item index="3">
							<el-icon><Bell /></el-icon>
							<span>通知提醒</span>
						</el-menu-item>
						<el-menu-item index="4">
							<el-icon><setting /></el-icon>
							<span>设置</span>
						</el-menu-item>
						<el-menu-item index="5">
							<el-icon><SwitchButton /></el-icon>
							<span>退出登录</span>
						</el-menu-item>
					</el-menu>
					<el-drawer v-model="innerDrawer" size="70%" title="通知提醒" :append-to-body="true" class="notification-drawer">
						<template #default>
							<notification-list></notification-list>
						</template>
					</el-drawer>
				</div>
			</template>
			<template #footer>
				<span>version:2.1.0</span>
			</template>
		</el-drawer>
		<!-- 菜单组件 -->

		<!-- 搜索并添加好友弹窗 -->
		<el-dialog v-model="addFriendDialogTableVisible" title="搜索并添加好友">
			<el-input v-model="keyWord" placeholder="请输入关键字" prefix-icon="Search" @input="keyWordChange"></el-input>
			<ul class="friend-list">
				<li></li>
			</ul>
		</el-dialog>
		<!-- 搜索并添加好友弹窗 -->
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
	.menu-drawer {
		.userinfo {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			justify-content: center;
			width: 100%;
			border-bottom: 1px solid rgba(0, 0, 0, 0.1);
			box-sizing: border-box;
			padding: 16px;
			.img-head {
				width: 60px;
				height: 60px;
				border-radius: 50%;
			}
			.username {
				color: #171717;
				font-weight: 600;
				font-size: 15px;
				margin-top: 16px;
			}
		}
	}
	.friend-list {
		width: 100%;
		height: 360px;
		background: #333;
	}
}
</style>
<style>
.el-drawer__body {
	padding: 0 !important;
}
</style>
