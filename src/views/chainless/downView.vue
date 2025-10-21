<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useI18n } from "vue-i18n";
import { useRoute, useRouter, } from 'vue-router'
import { isMobile } from '@/utils/isMobile'
import { BASE_OSS_URL } from '@/config'
import { fetchDownloadInfo, getDownloadLinks } from '@/utils/downloadManager'

const { t } = useI18n();
const route = useRoute()
const router = useRouter()
const isAppInstalled = ref(false)
const isLoading = ref(false)

// 仅当 contentType 为 none（通过路由参数传入 ct=none）时展示顶部提示
const showDownTips = computed(() => route.query?.ct === 'none')

// 从路由参数获取 shareText（与 shareToUser 保持一致）
const shareText = computed(() => {
  const q = route?.query || {}
  return (q.shareText || '').toString()
})

// 定义应用 URL Scheme（需替换为实际值）
const APP_SCHEME_ANDROID = "simi://open"
const APP_SCHEME_IOS = "simi://community"


// 设备类型检测
const detectDevice = () => {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua)) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'other'
}

// 检测是否安装了 App
const checkAppInstalled = () => {
  const device = detectDevice()
  console.log('开始检测App，设备类型:', device)
  
  if (device === 'ios') {
    // iOS设备：直接尝试打开App，通过页面可见性变化判断是否成功
    const scheme = APP_SCHEME_IOS
    console.log('iOS检测App，URL Scheme:', scheme)
    
    // 监听页面可见性变化
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面变为不可见，说明App成功打开
        isAppInstalled.value = true
        console.log('iOS App已打开')
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // 直接尝试打开App
    window.location.href = scheme
    
    // 设置超时，如果App没有打开，认为未安装
    setTimeout(() => {
      if (!isAppInstalled.value) {
        isAppInstalled.value = false
        console.log('iOS App未安装')
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }, 1500)
    
  } else if (device === 'android') {
    // Android设备：使用iframe方式检测
    const scheme = APP_SCHEME_ANDROID
    console.log('Android检测App，URL Scheme:', scheme)

    // 使用隐藏的iframe方式，避免显示错误提示
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.style.position = 'absolute'
    iframe.style.left = '-9999px'
    iframe.style.top = '-9999px'
    iframe.style.width = '1px'
    iframe.style.height = '1px'
    iframe.style.opacity = '0'
    iframe.style.pointerEvents = 'none'
    iframe.src = scheme

    const startTime = Date.now()
    let hasResponded = false

    // 使用更短的超时时间，避免长时间等待
    const timeout = setTimeout(() => {
      if (hasResponded) return
      hasResponded = true
      
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe)
      }
      // 超时后认为未安装，静默处理
      isAppInstalled.value = false
      console.log('Android App检测超时')
    }, 800)

    iframe.onload = () => {
      if (hasResponded) return
      hasResponded = true
      clearTimeout(timeout)
      
      const endTime = Date.now()
      // 如果加载时间很短，说明 App 已安装
      if (endTime - startTime < 50) {
        isAppInstalled.value = true
        console.log('Android App已安装')
      } else {
        isAppInstalled.value = false
        console.log('Android App可能未安装')
      }
      
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe)
      }
    }

    iframe.onerror = () => {
      if (hasResponded) return
      hasResponded = true
      clearTimeout(timeout)
      
      isAppInstalled.value = false
      console.log('Android App未安装')
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe)
      }
    }

    document.body.appendChild(iframe)
  } else {
    // 非移动端设备，直接显示下载页面
    isAppInstalled.value = false
    console.log('非移动端设备，不检测App')
  }
}

