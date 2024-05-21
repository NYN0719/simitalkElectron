<script setup>
import { ref } from 'vue'
import { useAsyncData } from '@/api'
import { setState, getState, getUserInfo } from '@/store'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
const { ipcRenderer } = window.electron
const GROUPTITLEMAP = {
  'isMaster':'我拥有的群',
  'isDeputyMaster':'我管理的群',
  'isUser':'我加入的群'
}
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

//好友列表
const friendList = ref([])
//群列表
const groupList = ref([])
//被选中好友、群
const selectedfriend = ref({})

const initFriendList = async ()=>{
  const fiendListObj = await getState('fiendList')
  const groupListObj = await getState('groupList')
  const selectedfriendObj = await getState('selectedfriend')
  if(fiendListObj && fiendListObj.length > 0){
    friendList.value = fiendListObj
  }
  if(groupListObj && groupListObj.length > 0){
    groupList.value = groupListObj
  }
  if(selectedfriendObj && selectedfriendObj.userId){
    selectedfriend.value = selectedfriendObj
  }
}
initFriendList()

const selectFriend = async (item)=>{
  const obj = JSON.parse(JSON.stringify(item))
  if(obj.id){
    const global = await getState()
    const reData = {
      userId: global.userInfo.id,
      groupId:obj.id,
      orderName:4
    }
    const groupGetGroupUserByOrderObj = await useAsyncData('groupGetGroupUserByOrder',reData)
    obj.groupUser = groupGetGroupUserByOrderObj.content.data
  }
  selectedfriend.value = obj
  setState(obj,'selectedfriend')
}

const sendMsg = async (chartType)=>{
  const thirdID = chartType === 0 ? selectedfriend.value.userId : selectedfriend.value.id
  const sessionItem = {
    thirdID: thirdID,
    thirdType:chartType,
    sessionPic:chartType === 0 ? selectedfriend.value.userHeadUrl : selectedfriend.value.groupHeadUrl,
    sessionName:chartType === 0 ? selectedfriend.value.markName || selectedfriend.value.userNick : selectedfriend.value.groupName,
    isTop:0,
    sessionContent:'',
    sessionTime:new Date().getTime(),
    unreadNum:0,
    show:0
  }
  chatStore.setNavInd(1)
  ipcRenderer.send('insertOrReplaceSessionToTable',sessionItem)
  chatStore.setNowSession(Object.assign({ID:9999},sessionItem))
  if(chartType === 1){
    const groupList = await getState('groupList')
    const nowGroup = groupList.flatMap(group => group.data).find(item => item.id === thirdID);
    chatStore.setNowGroup(nowGroup)
  }



  const userInfo = await getUserInfo()
  // 在这里可以执行你想要的逻辑
  if(chartType === 0){
    const chatList = await ipcRenderer.invoke('getChat',thirdID)
    chatList.forEach(item => {
      item.avatar = (item.msgBelong === 1) ? selectedfriend.value.sessionPic : userInfo.userHeadUrl;
      item.nickName = (item.msgBelong === 1) ? selectedfriend.value.sessionName : userInfo.userName;
    });
    chatStore.setChatList(chatList)
  }else if(chartType === 1){
    const chatList = await ipcRenderer.invoke('getGroupChat',thirdID)
    const promises = chatList.map(async item => {
      const groupUserInfo = await ipcRenderer.invoke('getGroupUserInfo', item.senderID, thirdID);
      if (groupUserInfo.length > 0) {
          item.avatar = (item.msgBelong === 1) ? groupUserInfo[0].userHeadUrl : userInfo.userHeadUrl;
          item.nickName = (item.msgBelong === 1) ? groupUserInfo[0].userNick : userInfo.userName;
      }
      return item;
    });
    const processedChatList = await Promise.all(promises);
    chatStore.setChatList(processedChatList)
  }




}


