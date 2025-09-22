<script setup>
import { ref, nextTick } from 'vue'
import { BASE_OSS_URL } from "@/config";

// 生成视频首帧作为封面
const videoRef = ref(null)
const transparentPoster = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
const videoPoster = ref(transparentPoster)
const isPlaying = ref(false)
const posterReady = ref(false)

const props = defineProps({
  src: { type: String, default: '' }
})

// OSS 加速域名

function replaceOssHost(url) {
  try {
    const u = new URL(url)
    return `${BASE_OSS_URL}${u.pathname}${u.search}${u.hash}`
  } catch {
    return url
  }
}

// 轻量预取
function prefetchVideoMetadata(url) {
  try {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.src = url
  } catch {}
}

const videoSrc = ref('')

async function applyOssAndReload(rawUrl) {
  const replaced = replaceOssHost(rawUrl)
  videoSrc.value = ''
  await nextTick()
  videoSrc.value = replaced
  prefetchVideoMetadata(replaced)
}

// 初始化
applyOssAndReload(props.src)

function captureFirstFrame() {
  const video = videoRef.value
  if (!video) return
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) return
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(video, 0, 0, width, height)
  try {
    videoPoster.value = canvas.toDataURL('image/jpeg', 0.8)
    posterReady.value = true
  } catch (e) {
    // ignore
  }
}

function onLoadedMetadata() {
  const video = videoRef.value
  if (!video) return
  const handleSeeked = () => {
    captureFirstFrame()
  }
  video.addEventListener('seeked', handleSeeked, { once: true })
  try {
    // 一些浏览器需要先稍微跳过0，防止黑帧
    video.currentTime = 0.01
  } catch (e) {
    setTimeout(captureFirstFrame, 300)
  }
}

function onLoadedData() {
  if (!videoPoster.value) captureFirstFrame()
}

function onCanPlay() {
  if (!videoPoster.value) captureFirstFrame()
}

function onPlay() {
  isPlaying.value = true
}

function onPause() {
  isPlaying.value = false
}

function playVideo() {
  const video = videoRef.value
  if (!video) return
  video.play()
  isPlaying.value = true
}
</script>


<template>
  <div class="box">
    <div class="share-content">
      <div class="share-media">
        <div class="video-wrapper">
          <video :controls="isPlaying" width="100%" height="100%" :src="videoSrc" ref="videoRef"
            :poster="videoPoster" preload="metadata" muted playsinline webkit-playsinline
            
            @loadedmetadata="onLoadedMetadata" @loadeddata="onLoadedData" @canplay="onCanPlay" @play="onPlay" @pause="onPause">
          </video>
          <img v-if="!isPlaying && posterReady" :src="videoPoster" class="video-poster-overlay" />
          <button v-if="!isPlaying" class="video-play-overlay" @click="playVideo"
            aria-label="Play video"></button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* keep existing styles */
.share-content{
  display: flex;
  align-items: flex-start;
  justify-content: center;
  margin-top: 26px;
}
.share-media{
  width: 90%;
  max-height: 300px;
  margin: 0 auto;
  margin-top: 28px;
  border-radius: 14px;
  box-shadow: 0 4.232px 14.705px 0 rgba(0, 0, 0, 0.15);
  display: flex;
  justify-content: center;
  align-items: center;
}
/* 视频封面覆盖层 */
.video-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}
.video-poster-overlay {
  position: absolute;
  inset: 0;
  max-width: 100%;
  max-height: 300px;
  width: auto;
  height: auto;
  object-fit: contain;
  pointer-events: none;
  margin: auto;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}
.video-play-overlay {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: none;
  background: rgba(0,0,0,0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.video-play-overlay::before {
  content: '';
  display: block;
  width: 0;
  height: 0;
  border-top: 12px solid transparent;
  border-bottom: 12px solid transparent;
  border-left: 18px solid #fff;
  margin-left: 4px;
}

/* 移除视频边框/描边/阴影 */
.share-content video {
  border: none;
  outline: none;
  box-shadow: none;
  background: transparent;
  border-radius: 14px;
  -webkit-appearance: none;
  appearance: none;
  display: block;
  max-width: 100%;
  max-height: 300px;
  width: auto;
  height: auto;
  object-fit: contain;
}
/* 尝试移除 WebKit/Chromium 控制栏的渐变背景（不同浏览器支持度不同） */
.share-content video::-webkit-media-controls-panel {
  background: transparent !important;
}
.share-content video::-webkit-media-controls-enclosure {
  background: transparent !important;
  box-shadow: none !important;
}
</style>