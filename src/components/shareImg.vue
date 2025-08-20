<script setup>
import { ref, nextTick } from 'vue'

const showImagePreview = ref(false)
const previewImageUrl = ref('')

const props = defineProps({
  src: { type: String, default: '' }
})

// OSS 加速域名
const OSS_WEB_URL = 'https://oss-ga.simitalk.top'
function replaceOssHost(url) {
  try {
    const u = new URL(url)
    return `${OSS_WEB_URL}${u.pathname}${u.search}${u.hash}`
  } catch {
    return url
  }
}

// 轻量预取
function prefetchImage(url) {
  try { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = url } catch {}
}

const imgSrc = ref('')

async function applyOssAndReload(rawUrl) {
  const replaced = replaceOssHost(rawUrl)
  // 强制用新地址重新发起请求：先清空再赋值
  imgSrc.value = ''
  await nextTick()
  imgSrc.value = replaced
  prefetchImage(replaced)
}

// 初始化与变更时处理
applyOssAndReload(props.src)

function openPreview(url) {
  if (!url) return
  previewImageUrl.value = url
  showImagePreview.value = true
}

function closePreview() {
  showImagePreview.value = false
  previewImageUrl.value = ''
}
</script>

<template>
  <div class="box">
    <div class="share-content">
      <div class="share-media">
        <img v-if="imgSrc" :src="imgSrc" class="share-img" referrerpolicy="no-referrer" @click="openPreview(imgSrc)" />
        <div v-else class="share-img placeholder"></div>
      </div>
    </div>
    <!-- 预览层 -->
    <transition name="fade">
      <div v-if="showImagePreview" class="preview-mask" @click.self="closePreview">
        <img :src="previewImageUrl" class="preview-img" @click.stop />
        <button class="preview-close" @click="closePreview">×</button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.share-content{
  display: flex;
  align-items: flex-start;
  justify-content: center;
  margin-top: 26px;
}
.share-media{
  width: 90%;
  height: 100%;
  margin-top: 28px;
  margin: 0 auto;
  border-radius: 14px;
  box-shadow: 0 4.232px 14.705px 0 rgba(0, 0, 0, 0.15);
}
.share-img{
  width: 100%;
  height: 100%;
  border-radius: 14px;
}
.placeholder{
  background: #f2f2f2;
}

/* 预览层样式 */
.preview-mask{
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.preview-img{
  max-width: 92vw;
  max-height: 86vh;
  object-fit: contain;
  box-shadow: 0 10px 40px rgba(0,0,0,0.35);
}
.preview-close{
  position: absolute;
  top: 16px;
  right: 16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255,255,255,0.15);
  color: #fff;
  font-size: 22px;
  line-height: 36px;
  text-align: center;
}
/* 过渡动画 */
.fade-enter-active, .fade-leave-active{ transition: opacity .2s; }
.fade-enter-from, .fade-leave-to{ opacity: 0; }
</style>