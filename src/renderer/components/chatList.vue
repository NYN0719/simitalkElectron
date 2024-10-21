<script setup>
import { ref,computed,watch } from 'vue'
import { useChatStore } from '@/store/pinia';
import chatItem from './chatItem.vue';
const chatStore = useChatStore();
const chatListObj = computed(() => {
  return ref(chatStore.chatList).value;
});
console.log('---chatListObj---',chatListObj)
// 定义一个方法，将滚动条滚动到最底端
const scrollToBottom = () => {
  const scrollable = document.getElementById('chat-list');
  scrollable.scrollTop = scrollable.scrollHeight;
};
watch(chatListObj,(newValue, oldValue)=>{
  setTimeout(()=>{
    scrollToBottom()
  },10)
  
})
</script>
<template>
  <div class="chat-list" id="chat-list">
    <chatItem v-for="(item,index) in chatListObj" :key="item.ID" :chatItem="item" :lastItemTime="index === 0 ? false : chatListObj[index - 1]"/>
  </div>
</template>
<style scoped lang='less'>
.chat-list{
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 12px;
  overflow-y: scroll;
}
</style>