// API配置文件
const config = {
  development: {
    baseURL: '/'
  },
  production: {
    baseURL: 'https://imadmin.simitalk.top/prod-api'
  }
}

export const getApiConfig = () => {
  // 更可靠的生产环境检测
  const isProduction = process.env.NODE_ENV === 'production' || 
                      window.location.hostname === 'www.simitalk.top' ||
                      window.location.hostname === 'simitalk.top'
  
  console.log('当前环境:', process.env.NODE_ENV)
  console.log('当前域名:', window.location.hostname)
  console.log('是否生产环境:', isProduction)
  console.log('使用的baseURL:', isProduction ? config.production.baseURL : config.development.baseURL)
  
  return isProduction ? config.production : config.development
}

export default config
