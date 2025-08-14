// hotkeyRegister.js
import { globalShortcut, ipcMain } from 'electron';

// 将键位数组转换为 Electron 格式
function convertToElectronFormat(keys) {
  const modifiers = [];
  let mainKey = '';
  for (const key of keys) {
    switch (key.toLowerCase()) {
      case 'ctrl':
      case 'control':
        modifiers.push('CommandOrControl');
        break;
      case 'cmd':
      case '⌘':
        modifiers.push('Command');
        break;
      case 'alt':
      case '⌥':
        modifiers.push('Alt');
        break;
      case 'shift':
      case '⇧':
        modifiers.push('Shift');
        break;
      case 'enter':
      case '↵':
        mainKey = 'Return';
        break;
      case 'space':
        mainKey = 'Space';
        break;
      case 'tab':
        mainKey = 'Tab';
        break;
      case 'esc':
      case 'escape':
        mainKey = 'Escape';
        break;
      default:
        if (key.length === 1) {
          mainKey = key.toUpperCase();
        } else if (key.match(/^f\d+$/i)) {
          mainKey = key.toUpperCase();
        } else {
          mainKey = key;
        }
        break;
    }
  }
  if (!mainKey) return null;
  return modifiers.length > 0 ? `${modifiers.join('+')}+${mainKey}` : mainKey;
}

async function checkHotkeyConflict(keys) {
  try {
    const electronFormat = convertToElectronFormat(keys);
    if (!electronFormat) {
      return { hasConflict: false, error: 'Invalid key combination' };
    }
    // 尝试注册全局快捷键
    const success = globalShortcut.register(electronFormat, () => {});
    if (success) {
      globalShortcut.unregister(electronFormat);
      return { hasConflict: false };
    } else {
      return { hasConflict: true, error: 'Hotkey already registered or invalid format' };
    }
  } catch (error) {
    return { hasConflict: false, error: `Exception occurred: ${error.message}` };
  }
}

async function checkMultipleHotkeyConflicts(hotkeyList) {
  const results = [];
  for (const keys of hotkeyList) {
    const result = await checkHotkeyConflict(keys);
    results.push({ keys, ...result });
  }
  return results;
}

export function registerHotkeyIpcHandlers() {
  ipcMain.handle('check-hotkey-conflict', async (event, keys) => {
    return await checkHotkeyConflict(keys);
  });
  ipcMain.handle('check-multiple-hotkey-conflicts', async (event, hotkeyList) => {
    return await checkMultipleHotkeyConflicts(hotkeyList);
  });
}
