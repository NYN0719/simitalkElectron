<script setup>
import { ref, computed } from 'vue';
import { useI18n } from "vue-i18n";
import { useRoute } from 'vue-router'
import { isMobile } from '@/utils/isMobile'

const { t } = useI18n();
const route = useRoute()
const isAppInstalled = ref(false)
const isLoading = ref(false)

// 仅当 contentType 为 none（通过路由参数传入 ct=none）时展示顶部提示
const showDownTips = computed(() => route.query?.ct === 'none')

// 与 shareToUser 的文案逻辑保持一致
function getShareText() {
  const q = route?.query || {}
  const ct = (q.contentType || q.type || '').toString()
  switch (ct) {
    case 'image':
      return '给你分享了一个图片'
    case 'file':
      return '给你分享了一个文件'
    case 'video':
      return '给你分享了一个视频'
    case 'community':
      return '给你分享了一个文章'
    default:
      return ''
  }
}

// 定义应用 URL Scheme（需替换为实际值）
const APP_SCHEME_ANDROID = "simi://open"
const APP_SCHEME_IOS = "k9j36d://"

// 定义下载链接
const DOWNLOAD_IOS = 'https://simitalk.top/downLoad'
const DOWNLOAD_ANDROID = 'https://idpdeuxb29fz.objectstorage.ap-tokyo-1.oci.customer-oci.com/n/idpdeuxb29fz/b/bucket-im/o/package/simitalk_release.apk'

// 设备类型检测
const detectDevice = () => {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua)) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'other'
}

// 应用打开判断逻辑
const handleDownload = () => {
  if (isLoading.value) return;
  isLoading.value = true;

  const device = detectDevice();
  const isMobile = device === 'ios' || device === 'android';

  if (!isMobile) {
    window.location.href = DOWNLOAD_IOS;
    isLoading.value = false;
    return;
  }

  const scheme = device === 'ios' ? APP_SCHEME_IOS : APP_SCHEME_ANDROID;
  let timer;

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      isLoading.value = false;
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.location.href = scheme;

  timer = setTimeout(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    isLoading.value = false;
    if (device === 'ios') {
      // window.location.href = DOWNLOAD_IOS;
    } else if (device === 'android') {
      // window.location.href = DOWNLOAD_ANDROID;
    }
  }, 2000);
};
</script>

<template>
  <div class="box">
    <div class="down-tips" v-if="showDownTips">
            <div class="down-top">
                <div class="app-info">
                    <img src="@/assets/images/down-tips.png" class="down-tips-icon">
                    SimiTalk
                </div>
        <div class="down-btn" @click="handleDownload">
          <!-- <template v-if="isLoading">
            正在加载...
          </template> -->
          {{t('shareToUser.download')}}
          <!-- <template v-else>
            下载
          </template> -->
                </div>
            </div>
            <div class="down-doc">
              {{ getShareText() || '我在用 Simitalk 聊天，等你上线一起聊～' }}
            </div>
        </div>
        <div class="line">
        </div>
    <div class="header">
      <div class="header_logo">
        <img src="../assets/images/icon.png" class="icon-img" />
      </div>
    </div>
    <div class="header_text">
        <div class="header_text_title">SimiTalk</div>
        <div class="header_text_desc">{{ t("downView.downAppTips") }}</div>
      </div>
    <div class="content">
      <img src="../assets/images/downloadConten.png" alt="" />
    </div>
    <div class="footer_bg">
      <img src="../assets/images/Subtract.png" alt="" />
    </div>
    <div class="footer_down">
      <button type="button" class="down" @click="handleDownload" :disabled="isLoading">
        <span class="down-text">
          <template v-if="isLoading">
            <svg class="loading-icon" viewBox="0 0 50 50" width="18" height="18">
              <circle cx="25" cy="25" r="20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="31.4 31.4" transform="rotate(-90 25 25)">
                <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s" repeatCount="indefinite"/>
              </circle>
            </svg>
            正在加载...
          </template>
          <template v-else>
            {{ t('downView.downTips') }}
          </template>
        </span>
      </button>
      <button type="button" class="down" @click="handleDownload" :disabled="isLoading">
        <span class="down-text">
          <template v-if="isLoading">
            <svg class="loading-icon" viewBox="0 0 50 50" width="18" height="18">
              <circle cx="25" cy="25" r="20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="31.4 31.4" transform="rotate(-90 25 25)">
                <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s" repeatCount="indefinite"/>
              </circle>
            </svg>
            正在加载...
          </template>
          <template v-else>
            {{ t('downView.openApp') }}
          </template>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="less">
