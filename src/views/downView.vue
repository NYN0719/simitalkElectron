<script setup>
import { ref } from 'vue';
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const isAppInstalled = ref(false)

// 定义应用 URL Scheme（需替换为实际值）
const APP_SCHEME_ANDROID = "simi://open"
const APP_SCHEME_IOS = "k9j36d://"

// 定义下载链接
const DOWNLOAD_IOS = 'https://simitalk.top'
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
  const device = detectDevice()
  const scheme = device == 'ios' ? APP_SCHEME_IOS : APP_SCHEME_ANDROID
  // 尝试打开应用
  window.location.href = scheme
  // 设置检测超时（建议2秒内未跳转则认为未安装）
  setTimeout(() => {
    if (!isAppInstalled.value) {
      // 根据设备类型跳转下载
      if (device === 'ios') {
        window.location.href = DOWNLOAD_IOS
      } else if (device === 'android') {
        // 安卓处理（支持直接下载或应用商店跳转）
        const ua = navigator.userAgent.toLowerCase()
        if (ua.includes('micromessenger')) {
          // 微信环境特殊处理
          window.location.href = 'weixin://dl/businessWebview/link?url=' + encodeURIComponent(DOWNLOAD_ANDROID)
        } else {
          window.location.href = DOWNLOAD_ANDROID
        }
      }
    }
  }, 2000)

  // 监听页面可见性变化（用于iOS检测）
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      isAppInstalled.value = true
      // window.location.reload() // 重新加载页面
    }
  })
}
</script>

<template>
  <div class="box">
    <div class="header">
      <div class="header_logo">
        <img src="../assets/images/icon.png" class="icon-img" />
      </div>
      <div class="header_text">
        <div class="header_text_title">SimiTalk</div>
        <div class="header_text_desc">{{ t("downView.downAppTips") }}</div>
      </div>
    </div>
    <div class="content">
      <img src="../assets/images/downloadConten.png" alt="" />
    </div>
    <div class="footer_down">
      <div class="down" @click="handleDownload">
        <span class="down-text">{{ t("downView.downTips") }}</span>
      </div>
      <div class="open" @click="handleDownload">
        <span class="open-text">{{ t("downView.openApp") }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.box {
  background: url("../assets/images/downLoadBg.jpg") no-repeat;
  background-size: 100% 100%;
  overflow: hidden;
  width: 90vw;
  max-width: 375px;
  min-width: 320px;
  margin: 0 auto;
}
.header {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 40px;
  align-items: stretch;
}
.header_logo {
  width: 52px;
  height: 52px;
}
.icon-img {
  width: 100%;
}
.header_text {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 5px 10px;
}
.header_text_title {
  color: #000;
  text-align: center;
  font-feature-settings: "liga" off, "clig" off;
  font-family: PangMenZhengDao;
  font-size: 22px;
  font-style: normal;
  font-weight: 400;
}
.header_text_desc {
  color: #000;
  text-align: center;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
}
.content {
  width: 60%;
  margin: 100px auto 0;
  // overflow: hidden;

  img {
    width: 100%;
    height: 100%;
  }
}
.footer_down {
  width: 90vw;
  max-width: 375px;
  min-width: 320px;
  left: 50%;
  transform: translateX(-50%);
  height: 40%;
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: url('../assets/images/Subtract.png') no-repeat;
  background-size: 100% 100%;
  background-repeat: no-repeat;

}

.down {
  width: 80%;
  max-width: 420px;
  height: 60px;
  background: linear-gradient(90deg, #3D8AF5 0%, #3DB6F5 100%);
  border-radius: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(61,138,245,0.08);
  cursor: pointer;
}

.down-text {
    color: #FFF;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
}

.open {
  width: 80%;
  max-width: 420px;
  height: 60px;
  border: 2px solid #3D8AF5;
  border-radius: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  cursor: pointer;
}

.open-text {
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
}
@media (max-width: 500px) {
  .box {
    width: 100vw;
    max-width: 100vw;
    min-width: 0;
    left: 0;
    transform: none;
  }
  .footer_down {
    width: 100vw;
    max-width: 100vw;
    min-width: 0;
    left: 0;
    transform: none;
  }
}
</style>
