const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    port: 8083,
    proxy: {
      '/api': {
        target: 'http://192.168.1.21:16009', // 后端服务器地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          '^/api': ''  // 重写路径
        },
        logLevel: 'debug'  // 添加调试日志
      }
    }
  }
})


