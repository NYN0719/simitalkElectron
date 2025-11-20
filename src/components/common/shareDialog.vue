<template>
  <el-dialog
    v-model="dialogVisible"
    :close-on-click-modal="true"
    :show-close="false"
    :lock-scroll="false"
    width="450px"
    align-center
    class="share-dialog"
    @close="handleClose"
  >
    <template #header>
      <div class="dialog-title">分享</div>
    </template>
    
    <div class="dialog-content">
      <!-- 分享地址 -->
      <div class="share-url-section">
        <div class="url-container">
          <span class="url-label">地址：</span>
          <span class="url-text">{{ shareUrl }}</span>
          <el-button class="copy-btn" type="primary" @click="copyUrl">
            复制
          </el-button>
        </div>
      </div>
      
      <!-- 分享选项 -->
      <div class="share-options-section">
        <div class="options-title">分享选项</div>
        <div class="share-options">
          <div 
            v-for="option in shareOptions" 
            :key="option.name"
            class="share-option"
            @click="handleShare(option)"
          >
            <div class="option-icon">
              <img :src="option.icon" :alt="option.name" />
            </div>
            <div class="option-name">{{ option.name }}</div>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
// 导入图标
import facebookIcon from '@/assets/images/face-book.png'
import wechatIcon from '@/assets/images/wechat.png'
import gmailIcon from '@/assets/images/gmail.png'
import linkedinIcon from '@/assets/images/linkedin.png'
import outlookIcon from '@/assets/images/outlook.png'
import tg from '@/assets/images/tg.png'
import x from '@/assets/images/x.png'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  articleId: {
    type: [String, Number],
    default: ''
  }
})

const emit = defineEmits(['update:visible'])

const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value)
})

// 生成分享链接
const shareUrl = computed(() => {
  return `https://www.simitalk.top/appdownload/?communityId=${props.articleId}`
})

// 分享选项配置
const shareOptions = ref([
  {
    name: 'Facebook',
    icon: facebookIcon,
    type: 'facebook'
  },
  {
    name: '微信',
    icon: wechatIcon,
    type: 'wechat'
  },
  {
    name: 'Gmail',
    icon: gmailIcon,
    type: 'gmail'
  },
  {
    name: 'Linkedin',
    icon: linkedinIcon,
    type: 'linkedin'
  },
  {
    name: 'Outlook',
    icon: outlookIcon,
    type: 'outlook'
  },
  {
    name: 'Telegram',
    icon: tg,
    type: 'telegram'
  },
  {
    name: 'X',
    icon: x,
    type: 'x'
  }
])

// 复制链接
const copyUrl = async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    ElMessage.success('链接已复制到剪贴板')
  } catch (err) {
    // 降级方案
    const textArea = document.createElement('textarea')
    textArea.value = shareUrl.value
    document.body.appendChild(textArea)
    textArea.select()
    document.execCommand('copy')
    document.body.removeChild(textArea)
    ElMessage.success('链接已复制到剪贴板')
  }
}

// 处理分享
const handleShare = (option) => {
  // 根据不同平台打开分享链接
  switch (option.type) {
    case 'facebook':
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    case 'linkedin':
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    case 'gmail':
      window.open(`mailto:?body=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    case 'wechat':
      // 微信分享需要特殊处理，这里先提示
      ElMessage.info('请复制链接到微信分享')
      copyUrl()
      break
    case 'outlook':
      window.open(`mailto:?body=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    case 'telegram':
      window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    case 'x':
      window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl.value)}`, '_blank')
      break
    default:
      ElMessage.info('分享功能开发中')
  }
}

// 关闭弹窗
const handleClose = () => {
  emit('update:visible', false)
}
</script>

<style scoped>
.share-dialog {
  border-radius: 38px;
}

.dialog-title {
  color: #000;
  text-align: center;
  font-family: "PingFang SC";
  font-size: 20px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}

.dialog-content {
  padding: 20px 0;
}

.share-url-section {
  margin-bottom: 30px;
}

.url-container {
  display: flex;
  align-items: center;
  gap: 12px;
}

.url-label,
.url-text {
 color: #000;
font-family: "PingFang SC";
font-size: 18px;
font-style: normal;
font-weight: 400;
line-height: normal;
}

.url-text {
  flex: 1;
  font-size: 14px;
  color: #666;
  word-break: break-all;
  line-height: 1.4;
}

.copy-btn {
  padding: 12px 20px;
  font-size: 14px;
  border-radius: 8px;
  white-space: nowrap;
}

.share-options-section {
  margin-top: 20px;
}

.options-title {
color: #000;
font-family: "PingFang SC";
font-size: 18px;
font-style: normal;
font-weight: 500;
line-height: 150%; /* 36px */
margin-bottom: 16px;
}

.share-options {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;
  justify-items: center;
}

.share-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s;
}

.share-option:hover {
  transform: scale(1.05);
}

.option-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  overflow: hidden;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
}

.option-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.option-name {
  font-size: 14px;
  color: #1a1a1a;
  text-align: center;
}

/* Element Plus 弹窗样式覆盖 */

:deep(.el-dialog__header) {
  padding: 20px 20px 0;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.el-dialog__body) {
  padding: 0 20px 20px;
}

:deep(.el-dialog__close) {
  font-size: 18px;
  color: #999;
}
</style>

<!-- 全局样式，确保圆角生效 -->
<style>
.el-dialog.share-dialog {
  border-radius: 30px !important;
}

.el-overlay .el-dialog {
  border-radius: 30px !important;
}
</style>
