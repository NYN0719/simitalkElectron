<template>
  <!-- 外链分享  -->
  <div class="out-link" @click="handleOutLinkClick($event)">
      <p class="card-title" :title="parseMsgContent.name">{{ parseMsgContent.name }}</p>
      <div class="card-content">
        <p :title="parseMsgContent.name">{{ parseMsgContent.name }}</p>
        <img :src="logo" class="card-logo" alt="" @error="handleLogoError"/>
      </div>
  </div>
</template>

<script setup>
import { ref,onMounted } from "vue";
import defaultLogo from '@/assets/outlink.png'
const logo = ref(defaultLogo)
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
  multiSelect: {
    type: Boolean,
    default: false,
  },
});
const parseMsgContent = ref({})
onMounted(() => {
  parseMsgContent.value = props.chatItem.msgContent ? JSON.parse(props.chatItem.msgContent) : {};
  logo.value = parseMsgContent.value.logo || defaultLogo
})
const handleOutLinkClick = (event) => {
  if (props.multiSelect) {
    return null;
  }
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
    cursor: pointer;
    .card-title {
      width: 200px;
       // 最多显示两行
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
