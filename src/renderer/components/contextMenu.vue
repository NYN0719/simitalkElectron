<script setup>
import { ref,getCurrentInstance,computed } from 'vue';
import { useChatStore } from '@/store/pinia';
import { deleteChatFromTable,sendMessage } from '@/common/utils/ipcRendererEvents'
const { clipboard,downloadFile } = window.api
const { proxy } = getCurrentInstance()
const $message = proxy?.$message
const chatStore = useChatStore();
const contextMenuObj = computed(() => {
  return ref(chatStore.contextMenu).value;
});

const chatItemObj = computed(() => {
  return ref(chatStore.chatItem).value;
});

const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});

const hideMenu = () => {
  chatStore.setContextMenu({
    show:false,
    x:0,
    y:0
  })
};
const showRevoke = computed(() => {
  if((new Date().getTime() - chatItemObj.value.msgTime ) < 3 * 60 * 1000){
    return true
  }
});
const copy = async () => {
  if(chatItemObj.value.msgType === 0 || chatItemObj.value.msgType === 11){
    chatItemObj.value.msgContent= chatItemObj.value.msgContent.replace(/<br\s*\/?>/gi, '\n')
    if(chatItemObj.value.msgType === 11){
      clipboard.writeText('群公告'+JSON.parse(chatItemObj.value.msgContent).groupNotice)
    }else{
      clipboard.writeText(chatItemObj.value.msgContent)
    }
    $message.success('文字复制成功');
  }else if(chatItemObj.value.msgType === 1){
    const filePath = chatItemObj.value.picOriginalURL.includes("http") ? await downloadFile(chatItemObj.value.picOriginalURL) : chatItemObj.value.picOriginalURL;
    clipboard.writeImage(filePath);
    $message.success('图片复制成功');
  }else if(chatItemObj.value.msgType === 5){
    $message.error('暂不支持复制文件');
  }
  hideMenu();
};

const forward = () => {
  if(chatItemObj.value.msgType == 5 && chatItemObj.value.fileState !== 1){
    $message.error('请下载后在转发');
  }else{
    chatStore.setForwardText(chatItemObj.value)
  }
  hideMenu();
};

const quote = () => {
  chatStore.setQuoteContent(chatItemObj.value)
  // $message.success('引用成功');
  hideMenu();
};

const revoke = () => {
  if((new Date().getTime() - chatItemObj.value.msgTime ) < 3 * 60 * 1000){
    $message.success('撤回成功');
    const msgItem = {
      messageType:9,
      targetID:nowSession.value.thirdID,
      chartType:nowSession.value.thirdType,
      chatData:{
        ...chatItemObj.value
      }
    }
    sendMessage(msgItem)
    
  }else{
    $message.error('超过撤回时间');
  }
  hideMenu();
};

const deleteChatDialogVisible = ref(false);
const deleteChat = () => {
  deleteChatDialogVisible.value = false
  deleteChatFromTable(chatItemObj.value)
  $message.success('删除');
  hideMenu();
};
const deleteChatCancel = () =>  {
  deleteChatDialogVisible.value = false
  hideMenu();
}

</script>
<template>
  <div class="context-menu-box" v-if="contextMenuObj.show && chatItemObj.msgType !== 16 && chatItemObj.msgType !==30 && chatItemObj.msgType !== 18 && chatItemObj.msgType !== 14" >
    <div class="context-menu-shadow" @click="hideMenu"></div>
    <div 
      :style="{ top: `${contextMenuObj.y}px`, left: `${contextMenuObj.x}px` }" 
      class="context-menu"
    >
      <ul>
        <li @click="copy" v-if="(chatItemObj.msgType!==2 && chatItemObj.msgType!==6 && chatItemObj.msgType!==69 && chatItemObj.msgType !== 13 ) && chatItemObj.localUrl">复制</li>
        <li @click="forward" v-if="(chatItemObj.msgType !== 6 && chatItemObj.msgType!==2 && chatItemObj.msgType!==69 && chatItemObj.msgType!==11 && chatItemObj.msgType!==13) && chatItemObj.localUrl">转发</li>
         <li @click="quote" v-if="(chatItemObj.msgType!==2 && chatItemObj.msgType!==6 &chatItemObj.msgType!==69 && chatItemObj.msgType!==11 && chatItemObj.msgType!==13) && chatItemObj.localUrl">引用</li>
        <li @click="revoke" v-if="(chatItemObj.msgBelong === 0 && showRevoke && chatItemObj.msgType!==69 && chatItemObj.msgType!==25) && chatItemObj.localUrl">撤回</li>
        <li @click="deleteChatDialogVisible = true">删除</li>
      </ul>
      <canvas ref="canvas" style="display:none"></canvas>
      <el-dialog v-model="deleteChatDialogVisible" title="警告" width="300" center>
        <span>
          是否删除消息？
        </span>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="deleteChatCancel">取消</el-button>
            <el-button type="primary" @click="deleteChat">确定</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>
<style scoped lang="less">
.context-menu-box{
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
}
.context-menu {
  position: absolute;
  background-color: #E4E4E3;
  border: 1px solid #C3C3C3;
  z-index: 1000;
  width: 90px;
  border-radius: 10px;
  overflow: hidden;
}

.context-menu ul {
  list-style-type: none;
  margin: 0;
  padding: 0;
}

.context-menu li {
  padding: 10px 20px;
  cursor: pointer;
  color: #1A1A1A;
  font-size: 14px;
}

.context-menu li:hover {
  background-color: #eee;
}
.context-menu-shadow{
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 999;
}
</style>
