<template>
  <div class="qr-code-preview">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-center">
        <span class="title">{{ getI18nPath('title') }}</span>
      </div>
    </div>
    <div class="out-container">
      <!-- 主内容区域 -->
      <div class="content-container">
        <div class="qr-content">
          <!-- 群信息 -->
          <div class="group-info">
            <div class="group-avatar">
              <!-- 群头像骨架屏 -->
              <div v-if="!avatarLoaded" class="avatar-skeleton"></div>
              <img v-show="avatarLoaded" :src="groupInfo.faceURL || defaultAvatar" :alt="groupInfo.groupName" 
                   @load="onAvatarLoad" @error="onAvatarError" />
            </div>
            <div class="group-name">{{ groupInfo.groupName }} </div>
          </div>
          <el-divider style="margin: 0" />

          <!-- 提示文字 -->
          <div class="tip-text">{{ getI18nPath('tips') }}</div>

          <!-- 二维码区域 -->
          <div class="qr-code-container" ref="qrCodeContainer">
            <!-- 二维码骨架屏 -->
            <div v-if="!qrCodeLoaded && qrCodeUrl" class="qr-code-skeleton"></div>
            <!-- 二维码加载中状态 -->
            <div v-else-if="!qrCodeUrl" class="qr-code-loading">
              <el-icon class="loading-icon">
                <Loading />
              </el-icon>
            </div>
            <!-- 实际二维码 -->
            <img v-show="qrCodeLoaded && qrCodeUrl" :src="qrCodeUrl" :alt="getI18nPath('title')" class="qr-code-image"
              @load="onQrCodeLoad" @error="onQrCodeError" :class="{ 'whiteMask': groupInfo.groupUserReport == 1 }" />
            <p v-if="groupInfo.groupUserReport == 1" class="checkTips">{{ getI18nPath('checkTips') }}</p>
          </div>
        </div>
      </div>
      <!-- 底部文字 -->
      <div class="bottom-text">{{ getI18nPath('joinGroup') }}</div>
      <!-- 保存按钮 -->
      <div class="save-button-container" v-if="groupInfo.groupUserReport == 0">
        <el-button type="text" @click="saveQrCode" class="save-button">
          {{ getI18nPath('saveImage') }}
        </el-button>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { Loading } from '@element-plus/icons-vue'
import { createMessage } from '@/common/plugins/globalMessage'
import useI18nPath from '@/hook/useI18n'

const { getI18nPath } = useI18nPath(__I18N_PATH__)
const ipcRenderer = window.electron.ipcRenderer
const route = useRoute()

// 响应式数据
const qrCodeUrl = ref('')
const groupInfo = ref({
  groupName: '',
  groupUserCount: 0,
  faceURL: '',
  groupQrcodeUrl: ''
})
const qrCodeContainer = ref(null)
const defaultAvatar = ref(new URL('../assets/def.png', import.meta.url).href)
const avatarLoaded = ref(false)
const qrCodeLoaded = ref(false)

// 初始化数据
const initQrCode = (query) => {
  const { groupName, faceURL, groupQrcodeUrl, groupUserCount, groupUserReport } = query

  groupInfo.value = {
    groupName: decodeURIComponent(groupName || ''),
    faceURL: decodeURIComponent(faceURL || ''),
    groupQrcodeUrl: decodeURIComponent(groupQrcodeUrl || ''),
    groupUserCount: decodeURIComponent(groupUserCount || ''),
    groupUserReport: decodeURIComponent(groupUserReport || ''),
  }

  // 重置加载状态
  avatarLoaded.value = false
  qrCodeLoaded.value = false

  // 设置二维码URL
  if (groupInfo.value.groupQrcodeUrl) {
    qrCodeUrl.value = groupInfo.value.groupQrcodeUrl
  }
}

// 头像加载完成处理
const onAvatarLoad = () => {
  avatarLoaded.value = true
}

// 头像加载错误处理
const onAvatarError = () => {
  avatarLoaded.value = true // 显示默认头像
}

// 二维码加载完成处理
const onQrCodeLoad = () => {
  qrCodeLoaded.value = true
}

// 二维码加载错误处理
const onQrCodeError = (e) => {
  console.error('QR code load error:', e)
  qrCodeLoaded.value = true // 停止显示骨架屏
  createMessage(getI18nPath('qrCodeLoadError'))
}

