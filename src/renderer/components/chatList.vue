<script setup>
import { ref,computed } from 'vue'
import { useChatStore } from '@/store/pinia';
import chatItem from './chatItem.vue';
const chatStore = useChatStore();
const chatListObj = computed(() => {
  console.log(chatStore.chatList[0]);
  return ref(chatStore.chatList).value;
});
</script>
<template>
  <div class="chat-list">
    <chatItem v-for="item in chatListObj" :key="item.ID" :chatItem="item"/>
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