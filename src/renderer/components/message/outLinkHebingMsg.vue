<template>
  <!-- 外链分享  -->
  <div class="out-link" @click="handleOutLinkClick($event)">
      <p class="card-title" :title="parseMsgContent.name">{{ parseMsgContent.name }}</p>
      <div class="card-content">
        <p :title="parseMsgContent.name">{{ parseMsgContent.name }}</p>
        <img :src="logo" alt="" class="card-logo" @error="handleLogoError"/>
      </div>
  </div>
</template>

<script setup>
import { computed,ref,onMounted } from "vue";
import defaultLogo from '@/assets/outlink.png'
const logo = ref(defaultLogo)
const props = defineProps({
  msg: {
    type: Object,
    required: true,
  },
});
const parseMsgContent = ref({})
onMounted(() => {
  const content = props.msg.msgContent?props.msg.msgContent:props.msg.linkContent
  parseMsgContent.value = content ? JSON.parse(content) : {};
  logo.value = parseMsgContent.value.logo || defaultLogo
});
const handleOutLinkClick = (event) => {
  if(parseMsgContent.value.content){
    window.open(parseMsgContent.value.content, '_blank');
  }
};
const handleLogoError = () => {
  logo.value = defaultLogo
}
</script>

<style scoped lang="less">
  .out-link {
    width: 256px;
    background-color: #fff;
    padding: 10px;
    border-radius: 10px;
    margin-top: 5px;
    cursor: pointer;
    .card-title {
       // 最多显示两行
      width: 200px;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      font-size: 14px;
      color: #191919;
      white-space: pre-wrap;
      word-break: break-all;
      line-height: 18px;
      overflow: hidden;
      margin-bottom: 16px;
    }
    .card-content {
      width: 100%;
      font-size: 14px;
      color: #B2B2B2;
      max-height: 48px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      p{
        width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: pre-wrap;
        word-break: break-all;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        line-height: 17px;
        font-size: 14px;
      }
      .card-logo {
        width: 38px;
        height: 38px;
        object-fit: cover;
      }
    }
  }
</style>
