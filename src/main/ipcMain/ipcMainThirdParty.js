import { ipcMain } from 'electron';
import thirdPartyWindowManager from '../utils/thirdPartyWindowManager';
import { getState } from '../ele-store';

/**
 * 打开社区窗口（游客模式/正常模式共用）
 */
ipcMain.handle('open-community-window', async (event, options = {}) => {
  try {
    // 创建社区窗口（窗口管理器会根据登录状态自动选择模式）
    const module = options.module || 'community';
    let window;
    if (module === 'admin') {
      window = await thirdPartyWindowManager.createAdminWindow(options);
    } else if(module === 'community') {
      window = await thirdPartyWindowManager.createCommunityWindow(options);
    }
    
    return {
      success: true,
      windowId: window.id
    };
  } catch (error) {
    console.error('打开社区窗口失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * 更新社区窗口模式（登录后调用）
 */
ipcMain.handle('update-community-window-mode', async (event, options = {}) => {
  try {
    await thirdPartyWindowManager.updateCommunityWindowMode(options);
    return { success: true };
  } catch (error) {
    console.error('更新社区窗口模式失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * 打开管理模块窗口
 */
ipcMain.handle('open-admin-module', async (event, options = {}) => {
  try {
    // 管理模块需要登录验证
    const global = await getState();
    if (!global || !global.userInfo || !global.token) {
      return {
        success: false,
        error: '需要先登录',
        code: 'AUTH_REQUIRED'
      };
    }
    
    // 创建管理模块窗口
    const window = await thirdPartyWindowManager.createAdminWindow(options);
    
    return {
      success: true,
      windowId: window.id
    };
  } catch (error) {
    console.error('打开管理模块失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * 关闭窗口
 */
ipcMain.handle('close-third-party-window', async (event, { windowKey }) => {
  try {
    thirdPartyWindowManager.closeWindow(windowKey);
    return { success: true };
  } catch (error) {
    console.error('关闭窗口失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

ipcMain.handle('get-token', async (event) => {
  const token = await getState('state.token');
  return token?.token || '';
});

ipcMain.handle('get-user-info', async (event) => {
  const userInfo = await getState('state.userInfo');
  return userInfo?.userInfo || {};
});