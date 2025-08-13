// 应用内快捷键组合式函数
import { onMounted, onBeforeUnmount } from "vue";

const ipcRenderer = window.electron?.ipcRenderer;

export function useAppShortcuts() {
  let keydownHandler = null;
  let keyupHandler = null;
  let currentPressedKeys = new Set();
  let currentScreenshotShortcut = null; // 缓存当前的截图快捷键

  // 初始化快捷键监听
  const initShortcuts = async () => {
    // 检查 ipcRenderer 是否可用
    if (!ipcRenderer) {
      console.error("ipcRenderer 不可用，快捷键系统无法初始化");
      return;
    }

    // 加载快捷键配置
    await loadShortcutsConfig();

    // 添加键盘事件监听器
    keydownHandler = (event) => handleKeyDown(event);
    keyupHandler = (event) => handleKeyUp(event);

    document.addEventListener("keydown", keydownHandler, true);
    document.addEventListener("keyup", keyupHandler, true);

    // 监听快捷键执行事件
    ipcRenderer.on("app-shortcut-executed", handleShortcutExecuted);
    ipcRenderer.on("trigger-screenshot", handleScreenshotTrigger);

    // 定期清理快捷键状态，防止永久阻塞
    const cleanupInterval = setInterval(() => {
      if (currentPressedKeys.size > 0) {
        currentPressedKeys.clear();
      }
    }, 5000); // 每5秒清理一次

    // 存储定时器引用以便清理
    window.shortcutCleanupInterval = cleanupInterval;
  };

  // 清理快捷键监听
  const cleanupShortcuts = () => {
    if (keydownHandler) {
      document.removeEventListener("keydown", keydownHandler, true);
    }
    if (keyupHandler) {
      document.removeEventListener("keyup", keyupHandler, true);
    }
    ipcRenderer.removeAllListeners("app-shortcut-executed");
    ipcRenderer.removeAllListeners("trigger-screenshot");

    // 清理定时器
    if (window.shortcutCleanupInterval) {
      clearInterval(window.shortcutCleanupInterval);
      delete window.shortcutCleanupInterval;
    }

    // 清理按键状态
    currentPressedKeys.clear();
  };

  // 添加重置快捷键状态的方法
  const resetShortcutState = () => {
    currentPressedKeys.clear();
  };

  // 处理按键按下
  const handleKeyDown = (event) => {
    const keys = getKeysFromEvent(event);
    const keyString = keys.join("+");

    // 如果在输入框中，只处理特定的快捷键
    if (isInInputElement(event.target)) {
      const isNonTextShortcut = isTextInputShortcut(event);

      // 只处理非文本输入的快捷键（如截图、窗口操作等）
      if (!isNonTextShortcut) {
        return;
      }
    }

    // 修复：避免重复触发，但使用更短的时间窗口
    if (currentPressedKeys.has(keyString)) {
      return;
    }

    currentPressedKeys.add(keyString);

    // 发送键盘事件到主进程
    let handled = false;
    try {
      handled = ipcRenderer.sendSync("keyboard-event", {
        type: "keydown",
        keys: keys,
        target: event.target.tagName,
        isInput: isInInputElement(event.target),
      });
    } catch (error) {
      console.error("发送键盘事件到主进程失败:", error);
    }

    // 使用定时器延迟清理，确保不会立即重复触发，但也不会永久阻塞
    setTimeout(() => {
      currentPressedKeys.delete(keyString);
    }, 100); // 100ms 后清理

    // 如果快捷键被处理，阻止默认行为
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  // 处理按键释放
  const handleKeyUp = (event) => {
    const keys = getKeysFromEvent(event);
    const keyString = keys.join("+");

    // 确保清理按键状态
    if (currentPressedKeys.has(keyString)) {
      currentPressedKeys.delete(keyString);
    }

    // 额外的清理：如果集合太大，清空它
    if (currentPressedKeys.size > 5) {
      currentPressedKeys.clear();
    }

    // 定期清理：每次 keyup 都检查是否有超时的按键状态
    // 这是一个额外的安全措施，防止按键状态永久阻塞
    if (Math.random() < 0.1) {
      // 10% 的概率执行清理
      currentPressedKeys.clear();
    }
  };

  // 从事件中提取按键
  const getKeysFromEvent = (event) => {
    const keys = [];

    // 添加修饰键（按固定顺序）
    if (event.ctrlKey) keys.push("Ctrl");
    if (event.metaKey) keys.push("Cmd");
    if (event.altKey) keys.push("Alt");
    if (event.shiftKey) keys.push("Shift");

    // 添加主键
    const mainKey = getMainKey(event);
    if (mainKey) keys.push(mainKey);

    // 确保键位顺序与主进程一致
    return keys.sort((a, b) => {
      const order = { Ctrl: 1, Cmd: 2, Alt: 3, Shift: 4 };
      const aOrder = order[a] || 999;
      const bOrder = order[b] || 999;
      return aOrder - bOrder;
    });
  };

  // 获取主键
  const getMainKey = (event) => {
    const { key, code } = event;

    // 特殊键处理
    switch (key) {
      case "Enter":
        return "Enter";
      case " ":
        return "Space";
      case "Tab":
        return "Tab";
      case "Escape":
        return "Escape";
      case "ArrowUp":
        return "ArrowUp";
      case "ArrowDown":
        return "ArrowDown";
      case "ArrowLeft":
        return "ArrowLeft";
      case "ArrowRight":
        return "ArrowRight";
      // 缩放相关的符号键 - 特别处理
      case "=":
        // 在很多键盘上，+ 实际上是 = + Shift，但我们统一处理为 +
        return "+";
      case "+":
        return "+";
      case "-":
      case "_":
        return "-";
      case "0":
        return "0";
      default:
        // 特殊处理：根据 code 来识别某些键
        if (code === "Minus") {
          return "-";
        }
        if (code === "Equal") {
          return "+";
        }
        if (code === "Digit0") {
          return "0";
        }

        // 字母和数字
        if (key.length === 1 && key.match(/[a-zA-Z0-9]/)) {
          return key.toUpperCase();
        }
        // 功能键
        if (key.match(/^F\d+$/)) {
          return key.toUpperCase();
        }
        // 符号键
        if (key.length === 1) {
          return key;
        }
        return null;
    }
  };

  // 检查是否在输入元素中
  const isInInputElement = (element) => {
    const inputTags = ["INPUT", "TEXTAREA", "SELECT"];
    const editableElements = element.contentEditable === "true";

    return inputTags.includes(element.tagName) || editableElements;
  };

  // 检查是否是文本输入相关的快捷键
  const isTextInputShortcut = (event) => {
    const keys = getKeysFromEvent(event);
    const keyString = keys.join("+");

    // 基础的非文本快捷键
    const baseNonTextShortcuts = [
      "Ctrl+W", // 显示/隐藏窗口
      "Cmd+W", // 显示/隐藏窗口 (Mac)
      "Ctrl++", // 放大
      "Cmd++", // 放大 (Mac)
      "Ctrl+-", // 缩小
      "Cmd+-", // 缩小 (Mac)
      "Ctrl+0", // 重置缩放
      "Cmd+0", // 重置缩放 (Mac)
    ];

    // 检查是否是基础快捷键
    if (baseNonTextShortcuts.includes(keyString)) {
      return true;
    }

    // 检查是否是当前配置的截图快捷键
    if (currentScreenshotShortcut && keyString === currentScreenshotShortcut) {
      return true;
    }

    // 动态检查常见的截图快捷键组合（作为备选）
    const commonScreenshotShortcuts = [
      "Ctrl+Shift+A", // 默认截图
      "Cmd+Shift+A", // 默认截图 (Mac)
      "Ctrl+S", // 可能的截图快捷键
      "Cmd+S", // 可能的截图快捷键 (Mac)
      "Ctrl+Shift+S", // 可能的截图快捷键
      "Cmd+Shift+S", // 可能的截图快捷键 (Mac)
      "Ctrl+Alt+A", // 可能的截图快捷键
      "Cmd+Alt+A", // 可能的截图快捷键 (Mac)
    ];

    return commonScreenshotShortcuts.includes(keyString);
  };

  // 处理快捷键执行事件
  const handleShortcutExecuted = (event, data) => {
    const { id, action } = data;

    // 可以在这里添加特定的处理逻辑
    // 例如显示通知、更新UI状态等
  };

  // 处理截图触发事件
  const handleScreenshotTrigger = () => {
    // 调用截图IPC
    ipcRenderer.invoke("screenshots");
  };

  // 加载快捷键配置
  const loadShortcutsConfig = async () => {
    try {
      const result = await ipcRenderer.invoke("load-shortcuts-config");
      if (result.success) {
        // 同时加载截图快捷键配置用于缓存
        await loadScreenshotShortcut();
      } else {
        console.error("Failed to load shortcuts config:", result.error);
      }
    } catch (error) {
      console.error("Error loading shortcuts config:", error);
    }
  };

  // 加载截图快捷键配置
  const loadScreenshotShortcut = async () => {
    try {
      // 这里我们需要从存储中获取快捷键配置
      // 由于无法直接访问 getState，我们通过 IPC 获取
      const shortcuts = await ipcRenderer.invoke("get-app-shortcuts");
      const screenshotShortcut = shortcuts.find((s) => s.id === "screenshot");
      if (screenshotShortcut && screenshotShortcut.keys) {
        currentScreenshotShortcut = screenshotShortcut.keys.join("+");
      }
    } catch (error) {
      console.error("Error loading screenshot shortcut:", error);
    }
  };

  // 重新加载快捷键配置
  const reloadShortcuts = async () => {
    // console.log('Reloading shortcuts...');
    await loadShortcutsConfig();
  };

  // 更新截图快捷键缓存
  const updateScreenshotShortcut = async () => {
    await loadScreenshotShortcut();
  };

  // 注册自定义快捷键
  const registerShortcut = async (config) => {
    try {
      const result = await ipcRenderer.invoke("register-app-shortcut", config);
      return result;
    } catch (error) {
      console.error("Error registering shortcut:", error);
      return { success: false, error: error.message };
    }
  };

  // 取消注册快捷键
  const unregisterShortcut = async (shortcutId) => {
    try {
      const result = await ipcRenderer.invoke(
        "unregister-app-shortcut",
        shortcutId
      );
      return result;
    } catch (error) {
      console.error("Error unregistering shortcut:", error);
      return { success: false, error: error.message };
    }
  };

  // 获取所有快捷键
  const getShortcuts = async () => {
    try {
      const shortcuts = await ipcRenderer.invoke("get-app-shortcuts");
      return shortcuts;
    } catch (error) {
      console.error("Error getting shortcuts:", error);
      return [];
    }
  };

  return {
    initShortcuts,
    cleanupShortcuts,
    reloadShortcuts,
    registerShortcut,
    unregisterShortcut,
    getShortcuts,
    resetShortcutState,
    updateScreenshotShortcut,
  };
}

// 全局快捷键管理器
export function useGlobalAppShortcuts() {
  const {
    initShortcuts,
    cleanupShortcuts,
    reloadShortcuts,
    resetShortcutState,
    updateScreenshotShortcut,
  } = useAppShortcuts();

  onMounted(() => {
    initShortcuts();
  });

  onBeforeUnmount(() => {
    cleanupShortcuts();
  });

  return {
    reloadShortcuts,
    resetShortcutState,
    updateScreenshotShortcut,
  };
}
