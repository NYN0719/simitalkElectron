import { app, shell, BrowserWindow, globalShortcut,Tray,Menu,nativeImage,powerMonitor } from 'electron'
import fs from 'fs'
import https from  'https'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { sendSessionData } from './handleMessage/session'
import { doScreenShot } from './screenshots'
import './sendMessage/index.js'

function createWindow() {
	// Create the browser window.
	const mainWindow = new BrowserWindow({
		width: 900,
		height: 700,
		show: false,
		autoHideMenuBar: true,
		icon,
		//是否展示标题栏
		frame: true,
    title: 'SimiTalk',
		webPreferences: {
			preload: join(__dirname, '../preload/index.js'),
			sandbox: false,
			// 禁用同源策略，允许跨域请求
			webSecurity: false,
			// 禁止build环境使用DevTool
			devTools: is.dev ? true : false,
			// 允许使用 Node.js 模块
			nodeIntegration: true,
			nodeIntegrationInWorker: true,
		},
	})

	mainWindow.on('ready-to-show', () => {
		mainWindow.show()
	})

  mainWindow.on('close', (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();
    }
    return false;
  });
	mainWindow.webContents.setWindowOpenHandler(details => {
		shell.openExternal(details.url)
		return { action: 'deny' }
	})

	if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
		mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
	} else {
		mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
	}

	// 设置DevTools快捷键
	globalShortcut.register('CommandOrControl+Shift+i', function () {
		mainWindow.webContents.openDevTools()
	})

	return mainWindow
}

async function createTray() {
  const trayiconpath = await downloadTrayIcon()
  const icon = nativeImage.createFromPath(trayiconpath)
  const mainTray = new Tray(icon);
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主界面', click: function () {
        myWindow.show();
      }
    },
    {
      label: '退出私米', click: function () {
          app.isQuiting = true;
          app.quit();
      }
    }
  ]);

  mainTray.setToolTip('SimiTalk');
  mainTray.setContextMenu(contextMenu);

  mainTray.on('click', () => {
    myWindow.isVisible() ? myWindow.isFocused() ? myWindow.show() : myWindow.focus() : myWindow.show();
  });
}


function downloadTrayIcon(){
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath('userData');
    const downloadDir = join(userDataPath, 'downloadfile');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    const fileName = 'icon_tray.png';
    const savePath = join(downloadDir, fileName);
    if (fs.existsSync(savePath)) {
      resolve(savePath)
    } else {
      const file = fs.createWriteStream(savePath);
      const request = https.get('https://secretchat-test-us-west-1.s3.us-west-1.amazonaws.com/im-images/2024-06-19/1718784765815-Clogo20.png', response => {
        response.pipe(file);
        file.on('finish', () => {
          file.close(() => {
            resolve(savePath)
          });
        });
      });

      request.on('error', err => {
        fs.unlink(savePath, () => {}); // Delete the file async
        console.log('Download Error', `Failed to download file: ${err.message}`)
        reject(err)
      });
    }
  })
}

// 程序单例模式
let myWindow = null
let tray = null
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
	// 如果已经有同样的该程序正在运行，则不启动
	app.quit()
} else {
	// 如果检测到有同样的该程序正在试图启动...
	app.on('second-instance', (event, commandLine, workingDirectory, additionalData) => {
		if (myWindow) {
			// 如果该程序窗口处于最小化状态，则恢复窗口
			if (myWindow.isMinimized()) myWindow.restore()
			// 将该程序窗口置为当前聚焦态
			myWindow.focus()
		}
	})

	// This method will be called when Electron has finished
	// initialization and is ready to create browser windows.
	// Some APIs can only be used after this event occurs.
	app.whenReady().then(() => {
		// Set app user model id for windows
		electronApp.setAppUserModelId('com.electron')

		// Default open or close DevTools by F12 in development
		// and ignore CommandOrControl + R in production.
		// see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
		app.on('browser-window-created', (_, window) => {
			optimizer.watchWindowShortcuts(window)
		})

		myWindow = createWindow()
    createTray()
    // 监听计算机的睡眠和唤醒事件
    powerMonitor.on('suspend', () => {
      console.log('The system is going to sleep');
      
    });

    powerMonitor.on('resume', () => {
      console.log('The system has resumed');
      sendSessionData()
    });

		app.on('activate', function () {
			// On macOS it's common to re-create a window in the app when the
			// dock icon is clicked and there are no other windows open.
			if (BrowserWindow.getAllWindows().length === 0){
        createWindow()
      }else {
        myWindow.show();
      }
		})

    //截图功能
    doScreenShot()
	})

	// Quit when all windows are closed, except on macOS. There, it's common
	// for applications and their menu bar to stay active until the user quits
	// explicitly with Cmd + Q.
	app.on('window-all-closed', () => {
		if (process.platform !== 'darwin') {
			app.quit()
		}
	})
}

// In this file you can include the rest of your app"s specific main process
// code. You can also put them in separate files and require them here.
// 以上英文注释是Electron官方的main.js注释，意思是通过require()来引入其他代码文件。
// 但是由于Vite的机制，打包的时候会忽略require()，因此只能通过import方式来引入外部方法。


export {
  myWindow
}