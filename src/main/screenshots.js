import { ipcMain, globalShortcut} from 'electron'
import Screenshots from  'electron-screenshots'
import { notifyRenderer } from './ipcMainEvents'
let screenshots = null;
function doScreenShot (){
  screenshots = new Screenshots();
  globalShortcut.register("CommandOrControl+shift+a", () => {
    screenshots.startCapture();
    const handleKeyDown = (e) => {
      if (e.key === "Escape") { // 检测是否按下 Esc 键
        screenshots.cancel(); // 取消截图
        console.log("Screenshot canceled by Esc key");
        // 移除事件监听器
        // document.removeEventListener("keydown", handleKeyDown);
      }
    };

    // 注册键盘事件监听器
    // document.addEventListener("keydown", handleKeyDown);
    // screenshots.$view.webContents.openDevTools();
  });

  globalShortcut.register('Escape', () => {
    // 尝试取消截图 (这部分代码可能无效，取决于 macOS 的截图机制)
    console.log('Escape key pressed. Attempting to cancel screenshot...');
    // screenshots;
    //  这里可以尝试一些系统调用，但成功率不高，且可能需要管理员权限
  });

  // 点击确定按钮回调事件
  screenshots.on("ok", (e, buffer, bounds) => {
    // console.log("capture", buffer, bounds);
    // 假设你有一个 Uint8Array，表示图像数据
    const uint8Array = new Uint8Array(buffer);

    // 将 Uint8Array 转换为 Buffer
    const buffers = Buffer.from(uint8Array);

    // 将 Buffer 转换为 Base64 字符串
    const base64String = buffers.toString('base64');

    // 构建 Data URL（假设是 PNG 格式）
    const dataUrl = `data:image/png;base64,${base64String}`;
    notifyRenderer("screenshots-result", {dataUrl, bounds})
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

