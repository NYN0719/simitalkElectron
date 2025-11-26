import { contextBridge, ipcRenderer, clipboard, nativeImage,app } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import path from "path";
import fs from 'fs';
import './statistics';
import './thirdParty';
// Custom APIs for renderer
// 自定义的主进程方法API
const api = {
  userDataPath:"",
  clipboard: {
    writeText: (text) => clipboard.writeText(text),
    readText: () => clipboard.readText(),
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
        // 尝试读取多种可能的剪贴板格式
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

  downloadPrivateFile: (url) => ipcRenderer.invoke('download-private-file', url),
  // 读取文件内容
  readFile: (url) => ipcRenderer.invoke('read-file', url),
  downloadFile: (url) => ipcRenderer.invoke('download-file', url),
  saveImageByBase64: (base64) => ipcRenderer.invoke('save-image-by-base64', base64),
  downloadChatFile: (item) => ipcRenderer.invoke('download-chat-file', item),
  screenshots: () => ipcRenderer.invoke('screenshots'),
  getImageBase64: (imagePath) => ipcRenderer.invoke('request-image-base64', imagePath),
  openExternal: (url) => {
    return ipcRenderer.invoke('open-external', url);
  },
  //选择文件
  openFileDialog: (data) => ipcRenderer.invoke('open-file-dialog', data),
  //打开文件
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  //开始上传
  startUploadFile: (data) => { ipcRenderer.send('start-upload-file', data) },
  //H5项目图片上传
  uploadImageForH5: (data) => {
    return ipcRenderer.invoke('upload-image-for-h5', {
      uploadId: data.uploadId || Date.now(),
      filePath: data.filePath,
      fileName: data.fileName,
      chunkSize: data.chunkSize || 5 * 1024 * 1024,
    });
  },
  // 渲染进程消息分发
  dispatchRendererMessage: (message) => {
    ipcRenderer.send('dispatch-renderer-message', message);
  },
  //取消上传
  cancleUploadFile: (data) => ipcRenderer.send('cancle-upload-file', data),
  //暂停上传
  pauseUploadFile: (data) => ipcRenderer.send('pause-upload-file', data),
  //继续上传
  continueUploadFile: (data) => ipcRenderer.send('continue-upload-file', data),
  //重新上传
  againUploadFile: (data) => ipcRenderer.send('again-upload-file', data),
  //开始下载
  startDownFile: (data) => ipcRenderer.send('start-down-flie', data),
  //重新下载
  againDownFile: (data) => ipcRenderer.send('again-down-flie', data),
  //暂停下载
  pauseDownFile: (data) => ipcRenderer.send('pause-down-flie', data),
  //继续下载
  continueDownFile: (data) => ipcRenderer.send('continue-down-flie', data),
  //复制文件到 downloads 文件夹
  downloadImage: (msgItem) => ipcRenderer.invoke('download-image', msgItem),
  downloadForwardImage: (msgItem) => ipcRenderer.invoke('download-forward-image', msgItem),
  // 下载视频缩略图
  downloadVideoImage: (msgItem,msgData) => ipcRenderer.invoke('download-video-image', msgItem,msgData),
  copyFileToDownloads: (filePath) => ipcRenderer.invoke('copy-file-to-downloads', filePath),
  // 获取文件信息
  checkFileExists:(filePath) => ipcRenderer.invoke('check-file-exists', filePath),
  // 获取文件大小
  getFileSize: (filePath) => ipcRenderer.invoke('get-file-size', filePath),
  // 获取文件名
  getFileBaseName: (filePath) => ipcRenderer.invoke('get-file-base-name', filePath),
  // 批量保存文件
  saveBatchFileToComputer: (fileList) => ipcRenderer.invoke('save-batch-file-to-computer', fileList),
  getAvatarPath(name,url) {
    let userDataPath = this.userDataPath;
    if(!userDataPath) {
      userDataPath = ipcRenderer.sendSync('getUserDataPath');
      this.userDataPath = userDataPath;
    }
    const avatarPath = path.join(userDataPath, 'avatars',`${name}.jpg`);
    if(!fs.existsSync(avatarPath)){
      this.downloadAvatar(name,url)
      return null;
    }
    return path.join(userDataPath, 'avatars',`${name}.jpg`);
  },
  downloadAvatar(name,url){
    if(!name || !url || !url.startsWith('http')) return;
    ipcRenderer.send('downloadUserAvatar',{url,name});
  },
  aesEncrypt: (msgId, pass) => ipcRenderer.invoke('aes-encrypt', {msgId, pass}),
  aesDecrypt: (msgId, pass) => ipcRenderer.invoke('aes-decrypt', {msgId, pass}),
  getFriendByUserId: (userId) => ipcRenderer.invoke('get-friend-by-user-id', userId),
  getGroupByGroupId: (groupId) => ipcRenderer.invoke('get-group-by-group-id', groupId),
  getFriendListOriginal: () => ipcRenderer.invoke('get-friend-list-original'),
  getFriendList: () => ipcRenderer.invoke('get-friend-list'),
  getGroupListOriginal: () => ipcRenderer.invoke('get-group-list-original'),
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
// 使用contextBridge将Electron API和自定义的主进程方法API暴露给渲染进程页面。
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}

// 添加到现有的 contextBridge.exposeInMainWorld 中
{
  // 添加音频播放处理
  ipcRenderer.on('play-notification-sound', (event, soundPath) => {
    try {
      const audio = new Audio();
      audio.volume = 1.0; // 设置音量为最大

      // 使用file://协议加载本地音频文件，确保路径格式正确
      const audioUrl = new URL(`file://${soundPath}`).href;
      audio.src = audioUrl;
      
      // 添加音频加载状态检查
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
}
