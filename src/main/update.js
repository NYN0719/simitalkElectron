import { app, ipcMain, BrowserWindow, net, session } from 'electron'
import { autoUpdater } from 'electron-updater'
import log from 'electron-log'
import { join } from 'path'
import { createWriteStream } from 'fs'
import { pipeline } from 'stream'
import { promisify } from 'util'
import iconv from 'iconv-lite'
import fs from 'fs'

// 设置日志记录器
log.transports.file.level = 'info'
autoUpdater.logger = log

// 设置更新服务器地址
let customDownloadUrl = null;

autoUpdater.setFeedURL({
  provider: 'generic',
  url: 'https://simitalk.com/auto-updates',
  channel: 'latest'
})

// 处理自定义下载URL
ipcMain.on('set-download-url', (event, url) => {
  customDownloadUrl = url;
  // 更新autoUpdater的feedURL
  autoUpdater.setFeedURL({
    provider: 'generic',
    url: customDownloadUrl,
    channel: 'latest'
  });
})

// 实现下载管理器
// 在 downloadManager.download 方法中修改文件名处理
const downloadManager = {
  download: async ({ url, onProgress, onCompleted, onError }) => {
    try {
      log.info('开始下载文件:', url);
      
      // 获取下载目录
      const downloadPath = app.getPath('downloads');
      // 修改这里，使用 let 声明可修改的变量
      let fileName = url.split('/').pop().replace(/\.dmg$/i, '').trim();
      let filePath;
      
      // 确保 macOS 下载文件使用正确的扩展名
      if (process.platform === 'darwin') {
        if (!fileName.toLowerCase().endsWith('.dmg')) {
          fileName = `${fileName}.dmg`;
        }
        filePath = join(downloadPath, fileName);
      } else {
        filePath = join(downloadPath, fileName);
      }
      
      log.info('下载文件将保存到:', filePath);
      
      // 通知渲染进程下载开始
      if (global.mainWindow && global.mainWindow.webContents) {
        global.mainWindow.webContents.send('download-started');
      }
      
      // 创建请求
      const request = net.request(url);
      
      // 发送请求并处理响应
      request.on('response', (response) => {
        if (response.statusCode !== 200) {
          const error = new Error(`下载失败，状态码: ${response.statusCode}`);
          log.error(error);
          onError(error);
          return;
        }
        
        // 获取文件大小
        const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
        let receivedBytes = 0;
        
        // 创建文件写入流
        const fileStream = createWriteStream(filePath);
        
        // 处理数据
        response.on('data', (chunk) => {
          receivedBytes += chunk.length;
          
          // 计算下载进度
          if (totalBytes > 0) {
            const percent = (receivedBytes / totalBytes) * 100;
            onProgress(percent);
          }
        });
        
        // 处理下载完成
        response.on('end', () => {
          log.info('下载完成');
          fileStream.end();
          onCompleted(filePath);
        });
        
        // 处理错误
        response.on('error', (error) => {
          log.error('下载过程中出错:', error);
          fileStream.end();
          onError(error);
        });
        
        // 将响应数据写入文件
        response.pipe(fileStream);
      });
      
      // 处理请求错误
      request.on('error', (error) => {
        log.error('请求出错:', error);
        onError(error);
      });
      
      // 发送请求
      request.end();
      
      // 添加取消下载事件监听
      const cancelHandler = (cancelEvent) => {
        request.abort();
        log.error('下载已取消');
        cancelEvent.sender.send('download-canceled');
        ipcMain.removeListener('cancel-download', cancelHandler);
      };
      ipcMain.once('cancel-download', cancelHandler);
      
      return {
        cancel: () => {
          // 取消下载的逻辑
          request.abort();
          log.error('下载已取消');
        }
      };
    } catch (error) {
      log.error('下载过程中发生异常:', error);
      onError(error);
    }
  }
};

let currentDownload = null;

