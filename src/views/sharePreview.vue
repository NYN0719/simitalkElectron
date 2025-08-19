<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import avatar from '@/assets/images/like-icon.png'
import shareArticle from '@/components/shareArticle.vue';
import ShareImg from '@/components/shareImg.vue';
import ShareVideo from '@/components/shareVideo.vue';
import ShareFile from '@/components/shareFile.vue';

// 路由对象
const route = useRoute();
const router = useRouter();
const { t } = useI18n();

// 存储URL参数
const contentType = ref('')
const linkUrl = ref('')
const userNick = ref('')
const userHeadUrl = ref('')
const fileName = ref('') // 文件名（用于file类型）
const fileSizeText = ref('') // 已格式化的文件大小文本
const loading = ref(true)

// 解析URL参数
onMounted(() => {
  try {
    const q = route?.query || {}
    contentType.value = (q.contentType || q.type || '').toString()
    linkUrl.value = (q.linkUrl || q.url || '').toString()
    userNick.value = (q.userNick || q.nick || '').toString()
    userHeadUrl.value = (q.userHeadUrl || q.avatar || '').toString()

    // 兜底：直接从window.location解析
    if (!contentType.value || !linkUrl.value || !userNick.value || !userHeadUrl.value) {
      try {
        const url = new URL(window.location.href)
        contentType.value ||= url.searchParams.get('contentType') || url.searchParams.get('type') || ''
        linkUrl.value ||= url.searchParams.get('linkUrl') || url.searchParams.get('url') || ''
        userNick.value ||= url.searchParams.get('userNick') || url.searchParams.get('nick') || ''
        userHeadUrl.value ||= url.searchParams.get('userHeadUrl') || url.searchParams.get('avatar') || ''
      } catch (e) {
        console.warn('URL构造解析失败，跳过兜底解析')
      }
    }

    // 若是文件类型，解析文件信息
    if (contentType.value === 'file') {
      // 1) 从 linkUrl 内部解析
      const { name, sizeBits } = parseFileInfoFromUrl(linkUrl.value || '')
      // 2) 顶层 query 兜底
      const qsName = (q.fileName || '').toString()
      const qsSizeNum = Number(q.fileSize)
      const qsSizeBits = Number.isFinite(qsSizeNum) ? qsSizeNum : null // 若传的是字节请改为 qsSizeNum * 8

      fileName.value = name || decodeURIComponent(qsName)
      fileSizeText.value = convertBitToHuman(sizeBits ?? qsSizeBits)
    }

    console.log('解析到的分享参数:', {
      contentType: contentType.value,
      linkUrl: linkUrl.value,
      userNick: userNick.value,
      userHeadUrl: userHeadUrl.value,
      fileName: fileName.value,
      fileSizeText: fileSizeText.value,
    })
  } catch (err) {
    console.error('解析URL参数失败:', err)
  } finally {
    loading.value = false
  }
})

// 根据contentType返回分享文案
function getShareText() {
  switch (contentType.value) {
    case 'image':
      return '给你分享了一个图片'
    case 'video':
      return '给你分享了一个视频'
    case 'file':
      return '给你分享了一个文件'
    case 'community':
      return '给你分享了一个文章'
    default:
      return '给你分享了一个内容'
  }
}

// 从URL中解析文件名与大小（若存在于query）
function parseFileInfoFromUrl(rawUrl) {
  try {
    const u = new URL(rawUrl)
    const queryName = u.searchParams.get('fileName')
    const querySize = u.searchParams.get('fileSize')
    const pathName = decodeURIComponent(u.pathname.split('/').pop() || '')

    let sizeBits = null
    if (querySize && !isNaN(Number(querySize))) {
      sizeBits = Number(querySize)
    }

    const name = (queryName || pathName || '').trim()
    return { name, sizeBits }
  } catch (e) {
    // 兜底：简单手动解析
    try {
      const [path, qs] = rawUrl.split('?')
      const params = new URLSearchParams(qs || '')
      const queryName = params.get('fileName')
      const querySize = params.get('fileSize')
      const pathName = decodeURIComponent((path || '').split('/').pop() || '')
      let sizeBits = null
      if (querySize && !isNaN(Number(querySize))) {
        sizeBits = Number(querySize)
      }
      const name = (queryName || pathName || '').trim()
      return { name, sizeBits }
    } catch {
      return { name: '', sizeBits: null }
    }
  }
}

