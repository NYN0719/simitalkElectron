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
  const env = process.env.NODE_ENV || 'development'
  return config[env] || config.development
}

export default config
