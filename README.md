# 验签配置

- 安装`certs/application.p12`证书
- 运行编译命令

``` shell
# 公证状态查看
spctl --assess --verbose --type install dist/SimiTalk-GLOBAL-1.0.2-dev.dmg

# 验签状态查看
codesign --verify --verbose dist/mac-arm64/SimiTalkDev.app

# 查看公证日志
DEBUG=electron-notarize*
```