// bit -> 人类可读（KB/MB）
function convertBitToHuman(bitSize) {
  if (!bitSize || isNaN(bitSize)) return ''
  const mb = bitSize / (1024 * 1024 * 8)
  if (mb >= 1) return `${mb.toFixed(2)} MB`
  const kb = bitSize / (1024 * 8)
  if (kb >= 1) return `${kb.toFixed(2)} KB`
  // 小于1KB时显示字节（bits -> bytes）
  const bytes = Math.floor(bitSize / 8)
  return `${bytes} B`
}

function goBack() {
  router.push({ name: "homeView" });
}
</script>

<template>
  <div class="box">
    <!-- <div class="header">
      <div class="title">
        好友邀请
      </div>
      <img src="@/assets/images/share-back.png" class="back-icon" @click="goBack">
    </div> -->
    <div class="content">
      <!-- 骨架屏：用户信息卡片 -->
      <template v-if="loading">
        <div class="skeleton-share-info">
          <div class="skeleton-name-avatar">
            <div class="skeleton-avatar-small"></div>
            <div class="skeleton-name"></div>
          </div>
          <div class="skeleton-share-text"></div>
        </div>
        <!-- 骨架屏：内容卡片 -->
        <div class="skeleton-card">
          <div class="skeleton-header"></div>
          <div class="skeleton-text"></div>
          <div class="skeleton-img"></div>
          <div class="skeleton-footer"></div>
        </div>
      </template>
      <template v-else>
        <div class="share-info">
          <div class="name-avatar">
            <div class="avatar">
              <img v-lazy="userHeadUrl" class="avatar" />
            </div>
            <div class="name">
              {{ userNick  }}
            </div>
          </div>
          <div class="share-text">
            {{ getShareText() }}
          </div>
        </div>
        <shareArticle v-if="contentType === 'community'" :linkUrl="linkUrl" />
        <ShareImg v-if="contentType === 'image'" class="share-img" :src="linkUrl" />
        <ShareVideo v-if="contentType === 'video'" class="share-video" :src="linkUrl" />
        <ShareFile v-if="contentType === 'file'" class="share-file" :src="linkUrl" :name="fileName" :size="fileSizeText" />
      </template>
    </div>
  </div>
</template>

<style scoped>
.box {
  width: 100%;
  height: 100vh;
  overflow: auto;
  max-width: 768px;
  margin: 0 auto;
  background: #F8F8F8;
}

.header {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
  position: relative;
  padding: 14px 0px;
}

.back-icon {
  width: 22px;
  height: 22px;
  position: absolute;
  top: translateY(-50%);
  left: 10px;
}

.title {
  color: #EDEDED;
  font-family: "PingFang SC";
  font-size: 18.75px;
  font-style: normal;
  font-weight: 500;
  line-height: 34.943px;
  /* 186.364% */
}

.content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.share-info {
  padding: 16px 0px 26px 0px;
  background-color: #fff;
  width: 100%;
  position: relative;
  border-bottom: 1px solid #D3D3D3;
}

.share-info::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 9%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 10px solid #D3D3D3;
}

.share-info::before {
  content: '';
  position: absolute;
  bottom: -9px;
  left: 9%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 9px solid transparent;
  border-right: 9px solid transparent;
  border-top: 9px solid #fff;
  z-index: 10;
}

.name-avatar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  width: 90%;
  margin: 0 auto;

}

.avatar {
  border-radius: 14px;
  height: 37px;
  width: 37px;
}

.name {
  color: #000;
  font-family: "PingFang SC";
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 150%;
  /* 24px */
}

.share-text {
  color: #000;
  font-family: "PingFang SC";
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 150%;
  /* 24px */


  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 90%;
  margin: 0 auto;
  margin-top: 11px;
}

/* 骨架屏样式（与homeView一致） */
.skeleton-share-info {
  width: 95%;
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  animation: skeleton-loading 1.2s infinite linear;
}
.skeleton-name-avatar { display: flex; align-items: center; gap: 10px; }
.skeleton-avatar-small { width: 40px; height: 40px; border-radius: 50%; background: #eee; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-name { width: 100px; height: 20px; background: #eee; border-radius: 4px; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-share-text { width: 100%; height: 20px; background: #eee; border-radius: 4px; animation: skeleton-loading 1.2s infinite linear; }

.skeleton-card { width: 95%; margin-top: 20px; padding: 20px; background-color: #fff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); display: flex; flex-direction: column; gap: 10px; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-header { width: 100%; height: 40px; background: #eee; border-radius: 8px; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-text { width: 100%; height: 20px; background: #eee; border-radius: 4px; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-img { width: 100%; height: 200px; background: #eee; border-radius: 8px; margin-top: 10px; animation: skeleton-loading 1.2s infinite linear; }
.skeleton-footer { width: 100%; height: 40px; background: #eee; border-radius: 8px; animation: skeleton-loading 1.2s infinite linear; }
</style>