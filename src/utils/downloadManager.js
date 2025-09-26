// 下载链接管理器
import { getDownloadUrl } from '@/api/home'

// 全局下载链接状态
const downloadLinks = {
  ios: 'https://simitalk.top/appdownload/ios',
  android: ''
}

let hasFetchedDownloadInfo = false
let isFetching = false

// 获取下载链接信息
export const fetchDownloadInfo = async () => {
  // 如果已经获取过或正在获取中，直接返回
  if (hasFetchedDownloadInfo || isFetching) {
    return downloadLinks
  }
  
  try {
    isFetching = true
    
    const response = await getDownloadUrl()
    
    if (response?.data?.resultCode === '200' && response?.data?.content) {
      const content = response.data.content
      
      // 更新下载链接
      if (content.androidPath) {
        downloadLinks.android = content.androidPath
        console.log('更新Android下载链接:', content.androidPath)
      }
      if (content.windowsPath) {
        console.log('Windows下载链接:', content.windowsPath)
      }
      
      console.log('获取到下载链接信息:', content)
    }
    
    hasFetchedDownloadInfo = true
  } catch (error) {
    console.error('获取下载链接失败:', error)
    // 使用默认链接，不显示错误
  } finally {
    isFetching = false
  }
  
  return downloadLinks
}

// 获取当前下载链接
export const getDownloadLinks = () => {
  return downloadLinks
}

// 获取iOS下载链接
export const getIOSDownloadLink = () => {
  return downloadLinks.ios
}

// 获取Android下载链接
export const getAndroidDownloadLink = () => {
  return downloadLinks.android
}

// 重置状态（用于测试或重新获取）
export const resetDownloadInfo = () => {
  hasFetchedDownloadInfo = false
  isFetching = false
}