html, body, #app {
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow-x: hidden;
}
.box {
  background-size: 100% 100%;
  width: 100vw;
  min-width: 320px;
  height: 100vh;
  margin: 0 auto;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  // background:#fff;
}

.down-tips {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 0px;
  background: #FFF;
  // margin-top: 50px;
}

.line {
    width: 100%;
    height: 10px;
    background-color: #F8F8F8;
}

.down-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 95%;

  color: #3D8AF5;
font-family: "PingFang SC";
font-size: 16px;
font-style: normal;
font-weight: 600;
  line-height: 150%;
  /* 24px */
}

.app-info {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;

}

.down-tips-icon {
  width: 30px;
  height: 30px;
}

.down-btn {
    color: #FFF;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
  line-height: 150%;
  /* 21px */

    border-radius: 24px;
    background: #3D8AF5;
    padding: 5px 20px;
}

.down-doc {
  width: 95%;
    margin-top: 8px;

    color: #000;
font-family: "PingFang SC";
font-size: 14px;
font-style: normal;
font-weight: 400;
  line-height: 150%;
  /* 21px */

}





.header {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 40px;
}
.header_logo {
  width: 80px;
  height: 80px;
  margin-bottom: 15px;
}
.icon-img {
  width: 100%;
}
.header_text {
  display: flex;
  flex-direction: column;
  text-align: center;
}
.header_text_title {
  color: #000;
  text-align: center;
  font-family: PangMenZhengDao;
  font-size: 32px;
  font-style: normal;
  font-weight: 400;
  margin-bottom: 5px;
}
.header_text_desc {
  color: #000;
  text-align: center;
  font-family: "PingFang SC";
  font-size: 20px;
  font-style: normal;
  font-weight: 500;
}
.content {
  margin: 0 auto;
  margin-top: 16px; 
  height: 290px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: 300px;
}
.content img {
  width: 100%;
  height: 100%;
  border-radius: 10px;
}
.footer_down {
  width: 100%;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-top: -130px;
  // padding: 60px 0;
}
.down, .open {
  width: 80%;
  max-width: 420px;
  height: 60px;
  border-radius: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
  cursor: pointer;
  border: none;
}
.down {
  background: #1777FF;
}
.open {
  border: 2px solid #3D8AF5;
  background: #fff;
}
.down-text {
  color: #FFF;
  text-align: center;
  font-family: "PingFang SC";
  font-size: 20px;
  font-style: normal;
  font-weight: 600;
}
.open-text {
  color: #3D8AF5;
  text-align: center;
  font-family: "PingFang SC";
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
}
.loading-icon {
  vertical-align: middle;
  margin-right: 6px;
}
.down[disabled], .open[disabled] {
  opacity: 0.6;
  pointer-events: none;
}
.footer_bg{
  width: 100%;
  height: 170px;
  margin-top: -30px;
  img{
    width: 100%;
    height: 100%;
  }
}
// @media (max-width: 500px) {
//   .box {
//     width: 100vw;
//     max-width: 100vw;
//     min-width: 0;
//     height: 100vh;
//     overflow: hidden;
//     position: relative;
//   }
//   .footer_down {
//     position: relative ;
//     z-index: 999;
//     margin-top: -70px;
//     padding-top: 70px;
//   }
// }
</style>
