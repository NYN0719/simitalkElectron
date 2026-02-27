// 应用内快捷键管理器
import { ipcMain, BrowserWindow } from "electron";
import { getState } from "./ele-store";
import Screenshots from "electron-screenshots";
import { platform } from "os";
import { registerScreenshotInstance, unregisterScreenshotInstance } from "./screenshots";

class AppShortcutsManager {
  constructor() {
    this.shortcuts = new Map();
    this.isEnabled = true;
    this.registerIpcHandlers();
  }

  // 注册IPC处理器
  registerIpcHandlers() {
    // 注册快捷键
    ipcMain.handle("register-app-shortcut", (event, shortcutConfig) => {
      return this.registerShortcut(shortcutConfig);
    });

    // 取消注册快捷键
    ipcMain.handle("unregister-app-shortcut", (event, shortcutId) => {
      return this.unregisterShortcut(shortcutId);
    });

    // 获取所有已注册的快捷键
    ipcMain.handle("get-app-shortcuts", () => {
      return Array.from(this.shortcuts.values());
    });

    // 启用/禁用快捷键系统
    ipcMain.handle("toggle-app-shortcuts", (event, enabled) => {
      this.isEnabled = enabled;
      return this.isEnabled;
    });

    // 处理键盘事件
    ipcMain.on("keyboard-event", (event, keyEvent) => {
      const handled = this.handleKeyboardEvent(keyEvent, event.sender);
      event.returnValue = handled; // 同步返回结果
    });

    // 加载快捷键配置
    ipcMain.handle("load-shortcuts-config", async () => {
      return await this.loadShortcutsConfig();
    });
  }

  // 注册快捷键
  registerShortcut(config) {
    const { id, keys, action, description } = config;

    if (!id || !keys || !action) {
      return { success: false, error: "Missing required parameters" };
    }

    const normalizedKeys = this.normalizeKeys(keys);
    const shortcut = {
      id,
      keys: normalizedKeys,
      action,
      description: description || "",
      enabled: true,
    };

    this.shortcuts.set(id, shortcut);
    // console.log(`Registered app shortcut: ${id} - ${normalizedKeys.join("+")}`);

    return { success: true, shortcut };
  }

  // 取消注册快捷键
  unregisterShortcut(shortcutId) {
    if (this.shortcuts.has(shortcutId)) {
      this.shortcuts.delete(shortcutId);
      //   console.log(`Unregistered app shortcut: ${shortcutId}`);
      return { success: true };
    }
    return { success: false, error: "Shortcut not found" };
  }

  // 处理键盘事件
  handleKeyboardEvent(keyEvent, sender) {
    if (!this.isEnabled) {
      return false;
    }

    const { keys, type } = keyEvent;

    // 只处理keydown事件
    if (type !== "keydown") return false;

    const normalizedKeys = this.normalizeKeys(keys);
    const keyString = normalizedKeys.join("+");

    // 查找匹配的快捷键
    for (const [id, shortcut] of this.shortcuts) {
      if (!shortcut.enabled) continue;

      const shortcutKeyString = shortcut.keys.join("+");

      if (keyString === shortcutKeyString) {
        this.executeShortcut(shortcut, sender);
        return true; // 阻止默认行为
      }
    }

    return false;
  }

  // 执行快捷键动作
  executeShortcut(shortcut, sender) {
    const { action, id } = shortcut;

    switch (action) {
      case "screenshot":
        this.handleScreenshot(sender);
        break;
      case "showHideWindow":
        this.handleShowHideWindow(sender);
        break;
      case "zoomWindow":
        this.handleZoomWindow(sender, "in");
        break;
      case "shrinkWindow":
        this.handleZoomWindow(sender, "out");
        break;
      case "resetZoom":
        this.handleResetZoom(sender);
        break;
      default:
        // 发送自定义事件到渲染进程
        sender.send("app-shortcut-executed", { id, action });
        break;
    }
  }

  // 处理截图
  handleScreenshot(sender) {
    try {
      // 直接创建Screenshots实例，使用与IPC相同的方式
      const screenshotInstance = new Screenshots();
      
      // 注册到全局管理器，以便 ESC 键可以取消
      registerScreenshotInstance(screenshotInstance);

      // 设置一次性事件监听器
      screenshotInstance.once("ok", (e, buffer, bounds) => {
        try {
          const uint8Array = new Uint8Array(buffer);
          const buffers = Buffer.from(uint8Array);
          const base64String = buffers.toString("base64");
          const dataUrl = `data:image/png;base64,${base64String}`;
          const data = { dataUrl, bounds };

          // 只发送给触发快捷键的窗口，避免主/独立窗口各出现一份
          try {
            sender.send("screenshots-result", data);
          } catch (sendError) {
            console.warn("send screenshots-result failed:", sendError?.message);
          }
        } catch (error) {
          console.error("Error processing screenshot via shortcut:", error);
        } finally {
          // 确保清理截图实例
          try {
            screenshotInstance.removeAllListeners();
            unregisterScreenshotInstance();
          } catch (cleanupError) {
            console.error(
              "Error cleaning up screenshot instance:",
              cleanupError
            );
          }
        }
      });

      screenshotInstance.once("cancel", () => {
        // 确保清理截图实例
        try {
          screenshotInstance.removeAllListeners();
          unregisterScreenshotInstance();
        } catch (cleanupError) {
          console.error("Error cleaning up screenshot instance:", cleanupError);
        }
      });

      // 启动截图
      screenshotInstance.startCapture();
    } catch (error) {
      console.error("Failed to trigger screenshot:", error);
    }
  }

