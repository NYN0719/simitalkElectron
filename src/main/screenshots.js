import { ipcMain, globalShortcut, app } from 'electron'
import Screenshots from 'electron-screenshots'
import { notifyRenderer } from './ipcMainEvents'
import * as fs from 'fs';
import * as path from 'path';
import { now } from 'moment';
let screenshots = null;
function doScreenShot() {
  screenshots = new Screenshots();
  globalShortcut.register("CommandOrControl+shift+a", () => {
    screenshots.startCapture();
  });

  globalShortcut.register('Escape', () => {
    if (screenshots) {
      screenshots.endCapture()
    }
  });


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

  // 点击确定按钮回调事件
  screenshots.on("ok", (e, buffer, bounds) => {
    // console.log("capture", buffer, bounds);
    // 假设你有一个 Uint8Array，表示图像数据
    // const filePath = writeFileIfDirNotExist(buffer)
    const uint8Array = new Uint8Array(buffer);

    // 将 Uint8Array 转换为 Buffer
    const buffers = Buffer.from(uint8Array);

    // 将 Buffer 转换为 Base64 字符串
    const base64String = buffers.toString('base64');

    // 构建 Data URL（假设是 PNG 格式）
    const dataUrl = `data:image/png;base64,${base64String}`;
    const data = { dataUrl, bounds }
    console.log('data', data)
    notifyRenderer("screenshots-result", data);
  });
  // 点击取消按钮回调事件
  screenshots.on("cancel", () => {
    console.log("capture", "cancel1");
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

  ipcMain.handle('screenshots', async (event, data) => {
    screenshots.startCapture();
    // screenshots.$view.webContents.openDevTools();
  })
}

export { doScreenShot }

