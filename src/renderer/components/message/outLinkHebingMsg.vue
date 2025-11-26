<template>
  <!-- 外链分享  -->
  <div class="out-link" @click="handleOutLinkClick($event)">
      <div class="card-content">
        <p>{{ parseMsgContent.name }}</p>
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
  // 合并转发linkContent
  const content = props.msg.linkContent
  parseMsgContent.value = content ? JSON.parse(content) : {};
  logo.value = parseMsgContent.value.logo || defaultLogo
});
const handleOutLinkClick = (event) => {
  if(parseMsgContent.value.content){
    // 检查是否是社区H5链接（测试环境localhost或生产环境simitalk.top）
    const url = parseMsgContent.value.content;
    const isLocalH5 = (url.includes('localhost') || url.includes('simitalk.top')) && 
                      (url.includes('/articledetail/') || url.includes('articledetail/'));
    
    if (isLocalH5 && window.thirdPartyAPI && window.thirdPartyAPI.openH5DetailWindow) {
      // 如果是本地H5链接，使用Electron窗口打开
      window.thirdPartyAPI.openH5DetailWindow({
        url: url,
        title: parseMsgContent.value.name
      });
    } else {
      // 其他链接使用系统默认浏览器打开
      window.api.openExternal(url);
    }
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
    margin-bottom: 10px;
   
    .card-content {
      width: 100%;
      font-size: 14px;
      color: #191919;
      max-height: 48px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 6px 0;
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
        object-fit: contain;
      }
    }
  }
</style>
