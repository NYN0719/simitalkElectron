<script setup>
import { ref } from 'vue'
import chatItem from './chatItem.vue';

const props = defineProps(['chatList'])
</script>
<template>
  <div class="chat-list">
    <chatItem v-for="item in chatList" :key="item.ID" :chatItem="item"/>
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