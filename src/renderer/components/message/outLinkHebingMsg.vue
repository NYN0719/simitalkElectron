<template>
  <!-- 外链分享  -->
  <div class="out-link" @click="handleOutLinkClick($event)">
      <div class="title" v-if="parseMsgContent.description">
        <p>{{ parseMsgContent.name }}</p>
      </div>
      <div class="card-content">
        <p>{{ parseMsgContent.description || parseMsgContent.name }}</p>
        <img :src="getReferrerIcon(true)" alt="" class="card-logo" @error="handleCardLogoError"/>
      </div>
      <div class="source">
        <img :src="getReferrerIcon(false)" alt="" class="source-icon">
        <p>{{ parseMsgContent.referrer || 'Unknown'}}</p>
      </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from "vue";
import defaultLogo from '@/assets/outlink.png'

const cardLogo = ref(defaultLogo)
const props = defineProps({
  msg: {
    type: Object,
    required: true,
  },
});
const parseMsgContent = ref({})

// 动态获取 referrer 图标的通用方法
const getReferrerIcon = (useDefaultLogo = false) => {
  let referrer = parseMsgContent.value.referrer || 'Unknown';
  
  // 特殊处理：当 referrer 为 Unknown 且需要大图时，直接返回 defaultLogo
  if (referrer === 'Unknown' && useDefaultLogo) {
    return defaultLogo;
  }
  
  // 特殊处理：今日头条使用 news_Icon
  if (referrer === '今日头条') {
    referrer = 'news_Icon';
  }
  
  try {
    // 尝试加载对应的图标，如果不存在会抛出错误
    return new URL(`../../assets/images/outlinkIcon/${referrer}.png`, import.meta.url).href;
  } catch (error) {
    // 如果图标不存在，根据参数返回不同的默认图片
    if (useDefaultLogo) {
      return new URL('../../assets/outlink.png', import.meta.url).href;
    } else {
      return new URL('../../assets/images/outlinkIcon/Unknown.png', import.meta.url).href;
    }
  }
};


onMounted(() => {
  // 合并转发linkContent
  const content = props.msg.linkContent
  parseMsgContent.value = content ? JSON.parse(content) : {};
  // 优先使用 logo，如果没有则使用 defaultLogo
  cardLogo.value = parseMsgContent.value.logo || defaultLogo;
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

const handleCardLogoError = () => {
  cardLogo.value = defaultLogo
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
    
    .title{
      width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: pre-wrap;
      word-break: break-all;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      line-height: 17px;
      font-size: 14px;
      color: #191919;
    }
    
    .card-content {
      width: 100%;
      font-size: 14px;
      color: #191919;
      max-height: 48px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 6px 0;
      border-bottom: 1px #EBEBEB solid;
      padding-bottom: 10px;
      p{
        width: 180px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: pre-wrap;
        word-break: break-all;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        line-height: 17px;
        font-size: 14px;
        color: #737373;
        line-height: 1.3;
      }
      .card-logo {
        width: 38px;
        height: 38px;
        object-fit: contain;
      }
    }
    
    .source{
      display: flex;
      align-items: center;
      justify-self: start;
      font-size: 12px;
      color: #737373;
      gap: 6px;
      .source-icon {
        width: 16px;
        height: 16px;
        object-fit: contain;
      }
    }
  }
</style>