  // 处理显示/隐藏窗口
  handleShowHideWindow(sender) {
    const window = BrowserWindow.fromWebContents(sender);
    if (window) {
      const bounds = window.getBounds();

      if (window.isVisible() && !window.isMinimized()) {
        // 窗口可见且未最小化，则隐藏
        window.hide();
      } else {
        // 窗口隐藏或最小化，则显示并聚焦
        if (window.isMinimized()) {
          window.restore();
        }
        window.show();
        window.focus();

        // 确保窗口在最前面
        window.setAlwaysOnTop(true);
        setTimeout(() => {
          window.setAlwaysOnTop(false);
        }, 100);
      }
    }
  }

  // 处理窗口缩放
  handleZoomWindow(sender, direction) {
    const window = BrowserWindow.fromWebContents(sender);
    if (window) {
      const currentZoom = sender.getZoomFactor();
      const zoomStep = 0.1;

      if (direction === "in") {
        sender.setZoomFactor(Math.min(currentZoom + zoomStep, 3.0));
      } else {
        sender.setZoomFactor(Math.max(currentZoom - zoomStep, 0.3));
      }
    }
  }

  // 重置缩放
  handleResetZoom(sender) {
    sender.setZoomFactor(1.0);
  }

  // 标准化按键
  normalizeKeys(keys) {
    const isMac = platform() === "darwin";

    return keys
      .map((key) => {
        switch (key.toLowerCase()) {
          case "commandorcontrol":
            // 根据平台转换 CommandOrControl
            return isMac ? "Cmd" : "Ctrl";
          case "control":
          case "ctrl":
            return "Ctrl";
          case "command":
          case "cmd":
          case "⌘":
            return "Cmd";
          case "alt":
          case "⌥":
            return "Alt";
          case "shift":
          case "⇧":
            return "Shift";
          case "enter":
          case "↵":
            return "Enter";
          case "space":
            return "Space";
          case "tab":
            return "Tab";
          case "escape":
          case "esc":
            return "Escape";
          // 缩放相关符号键
          case "=":
          case "+":
          case "plus":
            return "+";
          case "-":
          case "_":
          case "minus":
            return "-";
          default:
            return key.toUpperCase();
        }
      })
      .sort((a, b) => {
        // 修饰键排序：Ctrl, Cmd, Alt, Shift, 然后是主键
        const order = { Ctrl: 1, Cmd: 2, Alt: 3, Shift: 4 };
        const aOrder = order[a] || 999;
        const bOrder = order[b] || 999;
        return aOrder - bOrder;
      });
  }

  // 加载快捷键配置
  async loadShortcutsConfig() {
    try {
      const config = await getState(null, "getDefaultShortcuts");

      if (config && config.shortcuts) {
        // 清除现有快捷键
        this.shortcuts.clear();

        // 注册新的快捷键
        for (const [key, shortcutConfig] of Object.entries(config.shortcuts)) {
          if (
            shortcutConfig.keys &&
            shortcutConfig.keys.length > 0 &&
            !shortcutConfig.conflict
          ) {
            const result = this.registerShortcut({
              id: key,
              keys: shortcutConfig.keys,
              action: key,
              description: `${key} shortcut`,
            });
          } else {
            // console.log(
            //   `跳过快捷键: ${key} - keys: ${shortcutConfig.keys}, conflict: ${shortcutConfig.conflict}`
            // );
          }
        }

        return { success: true, count: this.shortcuts.size };
      } else {
        return { success: true, count: 0 };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 清除所有快捷键
  clearAll() {
    this.shortcuts.clear();
  }
}

// 创建全局实例
const appShortcutsManager = new AppShortcutsManager();

// 在应用准备好后自动加载快捷键配置
import { app } from "electron";
app.whenReady().then(() => {
  // 延迟一点时间确保存储系统已经初始化
  setTimeout(() => {
    appShortcutsManager.loadShortcutsConfig().then((result) => {});
  }, 2000);
});

export default appShortcutsManager;
