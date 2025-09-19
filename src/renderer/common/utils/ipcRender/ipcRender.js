// 其他渲染进程与主渲染进程之间通信
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import { useChatStore } from "@/store/pinia";
import { deleteSessionHistory, deleteSessionGroud } from "@/common/utils/ipcRendererEvents";
const { ipcRenderer } = window.electron;
// 刷新会话名称
ipcRenderer.on("refreshSessionItem", (event, data) => {
  const chatStore = useChatStore();
  const sessionItem = chatStore.sessionList.find(
    (item) => item.thirdID === data.thirdID
  );
  if (sessionItem) {
    sessionItem.sessionName = data.sessionName;
    updateSessionobj(sessionItem);
  }
});


// 清空会话和聊天记录
ipcRenderer.on("batchClearFriendAndHistory", (event, data) => {
 const { friendUserIds } = data;
 if(friendUserIds.length > 0){
  friendUserIds.forEach(id => {
    deleteSessionHistory({
      thirdID: id,
      thirdType: 0,
    });
    deleteSessionGroud({
      thirdID: id,
      thirdType: 0,
    });
  });
 }
});
