import { ipcMain, app } from 'electron';
import thirdPartyWindowManager from '../utils/thirdPartyWindowManager';
import { getState } from '../ele-store';
import video_spider from '../utils/video_spider';
import video_spider_overseas from '../utils/video_spider_overseas';
import web_link_spider from '../utils/web_link_spider';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { myWindow } from "../index.js"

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
    } else if (module === 'community') {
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

/**
 * 跳转到对话框
 */
ipcMain.handle('navigate-to-chat', async (event, data) => {
  try {
    const { userId, userInfo } = data || {};

    if (!userId) {
      return {
        success: false,
        error: '缺少用户ID'
      };
    }

    // 获取主窗口
    const mainWindow = myWindow

    if (!mainWindow) {
      return {
        success: false,
        error: '找不到主窗口'
      };
    }

    // 显示并聚焦主窗口
    if (!mainWindow.isVisible()) {
      mainWindow.show();
    }
    mainWindow.focus();

    // 发送消息到主窗口，让其跳转到对话框
    mainWindow.webContents.send('navigate-to-user-chat', {
      userId,
      userInfo
    });

    return {
      success: true
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

/**
 * 打开编辑个人资料弹窗
 */
ipcMain.handle('open-edit-profile', async (event) => {
  try {
    // 获取主窗口
    const mainWindow = myWindow;

    if (!mainWindow) {
      return {
        success: false,
        error: '找不到主窗口'
      };
    }

    // 显示并聚焦主窗口
    if (!mainWindow.isVisible()) {
      mainWindow.show();
    }
    mainWindow.focus();

    // 发送事件到主窗口，打开编辑个人资料弹窗
    mainWindow.webContents.send('open-edit-profile-modal');

    return {
      success: true
    };
  } catch (error) {
    console.error('打开编辑个人资料弹窗失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

ipcMain.handle('get-video-info', async (event, data) => {
  const { url } = data || {};
  if (!url) {
    return {
      success: false,
      error: '缺少视频路径'
    };
  }
  console.log(url);
  // url = '3.89 复制打开抖音，看看【老舅（舅是生活的作品】你们就说这结果是不是一样的。# 老舅拿捏了我的喜怒... https://v.douyin.com/TFAFzTDF5bE/ CHV:/ 04/30 O@x.fo'
  try {
    if (/bilibili|kuaishou|douyin|b23/.test(url)) {
      const data = await video_spider(url);
      if (!data) {
        return {
          success: false,
          error: '抓取失败'
        };
      }
      if (data.platform.includes("bilibili")) {
        // 使用 axios 下载图片到用户下载文件夹
        const downloadPath = path.join(
          app.getPath("userData"),
          'downloads',
          `${new Date().getFullYear() + "-" + (new Date().getMonth() + 1)}`,
        );
        const fileName = `${data.video_id}.jpg`;
        const savePath = path.join(downloadPath, fileName);

        // 确保下载目录存在
        if (!fs.existsSync(downloadPath)) {
          fs.mkdirSync(downloadPath, { recursive: true });
        }
        // 下载图片
        const response = await axios.get(data.photo_url, {
          responseType: 'arraybuffer'
        });

        // 保存文件
        fs.writeFileSync(savePath, Buffer.from(response.data));
        data.localPhotoUrl = savePath;
      }
      return {
        success: true,
        data,
      }
    } else if (/youtube|youtu.be|tiktok|x.com/.test(url)) {
      const data = await video_spider_overseas(url);
      return {
        success: true,
        data,
      }
    }
  } catch (error) {
    console.error('抓取失败:', error);
    return {
      success: false,
      error: '抓取失败'
    };
  }


  return {
    success: false,
    error: '不支持的视频类型'
  }
});

ipcMain.handle('get-web-link-info', async (event, data) => {
  const { url } = data || {};
  if (!url) {
    return {
      success: false,
      error: '缺少链接路径'
    };
  }
  console.log(url);
  try {
    const data = await web_link_spider(url);
    if (!data) {
      return {
        success: false,
        error: '抓取失败'
      };
    }
    return {
      success: true,
      data,
    }
  } catch (error) {
    console.error('抓取失败:', error);
    return {
      success: false,
      error: '抓取失败'
    };
  }
});

/**
 * 打开协议弹窗（添加好友/加入群聊）
 * H5 传递加密后的参数，格式如：
 * { chatId: "加密后的用户ID" } 或 { groupChatId: "加密后的群组ID" }
 */
ipcMain.handle('open-protocol-modal', async (event, encryptedData) => {
  try {
    if (!encryptedData || typeof encryptedData !== 'object') {
      throw new Error('参数格式错误');
    }

    // 向主窗口发送事件来打开协议弹窗
    if (myWindow && !myWindow.isDestroyed()) {
      myWindow.webContents.send('open-protocol-modal', encryptedData);
      return { success: true };
    } else {
      throw new Error('主窗口不存在或已销毁');
    }
  } catch (error) {
    console.error('🎯 [main] 处理失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
});