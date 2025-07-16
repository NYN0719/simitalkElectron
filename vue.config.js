const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  lintOnSave: false,
  transpileDependencies: true,
  publicPath: '/share/',
  devServer: {
    port: 8083,
    proxy: {
      '/api': {
        target: 'https://imadmin.simitalk.top/prod-api/', // 后端服务器地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          '^/api': '/webApi'
        },
        logLevel: 'debug'  // 添加调试日志
      }
    }
  }
})


