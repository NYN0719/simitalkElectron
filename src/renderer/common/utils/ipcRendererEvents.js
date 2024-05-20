// 在渲染进程中
const { ipcRenderer } = window.electron
import { useAsyncData } from '@/api'
import { messageIdGenerator } from '@/common/utils/encrypt'
import { getState,getUserInfo } from '@/store'
import { useChatStore } from '@/store/pinia';


const global = await getState()

ipcRenderer.on('getGroupInfo', async (event, data) => {
  const reData = {
    userId:global.userInfo.id,
    groupId: data,
  }
  const groupInfoObj = await useAsyncData('groupGroupInfo',reData)
  ipcRenderer.send('groupInfoResult',groupInfoObj.content.groupInfo)
});

ipcRenderer.on('sendSessionData',(event, data) => {
  const chatStore = useChatStore();
  chatStore.setSessionList(data)
})

ipcRenderer.on('renderChatPage',async (event, data) => {
  const chatStore = useChatStore();
  const nowSession = chatStore.nowSession;
  if(data.targetID === nowSession.thirdID){
    const userInfo = await getUserInfo()
    // 在这里可以执行你想要的逻辑
    if(nowSession.thirdType === 0){
      const chatList = await ipcRenderer.invoke('getChat',nowSession.thirdID)
      chatList.forEach(item => {
        item.avatar = (item.msgBelong === 1) ? nowSession.sessionPic : userInfo.userHeadUrl;
        item.nickName = (item.msgBelong === 1) ? nowSession.sessionName : userInfo.userName;
      });
      chatStore.setChatList(chatList)
    }else if(nowSession.thirdType === 1){
      const chatList = await ipcRenderer.invoke('getGroupChat',nowSession.thirdID)
      const promises = chatList.map(async item => {
        const groupUserInfo = await ipcRenderer.invoke('getGroupUserInfo', item.senderID, nowSession.thirdID);
        if (groupUserInfo.length > 0) {
            item.avatar = (item.msgBelong === 1) ? groupUserInfo[0].userHeadUrl : userInfo.userHeadUrl;
            item.nickName = (item.msgBelong === 1) ? groupUserInfo[0].userNick : userInfo.userName;
        }
        return item;
      });
      const processedChatList = await Promise.all(promises);
      chatStore.setChatList(processedChatList)
    }
  }else{
    console.log('data.targetID==>',data.targetID)
    console.log('nowSession.targetID==>',nowSession.thirdID)
  }
  
})

function sendMessage(data) {
  let sendData;
  switch(data.messageType){
    case 0:
      sendData = {
        messageType:data.messageType,
        chartType:data.chartType,
        msgID:messageIdGenerator(),
        msgContent: data.msgContent,
        targetID:data.targetID,
      }
      break;
    case 1:
      sendData = {
        messageType:data.messageType,
        chartType:data.chartType,
        targetID:data.targetID,
        messageBody:{
          clientMessageId:messageIdGenerator(),
          ...data.messageBody
        }
      }
      break;
    case 2:
      // sendVoiceMsg(data)
      break;
    case 3:
      // sendVideoMsg(data)
      break;
    case 4:
      // sendRedPacketMsg(data)
     break;
  }
  ipcRenderer.send('sendMessage', sendData)
}

function changeSessionTable(data){
  const ipcData = {
    thirdID:data.thirdID,
    unreadNum:0
  }
  ipcRenderer.send('changeSessionTable',ipcData)
}
export {sendMessage,changeSessionTable}