<template>
  <div class="qr-code-preview">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-center">
        <span class="title">群二维码</span>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="content-container">
      <div class="qr-content">
        <!-- 群信息 -->
        <div class="group-info">
          <div class="group-avatar">
            <img :src="groupInfo.faceURL || defaultAvatar" :alt="groupInfo.groupName" />
          </div>
          <div class="group-name">{{ groupInfo.groupName }}</div>
          <div class="group-user-count">({{ groupInfo.groupUserCount }})</div>
        </div>

        <!-- 提示文字 -->
        <div class="tip-text">访问SimiTalk.top下载SimiTalk扫码</div>

        <!-- 二维码区域 -->
        <div class="qr-code-container" ref="qrCodeContainer">
          <img 
            v-if="qrCodeUrl" 
            :src="qrCodeUrl" 
            alt="群二维码" 
            class="qr-code-image"
            @error="onQrCodeError"
          />
          <div v-else class="qr-code-loading">
            <el-icon class="loading-icon"><Loading /></el-icon>
            <span>加载中...</span>
          </div>
        </div>

        <!-- 底部文字 -->
        <div class="bottom-text">扫一扫加入群聊</div>

        <!-- 保存按钮 -->
        <div class="save-button-container">
          <el-button type="text"  @click="saveQrCode" class="save-button">
            保存图片
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { Download, Loading } from '@element-plus/icons-vue'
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

// 初始化数据
const initQrCode = (query) => {
  const { groupName, faceURL, groupQrcodeUrl, groupUserCount } = query
  
  groupInfo.value = {
    groupName: decodeURIComponent(groupName || ''),
    faceURL: decodeURIComponent(faceURL || ''),
    groupQrcodeUrl: decodeURIComponent(groupQrcodeUrl || ''),
    groupUserCount: decodeURIComponent(groupUserCount || '')
  }
  
  // 设置二维码URL
  if (groupInfo.value.groupQrcodeUrl) {
    qrCodeUrl.value = groupInfo.value.groupQrcodeUrl
  }
}

// 二维码加载错误处理
const onQrCodeError = (e) => {
  console.error('QR code load error:', e)
  createMessage('二维码加载失败')
}

// 保存二维码图片
const saveQrCode = async () => {
  if (!qrCodeUrl.value) {
    createMessage('二维码未加载完成')
    return
  }

  try {
    const handleSaveFileResponse = async (_, response) => {
      if (response.success) {
        createMessage('保存成功')
      } else {
        createMessage(response.error || '保存失败')
      }
      ipcRenderer.removeListener('save-qr-code-response', handleSaveFileResponse)
    }
    
    ipcRenderer.on('save-qr-code-response', handleSaveFileResponse)
    
    // 生成文件名
    const fileName = `${groupInfo.value.groupName || '群聊'}_二维码.png`
    
    // 发送保存请求
    ipcRenderer.send('save-qr-code', {
      url: qrCodeUrl.value,
      fileName: fileName
    })
  } catch (error) {
    console.error('Save QR code error:', error)
    createMessage('保存失败')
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
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;

  .toolbar {
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: drag;
    background: #fff;
    border-bottom: 1px solid #e5e5e5;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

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

  .content-container {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    overflow: auto;

    .qr-content {
      background: #fff;
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      text-align: center;
      max-width: 400px;
      width: 100%;

      .group-info {
        display: flex;
        align-items: center;
        margin-bottom: 30px;

        .group-avatar {
          width: 60px;
          height: 60px;
          border-radius: 12px;
          overflow: hidden;
          margin-bottom: 12px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
        }

        .group-name {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          max-width: 300px;
          word-break: break-word;
        }
        .group-user-count{
          font-size: 14px;
          color: #666;
          margin-top: 10px;
        }
      }

      .tip-text {
        font-size: 14px;
        color: #666;
        margin-bottom: 30px;
        line-height: 1.4;
      }

      .qr-code-container {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 30px;
        min-height: 200px;

        .qr-code-image {
          width: 200px;
          height: 200px;
          border-radius: 8px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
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

      .bottom-text {
        font-size: 16px;
        color: #666;
        margin-bottom: 20px;
        font-weight: 500;
      }

      .save-button-container {
        .save-button {
          padding: 12px 32px;
          font-size: 14px;
          border-radius: 8px;
          font-weight: 500;
          min-width: 120px;
        }
      }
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

// 响应式设计
@media (max-width: 480px) {
  .qr-code-preview {
    .content-container {
      padding: 10px;

      .qr-content {
        padding: 20px;
        margin: 0;

        .qr-code-container {
          .qr-code-image {
            width: 160px;
            height: 160px;
          }
        }
      }
    }
  }
}
</style>