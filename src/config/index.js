// 全局配置文件
const CHINA_OSS_URL = 'https://oss.simitalk.chat'
const GLOBAL_OSS_URL = 'https://oss.simitalk.chat'

// 默认使用国际版URL
let BASE_OSS_URL = GLOBAL_OSS_URL

// 检测IP地址是否来自中国大陆并设置正确的OSS URL（无缓存，渲染前调用）
async function initOssBaseUrl() {
  // try {
  //   // 使用 ipinfo 接口
  //   const response = await fetch('https://ipinfo.io/json', { cache: 'no-store' })
  //   const data = await response.json()
  //   const countryCode = data && data.country

  //   if (countryCode) {
  //     console.log('IP检测结果:', countryCode, countryCode === 'CN' ? '中国大陆' : '非中国大陆')
  //   }

  //   if (countryCode === 'CN') {
  //     BASE_OSS_URL = CHINA_OSS_URL
  //     console.log('检测到中国大陆IP，使用国内OSS地址:', BASE_OSS_URL)
  //   }
  // } catch (error) {
  //   console.error('IP检测失败，使用默认国际OSS地址:', error)
  // }

  return BASE_OSS_URL 
}

// 导出常量与初始化函数
export { BASE_OSS_URL, initOssBaseUrl }