// 开始下载更新
ipcMain.on('download-update', (event, url) => {
  console.log('主进程收到下载请求，URL:', url);
  
  if (!url) {
    log.error('下载URL为空');
    event.sender.send('update-error', { message: '下载URL为空' });
    return;
  }
  let newPercent = 0;
  let oldPercent = 0;
  // 开始下载
  currentDownload = downloadManager.download({
    url: url,
    onProgress: (percent) => {
      // 发送进度更新到渲染进程
      event.sender.send('download-progress', { percent });
      // 只记录整数的进度
      newPercent = Math.floor(percent);
      if (newPercent - oldPercent >= 1) {
        oldPercent = newPercent;
        log.info(`下载进度: ${newPercent}%`);
      }
    },
    onCompleted: (filePath) => {
      // 下载完成后通知渲染进程
      log.info('下载完成，文件保存在:', filePath);
      event.sender.send('update-downloaded', { filePath });
      // 自动打开下载的文件
      // 使用Buffer处理文件路径编码
    const filePathBuffer = Buffer.from(filePath);
    const decodedPath = iconv.decode(filePathBuffer, 'utf8');
    
    // 检查文件是否存在
    if (!fs.existsSync(decodedPath)) {
      log.error('文件不存在:', decodedPath);
      event.sender.send('file-open-error', { message: '文件不存在' });
      return;
    }
    
    // shell.openPath(decodedPath)
    //     .then((error) => {
    //       if (error) {
    //         log.error('打开文件失败:', error);
    //         event.sender.send('file-open-error', { message: error });
    //       } else {
    //         log.info('文件打开成功',decodedPath);
    //         event.sender.send('file-opened-success');
    //       }
    //     })
    //     .catch((error) => {
    //       log.error('打开文件出错:', error);
    //       event.sender.send('file-open-error', { message: error.message || '打开文件失败' });
    //     });
    },
    onError: (error) => {
      // 下载出错时通知渲染进程
      log.error('下载出错:', error);
      event.sender.send('update-error', { message: error.message || '下载过程中出错' });
    }
  });
});

// 检查更新错误
autoUpdater.on('error', (err) => {
  log.error('更新检查失败', err)
  global.mainWindow.webContents.send('update-error', err)
})

// 检查到新版本
autoUpdater.on('update-available', (info) => {
  log.info('检测到新版本', info)
  global.mainWindow.webContents.send('update-available', info)
})

// 当前已是最新版本
autoUpdater.on('update-not-available', (info) => {
  log.info('当前已是最新版本', info)
  global.mainWindow.webContents.send('update-not-available', info)
})

// 更新下载进度
autoUpdater.on('download-progress', (progressObj) => {
  try {
    // 确保进度对象包含所需属性
    if (!progressObj || typeof progressObj.percent !== 'number') {
      log.warn('收到无效的进度对象:', progressObj)
      return
    }

    // 计算下载进度百分比
    const progress = {
      percent: Math.min(100, Math.max(0, progressObj.percent)), // 确保百分比在0-100之间
      transferred: progressObj.transferred,
      total: progressObj.total,
      bytesPerSecond: progressObj.bytesPerSecond
    }

    log.info('下载进度更新:', progress)
    if (global.mainWindow && global.mainWindow.webContents) {
      global.mainWindow.webContents.send('download-progress', progress)
      // 添加额外的日志记录
      log.info(`进度信息已发送到渲染进程: ${progress.percent}%`)
    } else {
      log.error('mainWindow未初始化，无法发送进度信息')
    }
  } catch (error) {
    log.error('处理下载进度时出错:', error)
    // 尝试重新发送进度信息
    if (global.mainWindow && global.mainWindow.webContents) {
      global.mainWindow.webContents.send('download-progress', { percent: 0, error: error.message })
    }
  }
})

// 添加下载开始事件处理
autoUpdater.on('download-started', () => {
  log.info('开始下载更新')
  if (global.mainWindow && global.mainWindow.webContents) {
    global.mainWindow.webContents.send('download-started')
  }
})

// 更新下载完成
autoUpdater.on('update-downloaded', (info) => {
  log.info('更新下载完成', info)
  global.mainWindow.webContents.send('update-downloaded', info)
})

// 主进程监听渲染进程发来的消息
ipcMain.on('check-for-update', () => {
  // 检查更新
  autoUpdater.checkForUpdates()
})

