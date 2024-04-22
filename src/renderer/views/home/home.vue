<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { md5 } from 'js-md5'

import { useAsyncData } from '@/api'
import { setState, getState } from '@/store'
import { debounce } from '@/common/utils'

import getHeader from '@/common/utils/getHeader'
import chatListItem from '@/components/chatListItem.vue'
import notificationList from '@/components/notificationList.vue'
import Login from '../login/login.vue'
// router钩子，返回路由器实例
const router = useRouter()
const searchText = ref('')

const { ipcRenderer } = window.electron
const { proxy } = getCurrentInstance()
const $message = proxy?.$message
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

// 获取用户个人信息
const userInfo = ref({})
async function getUserInfo() {
	const global = await getState()
	userInfo.value = Object.assign({}, global.userInfo)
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

//打开菜单
const drawer = ref(false)
const innerDrawer = ref(false)
const openMenu = () => {
	drawer.value = true
	getFriendReqList()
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
			logout()
			break
		default:
			break
	}
}

//搜索并添加好友
const addFriendDialogTableVisible = ref(false) //搜索好友对话框
const sendAddFriendDialogTableVisible = ref(false) //发送添加好友对话框
const keyWord = ref('') //搜索好友的关键词
const greetWord = ref('') //添加好友时给好友发送的问候语
const notesWord = ref('') //添加好友时给好友设置的备注
const addFriendSearchResultList = ref([]) //搜索结果list
const friendUserId = ref(-99)
const fnkeyWordChange = async val => {
	const global = await getState()
	const reData = {
		myUserId: global.userInfo.id,
		searchContent: val,
	}
	const userInfoByUserNameOrUserAccountObj = await useAsyncData('userInfoByUserNameOrUserAccount', reData)
	addFriendSearchResultList.value = userInfoByUserNameOrUserAccountObj.content.list
}
const keyWordChange = debounce(fnkeyWordChange, 500)

const addFriend = async () => {
	if (friendUserId.value == -99) {
		cancelAddFriend()
		return false
	}
	const reData = {
		userId: userInfo.value.id,
		friendUserId: friendUserId.value,
		reqContent: greetWord.value,
		friendMarkName: notesWord.value,
	}
	const userAddFriendObj = await useAsyncData('userAddFriend', reData)
	if (userAddFriendObj.resultCode === '200') {
		$message.success('已发送')
		cancelAddFriend()
	} else {
		$message.error(userAddFriendObj.resultDesc)
	}
}

// 取消添加好友弹窗
const cancelAddFriend = () => {
	sendAddFriendDialogTableVisible.value = false
	greetWord.value = ''
	notesWord.value = ''
}

//获取好友请求列表
const notificationListObj = ref([])
const getFriendReqList = async () => {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
	console.log('userFriendReqList==>', userFriendReqListObj)
	if (userFriendReqListObj.resultCode === '200') {
		notificationListObj.value = userFriendReqListObj.content.data
	}
}

//退出登录
const logout = () => {
	ElMessageBox.confirm('确认退出登录？', '提示', {
		confirmButtonText: '确定',
		cancelButtonText: '取消',
		type: 'warning',
	})
		.then(e => {
			setState({}, 'state')
			router.push({ name: 'login', replace: true })
		})
		.catch(e => {
			console.log(e)
		})
}
// 生命周期-挂载
onMounted(() => {
	getUserInfo()
})

const testApi = async () => {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userRiendListObj = await useAsyncData('userRiendList', reData)
	console.log(userRiendListObj)
}
</script>

<template>
	<div class="home">
		<div class="draggable-region" style="-webkit-app-region: drag"></div>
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
			<p @click="testApi">Select a chat to start messaging</p>
		</div>
		<!-- 菜单组件 -->
		<el-drawer v-model="drawer" direction="ltr" :with-header="false" class="menu-drawer">
			<template #default>
				<div class="menu-box">
					<div class="userinfo">
						<el-image class="img-head" :src="userInfo.userHeadUrl" fit="cover" />
						<p class="username">{{ userInfo.userNick }}</p>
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
							<span class="badge">99+</span>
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
							<notification-list :notificationListObj="notificationListObj"></notification-list>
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
		<el-dialog class="add-friend-dialog" style="border-radius: 20px" v-model="addFriendDialogTableVisible" title="搜索并添加好友">
			<el-input
				v-model="keyWord"
				class="addFriend-search"
				placeholder="请输入关键字"
				prefix-icon="Search"
				@input="keyWordChange"
			></el-input>
			<ul class="add-friend-list">
				<li v-for="item in addFriendSearchResultList">
					<el-image class="img-head" :src="item.userHeadUrl" fit="cover" />
					<div>
						<p class="username">{{ item.userNick }}</p>
						<el-tooltip :content="item.userSign" placement="bottom" effect="light" v-if="item.userSign">
							<p class="userdesc">{{ item.userSign }}</p>
						</el-tooltip>
					</div>
					<el-button
						type="success"
						round
						class="notification-btn"
						@click="(sendAddFriendDialogTableVisible = true), (friendUserId = item.userId)"
						>+ 添加好友</el-button
					>
				</li>
			</ul>
			<el-dialog v-model="sendAddFriendDialogTableVisible" title="发送好友申请信息" append-to-body align-center>
				<el-space direction="vertical" alignment="start">
					<el-input v-model="greetWord" placeholder="跟新朋友打个招呼吧！">
						<template #prepend>问候</template>
					</el-input>
					<el-input v-model="notesWord" placeholder="设置好友备注">
						<template #prepend>备注</template>
					</el-input>
				</el-space>
				<template #footer>
					<div class="dialog-footer">
						<el-button @click="cancelAddFriend">取消</el-button>
						<el-button type="primary" @click="addFriend"> 发送 </el-button>
					</div>
				</template>
			</el-dialog>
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
	.draggable-region {
		width: 20px;
		height: 100%;
		background-color: #333;
	}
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
		.badge {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 20px;
			font-size: 12px;
			color: #ff0000;
			border-radius: 50%;
			text-align: center;
			line-height: 18px;
			margin-left: 5px;
		}
	}
	.add-friend-dialog {
		.addFriend-search {
			margin-bottom: 16px;
		}
		.add-friend-list {
			width: 100%;
			height: 360px;
			overflow-y: scroll;
			li {
				display: flex;
				align-items: center;
				justify-content: space-between;
				margin-bottom: 10px;
				.img-head {
					width: 50px;
					height: 50px;
					border-radius: 50%;
					margin-right: 10px;
				}
				div {
					display: flex;
					flex-direction: column;
					align-items: flex-start;
					justify-content: space-around;
					width: 240px;
					height: 50px;
					.username {
						font-size: 14px;
						font-weight: 600;
						color: #000;
					}
					.userdesc {
						font-size: 14px;
						color: #999;
						text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
						white-space: nowrap; /*让文字不换行*/
						overflow: hidden; /*超出要隐藏*/
					}
				}
			}
		}
	}
}
</style>
<style>
.el-drawer__body {
	padding: 0 !important;
}
</style>
