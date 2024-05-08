// 在渲染进程中
const { ipcRenderer } = window.electron
import { useAsyncData } from '@/api'


ipcRenderer.on('getGroupInfo', async (event, data) => {
  const reData = {
    userId:360,
    groupId: data,
  }
  const groupInfoObj = await useAsyncData('groupGroupInfo',reData)
  ipcRenderer.send('groupInfoResult',groupInfoObj.content.groupInfo)
});
  
