<template>
  <!-- 外链分享  -->
  <div class="out-link" @click="handleOutLinkClick($event)">
      <div class="title" v-if="parseMsgContent.description">
        <p>{{ parseMsgContent.name }}</p>
      </div>
      <div class="card-content">
        <p >{{ parseMsgContent.description || parseMsgContent.name }}</p>
        <img :src="getReferrerIcon(true)" class="card-logo" alt="" @error="handleLogoError"/>
      </div>
      <div class="source">
        <img :src="getReferrerIcon(false)" alt="" class="source-icon">
        <p>{{ (!parseMsgContent.referrer || parseMsgContent.referrer === 'Unknown') ? (getI18nPath('unknownReferrer')) : parseMsgContent.referrer }}</p>
      </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import defaultLogo from '@/assets/outlink.png'
const logoLoadFailed = ref(false)
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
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

// 动态获取 referrer 图标的通用方法
const getReferrerIcon = (useDefaultLogo = false) => {
  // 当用于卡片大图时，优先尝试使用外链自带的 logo
  if (useDefaultLogo) {
    const userLogo = parseMsgContent.value.logo;
    if (userLogo && !logoLoadFailed.value) {
      return userLogo;
    }
  }
  let referrer = parseMsgContent.value.referrer || 'Unknown';

  // 特殊处理：今日头条使用 news_Icon
  if (referrer === '今日头条') {
    referrer = 'news_Icon';
  }
  // 当 referrer 为 Unknown 且用于大图时，直接返回 defaultLogo
  if (referrer === 'Unknown' && useDefaultLogo) {
    return defaultLogo;
  }

  try {
    // 尝试加载对应的图标，如果不存在会抛出错误
    return new URL(`../../assets/images/outlinkIcon/${referrer}.png`, import.meta.url).href;
  } catch (error) {
    // 兜底：getReferrerIcon(true) 使用 defaultLogo；否则使用 Unknown 图标
    if (useDefaultLogo) {
      return defaultLogo;
    }
    return new URL('../../assets/images/outlinkIcon/Unknown.png', import.meta.url).href;
  }
};


onMounted(() => {
  parseMsgContent.value = props.chatItem.msgContent ? JSON.parse(props.chatItem.msgContent) : {};
})
const handleOutLinkClick = (event) => {
  if (props.multiSelect) {
    return null;
  }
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
      // 其他链接使用默认浏览器打开
      window.open(url, '_blank');
    }
  }
};
const handleLogoError = () => {
  // 标记自带 logo 加载失败，触发使用 referrer 图标的降级逻辑
  logoLoadFailed.value = true
}

</script>

<style scoped lang="less">
  .out-link {
    // width: 256px;
    background-color: #fff;
    cursor: pointer;
    color: #191919 !important;
    .title{
      width: 100%;
      overflow: hidden;
        text-overflow: ellipsis;
        white-space: pre-wrap;
        word-break: break-all;
        display: -webkit-box;
        -webkit-line-clamp:2;
        -webkit-box-orient: vertical;
        line-height: 20px;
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
        width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: pre-wrap;
        word-break: break-all;
        display: -webkit-box;
        -webkit-line-clamp:2;
        -webkit-box-orient: vertical;
        line-height: 17px;
        font-size: 14px;
        color: #737373;
        line-height: 1.3;
      }
      .card-logo {
        width: 38px;
        height: 38px;
        object-fit: cover;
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