// 保存二维码图片
const saveQrCode = async () => {
  if (!qrCodeUrl.value) {
    createMessage(getI18nPath('qrCodeNotLoad'))
    return
  }

  try {
    const handleSaveFileResponse = async (_, response) => {
      if (response.success) {
        createMessage(getI18nPath('saveSuccess'))
      } else {
        createMessage(response.error || getI18nPath('saveFail'))
      }
      ipcRenderer.removeListener('save-qr-code-response', handleSaveFileResponse)
    }

    ipcRenderer.on('save-qr-code-response', handleSaveFileResponse)

    // 获取content-container元素的位置和尺寸
    const contentContainer = document.querySelector('.content-container')
    if (!contentContainer) {
      createMessage(getI18nPath('saveFail'))
      return
    }

    const rect = contentContainer.getBoundingClientRect()

    // 生成文件名
    const fileName = `${groupInfo.value.groupName || getI18nPath('group')}_${getI18nPath('qrCode')}.png`

    // 发送保存请求，包含截图区域信息
    ipcRenderer.send('save-qr-code', {
      fileName: fileName,
      captureArea: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    })
  } catch (error) {
    console.error('Save QR code error:', error)
    createMessage(getI18nPath('saveFail'))
  }
}


// 组件挂载
onMounted(async () => {
  // 初始化数据
  if (route.query) {
    initQrCode(route.query)
  }

  // 监听窗口URL更新
  ipcRenderer.on('update-window-url', (_, query) => {
    const queryObj = Object.fromEntries(new URLSearchParams(query))
    initQrCode(queryObj)
  })
})

// 组件卸载
onBeforeUnmount(() => {
  // 清理事件监听
  ipcRenderer.removeAllListeners('save-qr-code-response')
  ipcRenderer.removeAllListeners('update-window-url')
})
</script>

<style scoped lang="less">
.qr-code-preview {
  width: 100vw;
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;
  align-items: center;
  overflow: hidden;

  .toolbar {
    height: 40px;
    width: 100%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: drag;
    background: transparent;
    border-bottom: 1px solid #e5e5e5;

    .toolbar-center {
      display: flex;
      align-items: center;
      justify-content: center;

      .title {
        font-size: 16px;
        font-weight: 500;
        color: #333;
      }
    }
  }
  .out-container{
    overflow: auto;
    flex: 1;
   
  }
  .content-container {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 30px;

    .qr-content {
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      text-align: center;
      padding: 25px 50px;

      .group-info {
        display: flex;
        flex-direction: column;
        align-items: center;

        .group-avatar {
          width: 50px;
          height: 50px;
          position: relative;

          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 8px;
          }

          .avatar-skeleton {
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            border-radius: 8px;
            animation: skeleton-loading 1.5s infinite;
          }
        }

        .group-name {
          font-size: 14px;
          font-weight: 500;
          color: #1A1A1A;
          word-break: break-all;
          text-align: center;
          user-select: text;
          line-height: 1.1;
          padding: 10px 0;
          width: 200px;
        }
      }

      .tip-text {
        font-size: 13px;
        color: #181818;
        margin-bottom: 16px;
        margin-top: 12px;
        line-height: 1;
        user-select: text;
        width: 208px;
      }

      .qr-code-container {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 200px;
        position: relative;

        .qr-code-image {
          width: 200px;
          height: 200px;
          border-radius: 8px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
        }

        .qr-code-skeleton {
          width: 200px;
          height: 200px;
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          border-radius: 8px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
          animation: skeleton-loading 1.5s infinite;
        }

        .qr-code-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #999;

          .loading-icon {
            font-size: 24px;
            margin-bottom: 8px;
            animation: rotate 1s linear infinite;
          }

          span {
            font-size: 14px;
          }
        }
      }

      .whiteMask {
        filter: blur(5px) opacity(0.5);
      }

      .checkTips {
        position: absolute;
      }
    }
  }

  .bottom-text {
    font-size: 12px;
    color: #333;
    margin-top: 15px;
    font-weight: 500;
    text-align: center;
  }

  .save-button-container {
    margin-top: 2px;
    text-align: center;
    .save-button {
      padding: 12px 32px;
      font-size: 14px;
      border-radius: 8px;
      font-weight: 500;
      min-width: 120px;
    }
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@keyframes skeleton-loading {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
</style>