<script setup>
import { ref } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { setState,getState } from '@/store'
import sessionList from '@/components/sessionList.vue'
import editor from '@/components/editor.vue'
import chatList from '@/components/chatList.vue'
import { getChatData } from '@/common/utils/ipcRendererEvents'
const { ipcRenderer } = window.electron

const searchText = ref('')
const sessionItem = ref({})
const nowGroupData = ref({})
const initSession = async ()=>{
  const sessionItemObj = await getState('sessionItem')
  if(sessionItemObj && sessionItemObj.thirdID){
    sessionItem.value = sessionItemObj
    if(sessionItemObj.thirdType === 1){
      const groupList = await getState('groupList')
      nowGroupData.value = groupList.flatMap(group => group.data).find(item => item.id === sessionItemObj.thirdID);
    }
  }
}
initSession()
//窗口可拖动
const isDragging = ref(false)
const dragBarwidth = ref(2)
const startX = ref(0)
const startWidth = ref(0)
const sidebarWidth = ref(282)
const startDrag = event => {
	isDragging.value = true
	startX.value = event.pageX || event.touches[0].pageX
	startWidth.value = sidebarWidth.value

	document.addEventListener('mousemove', doDrag,{ passive: true })
	document.addEventListener('touchmove', doDrag,{ passive: true })
	document.addEventListener('mouseup', stopDrag,{ passive: true })
	document.addEventListener('touchend', stopDrag,{ passive: true })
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

const getSessionItem = async (sItem) => {
	sessionItem.value = sItem
  getChatData(sItem)
  setState(JSON.parse(JSON.stringify(sItem)),'sessionItem')
  if(sItem.thirdType === 1){
    const groupList = await getState('groupList')
    nowGroupData.value = groupList.flatMap(group => group.data).find(item => item.id === sItem.thirdID);
  }
}

//根据选择的会话获取聊天记录
const chatListObj = ref({})
ipcRenderer.on('getChatDataResult',async (event,data)=>{
  console.log(data)
  const global = await getState()
  data.forEach(item => {
    item.avatar = (item.msgBelong === 1) ? sessionItem.value.sessionPic : global.userInfo.userHeadUrl;
    item.nickName = (item.msgBelong === 1) ? sessionItem.value.sessionName : '';
  });
  chatListObj.value = data
})

ipcRenderer.on('getGroupChatDataResult',async (event,data)=>{
  console.log(data)
  const groupUsersInfo = await getState('groupUsersInfo')
  const global = await getState()
  data.forEach(item => {
    const obj = groupUsersInfo.reduce((map, element) => {
      map[element.userId] = element;
      return map;
    }, {});
    item.avatar = (item.msgBelong === 1) ? obj[item.senderID].userGroupHead : global.userInfo.userHeadUrl;
    item.nickName = (item.msgBelong === 1) ? obj[item.senderID].userGroupNick : '';
  });
  chatListObj.value = data
})
</script>
<template>
	<div class="homemain">
		<div class="sidebar" :style="{ width: `${sidebarWidth}px` }">
			<div class="sidebar-top">
				<el-input v-model="searchText" :prefix-icon="Search" class="sidebar-top-search" placeholder="Search" />
			</div>
			<sessionList @get-session-item="getSessionItem" :sessionItem="sessionItem"/>
		</div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="main" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }">
			<p class="nochat" v-if="!sessionItem.ID">Select a chat to start messaging</p>
			<div class="main-box" v-else>
				<div class="main-box-top">
					<p class="main-box-top-title">{{ sessionItem.sessionName }}</p>
					<p class="main-box-top-count" v-if="sessionItem.thirdType === 1">{{ `(${nowGroupData.groupCurrenPersonNum})` }}</p>
				</div>
				<div class="main-box-content">
          <chat-list :chatList="chatListObj"></chat-list>
        </div>
				<editor></editor>
			</div>
		</div>
	</div>
</template>
<style scoped>
.homemain {
	display: flex;
	align-items: center;
	justify-content: flex-start;
	width: calc(100% - 64px);
	height: 100%;
	.sidebar {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		max-width: 400px;
		height: 100%;
		background-color: #f7f7f7;
		overflow-y: scroll;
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
		}
	}
	.drag-bar {
		width: 1px;
		height: 100%;
		background-color: #e0e0e0;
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
		.nochat {
			padding: 6px 10px;
			color: #fff;
			border-radius: 16px;
			line-height: 20px;
			font-size: 14px;
			background-color: rgba(0, 0, 0, 0.3);
		}
		.main-box {
			width: 100%;
			height: 100%;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			.main-box-top {
				width: 100%;
				height: 66px;
				background-color: #f3f3f3;
				border-bottom: 1px solid #e0e0e0;
				display: flex;
				align-items: center;
				justify-content: flex-start;
				padding-left: 27px;
				.main-box-top-title {
          line-height: 22px;
					font-weight: 500;
					font-size: 18px;
					color: #1a1a1a;
					max-width: 300px;
					text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
					white-space: nowrap; /*让文字不换行*/
					overflow: hidden; /*超出要隐藏*/
				}
				.main-box-top-count {
					font-weight: 500;
					font-size: 17px;
					color: #1a1a1a;
				}
			}
			.main-box-content {
				width: 100%;
				height: calc(100% - 240px);
				overflow-y: scroll;
				background-color: #f3f3f3;
			}
		}
	}
}
</style>
