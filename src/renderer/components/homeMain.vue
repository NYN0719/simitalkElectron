<script setup>
import { ref,computed,watch } from 'vue'
import { getUserInfo } from '@/store'
import { Search } from '@element-plus/icons-vue'
import sessionList from '@/components/sessionList.vue'
import editor from '@/components/editor.vue'
import chatList from '@/components/chatList.vue'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
const { ipcRenderer } = window.electron

const searchText = ref('')
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const nowGroup = computed(() => {
  return ref(chatStore.nowGroup).value;
});
watch(nowSession, async (newValue, oldValue) => {
  let chatList;
  const userInfo = await getUserInfo()
  // 在这里可以执行你想要的逻辑
  if(newValue.thirdType === 0){
    chatList = await ipcRenderer.invoke('getChat',newValue.thirdID)
    chatList.forEach(item => {
      item.avatar = (item.msgBelong === 1) ? newValue.sessionPic : userInfo.userHeadUrl;
      item.nickName = (item.msgBelong === 1) ? newValue.sessionName : userInfo.userName;
    });
    chatStore.setChatList(chatList)
  }else if(newValue.thirdType === 1){
    chatList = await ipcRenderer.invoke('getGroupChat',newValue.thirdID)
    const promises = chatList.map(async item => {
      const groupUserInfo = await ipcRenderer.invoke('getGroupUserInfo', item.senderID, newValue.thirdID);
      if (groupUserInfo.length > 0) {
          item.avatar = (item.msgBelong === 1) ? groupUserInfo[0].userHeadUrl : userInfo.userHeadUrl;
          item.nickName = (item.msgBelong === 1) ? groupUserInfo[0].userNick : userInfo.userName;
      }
      return item;
    });
    const processedChatList = await Promise.all(promises);
    chatStore.setChatList(processedChatList)
  }
  

  
});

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
</script>
<template>
	<div class="homemain">
		<div class="sidebar" :style="{ width: `${sidebarWidth}px` }">
			<div class="sidebar-top">
				<el-input v-model="searchText" :prefix-icon="Search" class="sidebar-top-search" placeholder="Search" />
			</div>
			<sessionList/>
		</div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="main" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }">
			<p class="nochat" v-if="!nowSession.ID">Select a chat to start messaging</p>
			<div class="main-box" v-else>
				<div class="main-box-top">
					<p class="main-box-top-title">{{ nowSession.sessionName }}</p>
					<p class="main-box-top-count" v-if="nowSession.thirdType === 1">{{ `(${nowGroup.groupCurrenPersonNum})` }}</p>
				</div>
				<div class="main-box-content">
          <chat-list></chat-list>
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
