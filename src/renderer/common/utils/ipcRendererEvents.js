// 在渲染进程中
const { ipcRenderer } = window.electron
import { useAsyncData } from '@/api'
import { messageIdGenerator } from '@/common/utils/encrypt'
import { getState } from '@/store'

const global = await getState()

ipcRenderer.on('getGroupInfo', async (event, data) => {
  const reData = {
    userId:global.userInfo.id,
    groupId: data,
  }
  const groupInfoObj = await useAsyncData('groupGroupInfo',reData)
  ipcRenderer.send('groupInfoResult',groupInfoObj.content.groupInfo)
});

function sendMessage(data) {
  const sendData = {
    messageType:data.messageType,
    chartType:data.chartType,
    msgID:messageIdGenerator(),
    msgContent: data.text,
    targetID:data.targetID,
  }
  ipcRenderer.send('sendMessage', sendData)
}

function getChatData(data){
  ipcRenderer.send('getChatData',JSON.stringify(data))
}

export {sendMessage,getChatData}