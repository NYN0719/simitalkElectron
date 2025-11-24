const { defineConfig } = require("@vue/cli-service");
const AutoImport = require('unplugin-auto-import/webpack').default;
const Components = require('unplugin-vue-components/webpack').default;
const { ElementPlusResolver } = require('unplugin-vue-components/resolvers');

module.exports = defineConfig({
  lintOnSave: false,
  transpileDependencies: true,
  publicPath: "/h5/community",
  devServer: {
    port: 8083,
    client: {
      overlay: false, // 关闭 webpack 的运行时错误浮层
    },
    historyApiFallback: {
      index: "/h5/community/index.html",
    },
    proxy: {
      "/api": {
        target: "http://192.168.1.21:16001/stage-api/", // 后端服务器地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          "^/api": "",
        },
        logLevel: "debug", // 添加调试日志
      },
      "/openApi": {
        target: "http://192.168.1.21:16001/", // 后端服务器地址
        changeOrigin: true, // 允许跨域
        logLevel: "debug", // 添加调试日志
      },
      "/authApi":{
        target: "http://111.193.48.174:16001/", // 后端服务器地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          '^/authApi': '',
        },
      },
    },
  },
  configureWebpack: {
    plugins: [
      AutoImport({
        resolvers: [ElementPlusResolver()],
      }),
      Components({
        resolvers: [ElementPlusResolver()],
      }),
    ],
  },
});
