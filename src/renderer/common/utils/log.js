/*
 * @Author: your name
 * @Date: 2025-01-09 19:01:51
 * @LastEditTime: 2025-01-09 19:02:22
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/common/utils/log.js
 */
const { ipcRenderer } = window.electron;


// 重写 console 方法
const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;

console.log = (...args) => {
    const message = args.join(' ');
    ipcRenderer.send('log-message', 'info', message);
    originalLog.apply(console, args); // 仍然调用原始的 console.log
};

console.warn = (...args) => {
    const message = args.join(' ');
    ipcRenderer.send('log-message', 'warn', message);
    originalWarn.apply(console, args); // 仍然调用原始的 console.warn
};

console.error = (...args) => {
    const message = args.join(' ');
    ipcRenderer.send('log-message', 'error', message);
    originalError.apply(console, args); // 仍然调用原始的 console.error
};