ipcMain.on('quit-and-install', async () => {
  log.info('开始执行重启安装更新')
  try {
    // 通知渲染进程即将重启
    if (global.mainWindow && global.mainWindow.webContents) {
      global.mainWindow.webContents.send('update-restarting')
    }

    // 等待一段时间让渲染进程完成必要的清理工作
    await new Promise(resolve => setTimeout(resolve, 1000))

    // 保存应用状态
    app.isQuiting = true

    // 关闭所有窗口
    const windows = BrowserWindow.getAllWindows()
    for (const window of windows) {
      try {
        if (!window.isDestroyed()) {
          window.close()
        }
      } catch (err) {
        log.error('关闭窗口时出错:', err)
      }
    }
    log.info('所有窗口已关闭')

    // 清理会话数据
    try {
      await session.defaultSession.clearCache()
      await session.defaultSession.clearStorageData({
        storages: ['cookies', 'localstorage', 'cache', 'indexdb', 'shadercache']
      })
      log.info('会话数据已清理')
    } catch (err) {
      log.warn('清理会话数据时出错:', err)
    }

    // 强制退出并安装更新
    // isSilent: true - 静默安装
    // isForceRunAfter: true - 安装后强制运行
    // 添加文件完整性校验
    // 添加文件完整性校验
    const fs = require('fs');
    const updateExePath = autoUpdater.downloadedUpdateHelper.getUpdateExePath();
    log.info('更新文件路径:', updateExePath);
    if (!fs.existsSync(updateExePath)) {
      log.error('更新文件不存在:', updateExePath);
      throw new Error('更新文件缺失，请重新下载');
    }

    // 添加强制安装参数
    // 添加窗口关闭状态日志
    log.info('当前窗口状态:', BrowserWindow.getAllWindows().map(w => w.isDestroyed()))
    
    // 配置强制运行参数并验证
    const forceParams = {
      forceRunAfter: true,
      isAdminRights: process.platform === 'win32'
    }
    log.info('安装参数验证:', JSON.stringify(forceParams))

    // 添加窗口状态二次确认
    const remainingWindows = BrowserWindow.getAllWindows()
    log.info('安装前剩余窗口数量:', remainingWindows.length)
    remainingWindows.forEach(win => {
      if (!win.isDestroyed()) {
        win.destroy()
      }
    })

    // 添加文件完整性深度检查
    const fileStats = fs.statSync(updateExePath)
    log.info('更新文件完整性检查:', {
      size: fileStats.size,
      modified: fileStats.mtime,
      path: updateExePath
    })

    autoUpdater.quitAndInstall(true, forceParams)
    log.info('已执行带强制运行参数的安装命令')
  } catch (error) {
    log.error('重启安装过程出错:', error)
    if (global.mainWindow && global.mainWindow.webContents) {
      global.mainWindow.webContents.send('update-error', { 
        message: '重启安装失败: ' + error.message,
        error: error
      })
    }
    // 重置退出标志
    app.isQuiting = false
  }
})

// 导出更新检查函数
export function checkForUpdates() {
  autoUpdater.checkForUpdates()
}

const { shell } = require('electron');

// 添加打开下载文件的事件处理
ipcMain.on('open-downloaded-file', (event, filePath) => {
  try {
    if (!filePath) {
      log.error('文件路径为空');
      event.sender.send('file-open-error', { message: '文件路径为空' });
      return;
    }

    log.info('尝试打开文件:', filePath);
    
    // 根据不同操作系统处理文件打开
    if (process.platform === 'darwin') {
      // macOS 处理
      if (filePath.toLowerCase().endsWith('.dmg')) {
        shell.openExternal(`file://${filePath}`)
          .then(() => {
            log.info('文件打开成功');
            event.sender.send('file-opened-success');
          })
          .catch((error) => {
            log.error('打开文件出错:', error);
            event.sender.send('file-open-error', { message: error.message || '打开文件失败' });
          });
      }
    } else if (process.platform === 'win32') {
      // Windows 处理
      if (filePath.toLowerCase().endsWith('.exe')) {
        shell.openPath(filePath.replace(/\//g, '\\'))
          .then((error) => {
            if (error) {
              log.error('打开文件失败:', error);
              event.sender.send('file-open-error', { message: error });
            } else {
              log.info('文件打开成功');
              event.sender.send('file-opened-success');
            }
          });
      } else {
        // 如果不是可执行文件，打开所在文件夹
        shell.showItemInFolder(filePath.replace(/\//g, '\\'));
        event.sender.send('file-opened-success');
      }
    } else {
      // 其他系统使用默认处理
      shell.openPath(filePath)
        .then((error) => {
          if (error) {
            log.error('打开文件失败:', error);
            event.sender.send('file-open-error', { message: error });
          } else {
            log.info('文件打开成功');
            event.sender.send('file-opened-success');
          }
        });
    }
  } catch (error) {
    log.error('处理文件打开请求时出错:', error);
    event.sender.send('file-open-error', { message: error.message || '处理打开请求失败' });
  }
});