</script>
<template>
	<div class="friendList">
		<div class="list-box" :style="{ width: `${sidebarWidth}px` }">
      <ul class="friend-list">
        <li v-for="item in groupList" :key="item.title">
          <p class="list-title" v-if="item.data.length > 0">{{ GROUPTITLEMAP[item.title] }}</p>
          <div :class="{'friend-list-box' : true,'friend-list-box-act':data.id === selectedfriend.id}" v-for="data in item.data" :key="data.userId" @click="selectFriend(data)">
            <div class="header-box">
              <el-image class="header" :src="data.groupHeadUrl"/>
            </div>
            <p class="nick-name">{{ data.groupName }}</p>
          </div>
        </li>
        <li v-for="item in friendList" :key="item.friendNickLetter">
          <p class="list-title">{{ item.friendNickLetter }}</p>
          <div :class="{'friend-list-box' : true,'friend-list-box-act':data.userId === selectedfriend.userId}" v-for="data in item.data" :key="data.userId" @click="selectFriend(data)">
            <div class="header-box">
              <el-image class="header" :src="data.userHeadUrl"/>
            </div>
            <p class="nick-name">{{ data.markName || data.userNick }}</p>
          </div>
        </li>
      </ul>
    </div>
		<div class="drag-bar" @mousedown="startDrag" @touchstart="startDrag" :style="{ width: `${dragBarwidth}px` }"></div>
		<div class="friend-detail" :style="{ width: `calc(100% - ${sidebarWidth + dragBarwidth}px)` }">
      <div class="friend-box" v-if="selectedfriend.userId">
        <el-image :src="selectedfriend.userHeadUrl" class="img-header"/>
        <p>{{ selectedfriend.userId }}</p>
        <p>{{ selectedfriend.markName || selectedfriend.userNick }}</p>
        <p class="group-send-btn"  @click="sendMsg(0)">发消息</p>
      </div>
      <div class="group-box" v-if="selectedfriend.id">
        <p class="title">{{ `${ selectedfriend.groupName } (${selectedfriend.groupCurrenPersonNum})` }}</p>
        <ul class="group-user-list">
          <li v-for="item in selectedfriend.groupUser" :key="item.userId">
            <el-image :src="item.userHeadUrl" class="img-header"/>
            <p>{{ item.userNick }}</p>
          </li>
        </ul>
        <p class="group-send-btn" @click="sendMsg(1)">发消息</p>
      </div>
    </div>
	</div>
</template>
<style scoped lang="less">
.friendList {
	display: flex;
	align-items: center;
	justify-content: flex-start;
	width: calc(100% - 64px);
	height: 100%;
	.list-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		max-width: 320px;
		height: 100%;
		background-color: #f7f7f7;
		overflow-y: scroll;
    .friend-list{
      width: 100%;
      li{
        width: 100%;
        .list-title{
          width: 100%;
          height: 40px;
          font-size: 14px;
					color: #252525;
          padding: 20px 0 0 10px;
          box-sizing: border-box;
        }
        .friend-list-box{
          display: flex;
          align-items: center;
          justify-content: flex-start;
          width: 100%;
          padding: 10px;
          box-sizing: border-box;
          .header-box{
            display: flex;
            flex-wrap: wrap;
            width: 36px;
            height: 36px;
          }
          .nick-name{
            width: calc(100% - 41px);
            font-size: 16px;
            color: #1a1a1a;
            margin-left: 5px;
            text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
            white-space: nowrap; /*让文字不换行*/
            overflow: hidden; /*超出要隐藏*/
          }
        }
        .friend-list-box:hover{
          background-color: rgb(230, 229, 228);
        }
        .friend-list-box-act{
          background-color: rgb(196, 196, 196);
        }
        .friend-list-box-act:hover{
          background-color: rgb(196, 196, 196);
        }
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
	.friend-detail {
		display: flex;
    flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
		white-space: nowrap; /*让文字不换行*/
		overflow: hidden; /*超出要隐藏*/
    background-color: rgb(239, 239, 239);
    .friend-box{
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      width: 90%;
      .img-header{
        width: 40px;
        height: 40px;
      }
      .group-send-btn{
        width: 130px;
        height: 40px;
        background-color: rgb(1, 173, 25);
        text-align: center;
        line-height: 40px;
        color: #fff;
        font-size: 16px;
        cursor: pointer;
        margin-top: 20px;
      }
      .group-send-btn:hover{
        background-color: rgb(18, 150, 17);
      }
    }
    .group-box{
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      width: 100%;
      height: 100%;
      .title{
        width: 100%;
        padding:20px 10px;
        box-sizing: border-box;
        font-size: 24px;
        color: #1a1a1a;
        border-bottom: 1px solid rgb(231, 231, 231);
      }
      .group-user-list{
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-start;
        width: 80%;
        // height: calc(100% - 145px);
        max-height: calc(100% - 145px);
        padding: 20px 0 20px 0;
        box-sizing: border-box;
        overflow-y: scroll;
        li{
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 45px;
          height: 80px;
          margin-right: 20px;
          .img-header{
            width: 100%;
          }
          p{
            width: 100%;
            font-size: 14px;
            margin-top: 5px;
            text-align: center;
            text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
            white-space: nowrap; /*让文字不换行*/
            overflow: hidden; /*超出要隐藏*/
          }
        }
      }
      .group-send-btn{
        width: 130px;
        height: 40px;
        background-color: rgb(1, 173, 25);
        text-align: center;
        line-height: 40px;
        color: #fff;
        font-size: 16px;
        cursor: pointer;
        margin-top: 20px;
      }
      .group-send-btn:hover{
        background-color: rgb(18, 150, 17);
      }
    }
	}
}
</style>
