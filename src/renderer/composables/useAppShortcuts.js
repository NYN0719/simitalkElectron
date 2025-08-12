// 应用内快捷键组合式函数
import { onMounted, onBeforeUnmount } from 'vue';

const ipcRenderer = window.electron?.ipcRenderer;

export function useAppShortcuts() {
  let keydownHandler = null;
  let keyupHandler = null;
  let currentPressedKeys = new Set();

  // 初始化快捷键监听
  const initShortcuts = async () => {
    // 检查 ipcRenderer 是否可用
    if (!ipcRenderer) {
      console.error('ipcRenderer 不可用，快捷键系统无法初始化');
      return;
    }
    
    // 加载快捷键配置
    await loadShortcutsConfig();
    
    // 添加键盘事件监听器
    keydownHandler = (event) => handleKeyDown(event);
    keyupHandler = (event) => handleKeyUp(event);
    
    document.addEventListener('keydown', keydownHandler, true);
    document.addEventListener('keyup', keyupHandler, true);
    
    
    // 监听快捷键执行事件
    ipcRenderer.on('app-shortcut-executed', handleShortcutExecuted);
    ipcRenderer.on('trigger-screenshot', handleScreenshotTrigger);
  };

  // 清理快捷键监听
  const cleanupShortcuts = () => {
    
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler, true);
    }
    if (keyupHandler) {
      document.removeEventListener('keyup', keyupHandler, true);
    }
    ipcRenderer.removeAllListeners('app-shortcut-executed');
    ipcRenderer.removeAllListeners('trigger-screenshot');
  };

  // 处理按键按下
  const handleKeyDown = (event) => {
    // 如果在输入框中，只处理特定的快捷键
    if (isInInputElement(event.target)) {
      // 只处理非文本输入的快捷键（如截图、窗口操作等）
      if (!isTextInputShortcut(event)) {
        return;
      }
    }

    const keys = getKeysFromEvent(event);
    const keyString = keys.join('+');
    
    // 临时调试：打印缩放相关的键盘事件
    if (keyString.includes('+') || keyString.includes('-') || keyString.includes('0')) {
      console.log(`渲染进程缩放键盘事件: ${keyString}`, 'key:', event.key, 'code:', event.code, 'ctrlKey:', event.ctrlKey, 'metaKey:', event.metaKey);
    }
    
    // 特别调试 - 键的处理
    if ((event.ctrlKey || event.metaKey) && (event.key === '-' || event.key === '_' || event.code === 'Minus')) {
      console.log('检测到减号键:', {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        keyString: keyString,
        getMainKeyResult: getMainKey(event)
      });
    }
    
    // 避免重复触发
    if (currentPressedKeys.has(keyString)) {
      return;
    }
    
    currentPressedKeys.add(keyString);
    
    // 发送键盘事件到主进程
    const handled = ipcRenderer.sendSync('keyboard-event', {
      type: 'keydown',
      keys: keys,
      target: event.target.tagName,
      isInput: isInInputElement(event.target)
    });

    // 立即从集合中移除，避免阻塞后续相同按键
    currentPressedKeys.delete(keyString);

    // 如果快捷键被处理，阻止默认行为
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  // 处理按键释放
  const handleKeyUp = (event) => {
    const keys = getKeysFromEvent(event);
    const keyString = keys.join('+');
    
    // 确保清理按键状态
    if (currentPressedKeys.has(keyString)) {
      currentPressedKeys.delete(keyString);
    }
    
    // 额外的清理：如果集合太大，清空它
    if (currentPressedKeys.size > 10) {
      currentPressedKeys.clear();
    }
  };

  // 从事件中提取按键
  const getKeysFromEvent = (event) => {
    const keys = [];
    
    // 添加修饰键（按固定顺序）
    if (event.ctrlKey) keys.push('Ctrl');
    if (event.metaKey) keys.push('Cmd');
    if (event.altKey) keys.push('Alt');
    if (event.shiftKey) keys.push('Shift');
    
    // 添加主键
    const mainKey = getMainKey(event);
    if (mainKey) keys.push(mainKey);
    
    // 确保键位顺序与主进程一致
    return keys.sort((a, b) => {
      const order = { 'Ctrl': 1, 'Cmd': 2, 'Alt': 3, 'Shift': 4 };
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
      case 'Enter':
        return 'Enter';
      case ' ':
        return 'Space';
      case 'Tab':
        return 'Tab';
      case 'Escape':
        return 'Escape';
      case 'ArrowUp':
        return 'ArrowUp';
      case 'ArrowDown':
        return 'ArrowDown';
      case 'ArrowLeft':
        return 'ArrowLeft';
      case 'ArrowRight':
        return 'ArrowRight';
      // 缩放相关的符号键 - 特别处理
      case '=':
        // 在很多键盘上，+ 实际上是 = + Shift，但我们统一处理为 +
        return '+';
      case '+':
        return '+';
      case '-':
      case '_':
        return '-';
      case '0':
        return '0';
      default:
        // 特殊处理：根据 code 来识别某些键
        if (code === 'Minus') {
          return '-';
        }
        if (code === 'Equal') {
          return '+';
        }
        if (code === 'Digit0') {
          return '0';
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
    const inputTags = ['INPUT', 'TEXTAREA', 'SELECT'];
    const editableElements = element.contentEditable === 'true';
    
    return inputTags.includes(element.tagName) || editableElements;
  };

  // 检查是否是文本输入相关的快捷键
  const isTextInputShortcut = (event) => {
    const keys = getKeysFromEvent(event);
    const keyString = keys.join('+');
    
    // 这些快捷键即使在输入框中也应该被处理
    const nonTextShortcuts = [
      'Ctrl+Shift+A', // 截图
      'Cmd+Shift+A',  // 截图 (Mac)
      'Ctrl+W',       // 显示/隐藏窗口
      'Cmd+W',        // 显示/隐藏窗口 (Mac)
      'Ctrl++',       // 放大
      'Cmd++',        // 放大 (Mac)
      'Ctrl+-',       // 缩小
      'Cmd+-',        // 缩小 (Mac)
      'Ctrl+0',       // 重置缩放
      'Cmd+0'         // 重置缩放 (Mac)
    ];
    
    return nonTextShortcuts.includes(keyString);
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
    ipcRenderer.invoke('screenshots');
  };

  // 加载快捷键配置
  const loadShortcutsConfig = async () => {
    try {
      const result = await ipcRenderer.invoke('load-shortcuts-config');
      if (result.success) {
      } else {
        console.error('Failed to load shortcuts config:', result.error);
      }
    } catch (error) {
      console.error('Error loading shortcuts config:', error);
    }
  };

  // 重新加载快捷键配置
  const reloadShortcuts = async () => {
    // console.log('Reloading shortcuts...');
    await loadShortcutsConfig();
  };

  // 注册自定义快捷键
  const registerShortcut = async (config) => {
    try {
      const result = await ipcRenderer.invoke('register-app-shortcut', config);
      return result;
    } catch (error) {
      console.error('Error registering shortcut:', error);
      return { success: false, error: error.message };
    }
  };

  // 取消注册快捷键
  const unregisterShortcut = async (shortcutId) => {
    try {
      const result = await ipcRenderer.invoke('unregister-app-shortcut', shortcutId);
      return result;
    } catch (error) {
      console.error('Error unregistering shortcut:', error);
      return { success: false, error: error.message };
    }
  };

  // 获取所有快捷键
  const getShortcuts = async () => {
    try {
      const shortcuts = await ipcRenderer.invoke('get-app-shortcuts');
      return shortcuts;
    } catch (error) {
      console.error('Error getting shortcuts:', error);
      return [];
    }
  };

  return {
    initShortcuts,
    cleanupShortcuts,
    reloadShortcuts,
    registerShortcut,
    unregisterShortcut,
    getShortcuts
  };
}

// 全局快捷键管理器
export function useGlobalAppShortcuts() {
  const { initShortcuts, cleanupShortcuts, reloadShortcuts } = useAppShortcuts();

  onMounted(() => {
    initShortcuts();
  });

  onBeforeUnmount(() => {
    cleanupShortcuts();
  });

  return {
    reloadShortcuts
  };
}