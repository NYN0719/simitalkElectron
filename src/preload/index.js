import { contextBridge, ipcRenderer, clipboard, nativeImage } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// 核心API，应用启动时立即加载
const coreApi = {
  clipboard: {
    writeText: (text) => clipboard.writeText(text),
    readText: () => clipboard.readText(),
  },
  // 其他核心功能...
}

// 延迟加载的API
const lazyApi = {
  clipboard: {
    writeImage: (imagePath) => {
      const image = nativeImage.createFromPath(imagePath);
      clipboard.writeImage(image);
    },
    readImage: () => clipboard.readImage().toDataURL(),
    writeFiles: (filePaths) => {
      clipboard.writeBuffer('application/x-moz-file', Buffer.from(filePaths));
    },
    readFiles: () => {
      try {
        const formats = [
          'application/x-moz-file',
          'public.file-url',
          'NSFilenamesPboardType'
        ];
        
        for (const format of formats) {
          try {
            const buffer = clipboard.readBuffer(format);
            if (buffer && buffer.length > 0) {
              return buffer.toString().split('\n');
            }
          } catch (e) {
            continue;
          }
        }
        return [];
      } catch (error) {
        console.error('读取剪贴板文件失败:', error);
        return [];
      }
    }
  },
  // 文件操作相关API
  readFile: (url) => ipcRenderer.invoke('read-file', url),
  downloadFile: (url) => ipcRenderer.invoke('download-file', url),
  saveImageByBase64: (base64) => ipcRenderer.invoke('save-image-by-base64', base64),
  downloadChatFile: (item) => ipcRenderer.invoke('download-chat-file', item),
  screenshots: () => ipcRenderer.invoke('screenshots'),
  getImageBase64: (imagePath) => ipcRenderer.invoke('request-image-base64', imagePath),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  // 文件上传下载相关API
  openFileDialog: (data) => ipcRenderer.invoke('open-file-dialog', data),
  startUploadFile: (data) => ipcRenderer.send('start-upload-file', data),
  cancleUploadFile: (data) => ipcRenderer.send('cancle-upload-file', data),
  pauseUploadFile: (data) => ipcRenderer.send('pause-upload-file', data),
  continueUploadFile: (data) => ipcRenderer.send('continue-upload-file', data),
  againUploadFile: (data) => ipcRenderer.send('again-upload-file', data),
  startDownFile: (data) => ipcRenderer.send('start-down-flie', data),
  againDownFile: (data) => ipcRenderer.send('again-down-flie', data),
  pauseDownFile: (data) => ipcRenderer.send('pause-down-flie', data),
  continueDownFile: (data) => ipcRenderer.send('continue-down-flie', data),
  downloadImage: (msgItem) => ipcRenderer.invoke('download-image', msgItem),
  copyFileToDownloads: (filePath) => ipcRenderer.invoke('copy-file-to-downloads', filePath),
  checkFileExists: (filePath) => ipcRenderer.invoke('check-file-exists', filePath),
}

// 暴露API到渲染进程
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', coreApi)
    
    // 延迟加载非核心API
    setTimeout(() => {
      contextBridge.exposeInMainWorld('lazyApi', lazyApi)
    }, 1000)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = coreApi
  setTimeout(() => {
    window.lazyApi = lazyApi
  }, 1000)
}

// 音频处理
ipcRenderer.on('play-notification-sound', (event, soundPath) => {
  try {
    const audio = new Audio();
    audio.volume = 1.0;
    const audioUrl = new URL(`file://${soundPath}`).href;
    audio.src = audioUrl;
    
    audio.preload = 'auto';
    audio.onerror = (error) => {
      console.error('音频加载错误:', error.target.error.code, error.target.error.message);
    };

    audio.addEventListener('loadeddata', () => {
      console.log('音频文件加载成功');
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error('播放提示音失败:', error);
        });
      }
    });

    audio.addEventListener('error', (error) => {
      console.error('音频加载失败:', error.target.error);
    });

  } catch (error) {
    console.error('创建音频对象失败:', error);
  }
});
