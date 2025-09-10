<template>
  <div class="chat-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ item.fileName }}</div>
      <div class="item-preview" v-if="item.firstChatMessage">
        <div
          v-for="msg in parseFirstChatMessage(item.firstChatMessage).slice(0, 2)"
          :key="msg.name"
          class="chat-preview"
        >
          <span class="sender">{{ msg.name }}</span>
          <span class="text">{{ msg.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['click', 'update-time'])

const { ipcRenderer } = window.electron;

const handleClick = () => {
  // 打开新的聊天预览窗口
  ipcRenderer.send('open-chat-preview-window', {
    chatId: props.item.id,
    title: props.item.fileName
  });
  
  emit('click', props.item)
  // 调用更新最新时间的接口
  emit('update-time', props.item.id)
}

const parseFirstChatMessage = (firstChatMessage) => {
  try {
    return JSON.parse(firstChatMessage)
  } catch {
    return []
  }
}


</script>

<style lang="less" scoped>
.chat-item {
  display: flex;
  flex-direction: column;
  position: relative;
  
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */
    
    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      margin-bottom: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.4;
      width: 100%;
      max-width: 100%; /* 确保不超出父容器 */
    }
    
    .item-preview {
      .chat-preview {
        font-size: 13px;
        color: #666666;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.3;
        
        .sender {
          font-weight: 400;
          margin-right: 4px;
          color: #999999;
        }
        
        .text {
          color: #666666;
        }
      }
    }
  }
}
</style>