const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  lintOnSave: false,
  transpileDependencies: true,
  publicPath: '/share/',
  devServer: {
    port: 8083,
    proxy: {
      '/api': {
<<<<<<< HEAD
        target: 'http://192.168.1.21:16009',
        changeOrigin: true,
        pathRewrite: { '^/api': '' }
=======
        target: 'http://192.168.1.251:8953', // 后端服务器地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          '^/api': ''  // 重写路径
        },
        logLevel: 'debug'  // 添加调试日志
>>>>>>> 80e81d57566fe42957445c9e2256b9d479a56aed
      }
    }
  }
})


