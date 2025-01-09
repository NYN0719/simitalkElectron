/*
 * @Author: your name
 * @Date: 2024-11-21 17:26:07
 * @LastEditTime: 2025-01-09 19:24:31
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/log.js
 */
import { app,ipcMain } from 'electron';
import * as path from 'path'; // 导入整个 path 模块
import log from 'electron-log/main';
log.initialize(); // 

log.transports.file.resolvePathFn = () => path.join(app.getPath('userData'), '/log/main.log');
// log.transports.console.format = '{y}-{m}-{d} {h}:{i}:{s}:{ms} {level} {text}'
log.transports.file.level = 'info'; // 设置日志级别

Object.assign(console, log.functions);


// 监听渲染进程的日志消息
ipcMain.on('log-message', (event, level, message) => {
    switch (level) {
        case 'info':
            log.info(message);
            break;
        case 'warn':
            log.warn(message);
            break;
        case 'error':
            log.error(message);
            break;
        default:
            log.info(message); // 默认记录为 info
            break;
    }
});