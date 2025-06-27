const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  publicPath: '/share/',
  devServer: {
    port: 8083,
    proxy: {
      '/api': {
        target: 'http://192.168.1.21:16009',
        changeOrigin: true,
        pathRewrite: { '^/api': '' }
      }
    }
  }
})


