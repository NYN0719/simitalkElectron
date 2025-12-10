/**
 * AI 相关的 IPC 主进程处理
 */

const { ipcMain } = require('electron');
const { handleAiPolish } = require('../http/aiPolish');

/**
 * 注册 AI 相关的 IPC 处理器
 */
function registerAiIpcHandlers() {
  // AI 润色
  ipcMain.handle('ai-polish', async (event, params) => {
    try {
      const result = await handleAiPolish(params);
      return result;
    } catch (error) {
      console.error('AI 润色 IPC 处理失败:', error);
      return {
        resultCode: '500',
        resultMsg: error.message || '处理失败'
      };
    }
  });
}

module.exports = {
  registerAiIpcHandlers
};
