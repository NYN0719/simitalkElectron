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

// 直接下载应用（第一个按钮：下载）
const handleDownload = () => {
  if (isLoading.value) return;
  
  const device = detectDevice();
  const links = getDownloadLinks();
  
  console.log('用户点击下载按钮');
  
  if (device === 'android') {
    // 安卓：直接下载APK
    console.log('安卓设备，直接下载APK:', links.android);
    window.location.href = links.android;
  } else if (device === 'ios') {
    // iOS：跳转到App Store
    console.log('iOS设备，跳转App Store:', links.ios);
    window.location.href = links.ios;
  } else {
    // 非移动端：默认跳转iOS链接
    console.log('非移动端设备，跳转App Store:', links.ios);
    window.location.href = links.ios;
  }
};

// 尝试打开已安装的App（第二个按钮：打开App）
const handleOpenApp = () => {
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
  console.log('用户点击打开App按钮，尝试打开App:', scheme);
  
  let appOpened = false;
  const startTime = Date.now();
  
  // 检测到app打开
  const markAppOpened = () => {
    if (appOpened) return;
    appOpened = true;
    console.log('检测到App已打开，准备返回上一页');
    
    // app成功打开后，返回上一页
    // 这样用户从app回来时不会回到下载页面，避免重复打开app
    setTimeout(() => {
      goBack();
    }, 300);
  };
  
  // 监听页面可见性变化 - 这是最可靠的判断方式
  const visibilityHandler = () => {
    if (document.hidden) {
      console.log('visibilitychange: 页面变为hidden，App已打开');
      markAppOpened();
    }
  };
  
  // 监听页面隐藏事件
  const pagehideHandler = () => {
    console.log('pagehide: 页面隐藏，App已打开');
    markAppOpened();
  };
  
  // 清理所有监听器
  const cleanupListeners = () => {
    document.removeEventListener('visibilitychange', visibilityHandler);
    window.removeEventListener('pagehide', pagehideHandler);
  };
  
  // 添加监听器（移除blur，因为对话框也会触发blur）
  document.addEventListener('visibilitychange', visibilityHandler);
  window.addEventListener('pagehide', pagehideHandler);
  
  // 尝试打开App
  window.location.href = scheme;
  
  // 设置超时检测
  setTimeout(() => {
    cleanupListeners();
    isLoading.value = false;
    
    const elapsedTime = Date.now() - startTime;
    console.log(`打开App检测结束: appOpened=${appOpened}, elapsedTime=${elapsedTime}ms, document.hidden=${document.hidden}`);
    
    // 如果app已打开，会自动返回上一页
    // 如果app未打开或用户点击取消，跳转下载
    if (!appOpened && !document.hidden) {
      const links = getDownloadLinks();
      console.log('App未安装，进行下载');
      
      if (device === 'ios') {
        // iOS跳转到App Store
        console.log('iOS设备，跳转App Store:', links.ios);
        window.location.href = links.ios;
      } else if (device === 'android') {
        // 安卓直接下载APK
        console.log('安卓设备，直接下载APK:', links.android);
        window.location.href = links.android;
      }
    } else if (!appOpened) {
      // 用户点击了取消，停留在当前页面
      console.log('用户取消打开，停留在当前页面');
    }
  }, 2500);
};

// 页面可见性变化处理
const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    console.log('页面重新可见')
    // 不再自动检测app，避免重复打开
    // 因为如果app成功打开，页面会自动返回上一页
    // 用户从app回来时不会回到这个页面
  }
}

// 尝试自动打开App（页面加载时调用）
const tryAutoOpenApp = () => {
  const device = detectDevice();
  const isMobile = device === 'ios' || device === 'android';
  
  if (!isMobile) {
    console.log('非移动端设备，不自动打开app');
    return;
  }
  
  const scheme = device === 'ios' ? APP_SCHEME_IOS : APP_SCHEME_ANDROID;
  console.log('页面加载，自动尝试打开App:', scheme);
  
  let appOpened = false;
  const startTime = Date.now();
  
  // 检测到app打开
  const markAppOpened = () => {
    if (appOpened) return;
    appOpened = true;
    console.log('检测到App已打开，准备返回上一页');
    
    // app成功打开后，返回上一页
    setTimeout(() => {
      goBack();
    }, 300);
  };
  
  // 监听页面可见性变化
  const visibilityHandler = () => {
    if (document.hidden) {
      console.log('visibilitychange: 页面变为hidden，App已打开');
      markAppOpened();
    }
  };
  
  // 监听页面隐藏事件
  const pagehideHandler = () => {
    console.log('pagehide: 页面隐藏，App已打开');
    markAppOpened();
  };
  
  // 清理所有监听器
  const cleanupListeners = () => {
    document.removeEventListener('visibilitychange', visibilityHandler);
    window.removeEventListener('pagehide', pagehideHandler);
  };
  
  // 添加监听器
  document.addEventListener('visibilitychange', visibilityHandler);
  window.addEventListener('pagehide', pagehideHandler);
  
  // 尝试打开App
  window.location.href = scheme;
  
  // 设置超时检测
  setTimeout(() => {
    cleanupListeners();
    
    const elapsedTime = Date.now() - startTime;
    console.log(`自动打开检测结束: appOpened=${appOpened}, elapsedTime=${elapsedTime}ms, document.hidden=${document.hidden}`);
    
    // 只有在明确检测到app打开时才返回上一页
    // 如果用户点击了取消或app未安装，页面不会变为hidden，就停留在当前页面
    if (!appOpened) {
      console.log('App未打开或用户取消，停留在下载页面');
    }
  }, 2500);
};

// 页面加载时初始化
onMounted(async () => {
  // 确保页面滚动到顶部
  window.scrollTo({
    top: 0,
    behavior: 'instant'
  });
  
  // 获取下载链接信息
  await fetchDownloadInfo()
  
  // 延迟一点时间再尝试打开app，确保页面完全加载
  setTimeout(() => {
    tryAutoOpenApp();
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
      <button type="button" class="down" @click="handleOpenApp" :disabled="isLoading">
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
