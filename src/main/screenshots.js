import { ipcMain, globalShortcut, app } from 'electron'
import Screenshots from 'electron-screenshots'
import { notifyRenderer } from './ipcMain/ipcMainEvents'
import * as fs from 'fs';
import * as path from 'path';
import moment from 'moment'
let screenshots = null;

// 初始化截图功能（简化版本）
function initScreenshots() {
  // 这个函数现在不需要了，因为我们在doScreenShot中直接创建实例
}

// 执行截图
function doScreenShot() {
  try {
    
    if (!app.isReady()) {
      throw new Error('App not ready');
    }
    
    // 强制清理旧实例
    if (screenshots) {
      try {
        screenshots.endCapture();
        screenshots.removeAllListeners();
      } catch (e) {
        console.log('Error cleaning up old instance:', e.message);
      }
      screenshots = null;
    }
    
    // 创建全新的实例
    screenshots = new Screenshots();
    
    // 设置一次性事件监听器
    setupScreenshotEvents();
    
    screenshots.startCapture();
  } catch (error) {
    console.error('doScreenShot error:', error);
    screenshots = null;
    throw error;
  }
}

// 设置截图事件监听
function setupScreenshotEvents() {
  if (!screenshots) return;


  function writeFileIfDirNotExist(data) {
    const userDataPath = app.getPath("userData");
    const filePath = path.join(userDataPath, `/assets/screenshots/${new Date().getTime()}screenshot.png`)
    const dir = path.dirname(filePath); // 获取目录路径
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true }); // 创建目录，recursive: true 创建所有父目录
    }

    fs.writeFileSync(filePath, data);
    return filePath
  }

  // 使用一次性事件监听器，避免重复绑定
  screenshots.once("ok", (e, buffer, bounds) => {
    
    try {
      const uint8Array = new Uint8Array(buffer);
      const buffers = Buffer.from(uint8Array);
      const base64String = buffers.toString('base64');
      const dataUrl = `data:image/png;base64,${base64String}`;
      const data = { dataUrl, bounds }
      
      notifyRenderer("screenshots-result", data);
    } catch (error) {
      console.error("Error processing screenshot:", error);
    }
    
    // 截图完成后清理实例
    screenshots = null;
  });

  // 使用一次性取消事件监听器
  screenshots.once("cancel", () => {
    
    // 取消后清理实例
    screenshots = null;
  });
  // screenshots.on("cancel", (e) => {
  //   // 执行了preventDefault
  //   // 点击取消不会关闭截图窗口
  //   e.preventDefault();
  //   console.log("capture", "cancel2");
  // });
  // 点击保存按钮回调事件
  // screenshots.on("save", (e, buffer, bounds) => {
  //   console.log("capture", buffer, bounds);
  // });
  // 保存后的回调事件
  // screenshots.on("afterSave", (e, buffer, bounds, isSaved) => {
  //   console.log("capture", buffer, bounds);
  //   console.log("isSaved", isSaved) // 是否保存成功
  // });

}
let screenshotInstance = null;
// 注册IPC处理器
ipcMain.handle('screenshots', async (event, data) => {
  try {
    if(screenshotInstance){
      screenshotInstance.removeAllListeners();
    }
    // 直接在这里创建和使用Screenshots实例
    screenshotInstance = new Screenshots();
    // 设置一次性事件监听器
    screenshotInstance.once("ok", (e, buffer, bounds) => {
      
      try {
        const uint8Array = new Uint8Array(buffer);
        const buffers = Buffer.from(uint8Array);
        const base64String = buffers.toString('base64');
        const dataUrl = `data:image/png;base64,${base64String}`;
        const data = { dataUrl, bounds }

        notifyRenderer("screenshots-result", data);
      } catch (error) {
        console.error("Error processing screenshot via IPC:", error);
      }
    });

    screenshotInstance.once("cancel", () => {
      console.log("Screenshot cancelled via IPC");
    });
    
    // 启动截图
    screenshotInstance.startCapture();
    
    return { success: true };
  } catch (error) {
    console.error('Screenshots IPC error:', error);
    return { success: false, error: error.message };
  }
});

// 不在这里初始化，而是在需要时初始化

// 重置截图实例
function resetScreenshots() {
  try {
    if (screenshots) {
      screenshots.removeAllListeners();
      screenshots = null;
    }
  } catch (error) {
    console.error('Error resetting screenshots:', error);
  }
}

// 只初始化截图功能，不启动截图
function initScreenshotsOnly() {
  try {
    if (!app.isReady()) {
      return false;
    }
    
    initScreenshots();
    return true;
  } catch (error) {
    console.error('Failed to initialize screenshots:', error);
    return false;
  }
}

export { doScreenShot, initScreenshotsOnly }

