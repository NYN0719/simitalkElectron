/*
 * @Author: your name
 * @Date: 2024-11-21 17:26:07
 * @LastEditTime: 2024-11-21 18:22:06
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/log.js
 */
import { app } from 'electron';
import * as path from 'path'; // 导入整个 path 模块
import log from 'electron-log/main';
log.initialize(); // 

log.transports.file.resolvePathFn = () => path.join(app.getPath('userData'), 'main.log');
// log.transports.console.format = '{y}-{m}-{d} {h}:{i}:{s}:{ms} {level} {text}'
log.transports.file.level = 'info'; // 设置日志级别

Object.assign(console, log.functions);