// 应用打开判断逻辑
const handleDownload = () => {
  if (isLoading.value) return;
  isLoading.value = true;

  const device = detectDevice();
  const isMobile = device === 'ios' || device === 'android';

  if (!isMobile) {
    const links = getDownloadLinks()
    window.location.href = links.ios;
    isLoading.value = false;
    return;
  }

  // 直接尝试打开App
  const scheme = device === 'ios' ? APP_SCHEME_IOS : APP_SCHEME_ANDROID;
  console.log('尝试打开App:', scheme);
  
  // 直接使用window.location.href打开App
  window.location.href = scheme;
  
  // 设置超时检测
  setTimeout(() => {
    isLoading.value = false;
    // 如果App没有安装，跳转到下载页面
    const links = getDownloadLinks()
    if (device === 'ios') {
      window.location.href = links.ios;
    } else if (device === 'android') {
      window.location.href = links.android;
    }
  }, 2000);
};

// 页面可见性变化处理
const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    console.log('页面重新可见，重新检测应用状态')
    // 页面重新可见时，重新检测应用状态
    setTimeout(() => {
      checkAppInstalled()
    }, 200)
  }
}

// 页面加载时检测 App
onMounted(async () => {
  // 确保页面滚动到顶部
  window.scrollTo({
    top: 0,
    behavior: 'instant'
  });
  
  // 获取下载链接信息
  await fetchDownloadInfo()
  
  // 延迟一点时间再检测，确保页面完全加载
  setTimeout(() => {
    checkAppInstalled();
  }, 500);
  
  // 添加页面可见性检测
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

// 页面卸载时清理
onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
// 返回上一页
const goBack = () => {
  try {
    // 检查是否有历史记录可以返回
    if (window.history.length > 1) {
      router.go(-1)
    } else {
      // 如果没有历史记录，跳转到首页
      router.push({ name: 'homeView' })
    }
  } catch (error) {
    console.error('Error going back:', error)
    // 如果发生错误，跳转到首页
    router.push({ name: 'homeView' })
  }
}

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
          {{ t('shareToUser.download') }}
          <!-- <template v-else>
            下载
          </template> -->
        </div>
      </div>
      <div class="down-doc">
        {{ shareText }}
      </div>
    </div>
    <div class="line" v-if="showDownTips">
    </div>
    <div @click="goBack" class="goBack">
      <img src="@/assets/images/back.png" class="back">
    </div>
    <div class="header">
      <div class="header_logo">
        <img src="@/assets/images/icon.png" class="icon-img" />
      </div>
    </div>
    <div class="header_text">
      <div class="header_text_title">SimiTalk</div>
      <div class="header_text_desc">{{ t("downView.downAppTips") }}</div>
    </div>
    <div class="content">
      <img src="@/assets/images/downloadConten.png" alt="" />
    </div>
    <div class="footer_bg">
      <img src="@/assets/images/Subtract.png" alt="" />
    </div>
    <div class="footer_down">
      <button type="button" class="down" @click="handleDownload" :disabled="isLoading">
        <span class="down-text">
          <template v-if="isLoading">
            <svg class="loading-icon" viewBox="0 0 50 50" width="18" height="18">
              <circle cx="25" cy="25" r="20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"
                stroke-dasharray="31.4 31.4" transform="rotate(-90 25 25)">
                <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s"
                  repeatCount="indefinite" />
              </circle>
            </svg>
            {{ t('downView.loading') }}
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
              <circle cx="25" cy="25" r="20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"
                stroke-dasharray="31.4 31.4" transform="rotate(-90 25 25)">
                <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s"
                  repeatCount="indefinite" />
              </circle>
            </svg>
            {{ t('downView.loading') }}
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
html,
body,
#app {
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
.back{
  width: 14px;
  height: 14px;
  margin-left: 10px;
  margin-top: 10px;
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

.down,
.open {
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

.down[disabled],
.open[disabled] {
  opacity: 0.6;
  pointer-events: none;
}

.footer_bg {
  width: 100%;
  height: 170px;
  margin-top: -30px;

  img {
    width: 100%;
    height: 100%;
  }
}
.goBack{
  // margin-top: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  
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
// }</style>
