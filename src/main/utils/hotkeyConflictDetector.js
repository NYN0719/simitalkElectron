const { app, globalShortcut } = require("electron");
const { execSync, exec } = require("child_process");
const path = require("path");
const fs = require("fs");

// 移除 ffi-napi 依赖，使用纯 Electron 方案

// parseHotkey 函数已移除，现在使用 Electron 的 globalShortcut API

/**
 * macOS 快捷键冲突检测
 * 使用 Electron 的 globalShortcut API 进行检测
 */
async function checkHotkeyConflictMacOS(keys) {
  return new Promise((resolve) => {
    try {
      // 将键位数组转换为 Electron 格式
      const electronFormat = convertToElectronFormat(keys);

      if (!electronFormat) {
        resolve({ hasConflict: false, error: "Invalid key combination" });
        return;
      }

      // 尝试注册全局快捷键
      const success = globalShortcut.register(electronFormat, () => {
        // 空回调函数
      });

      if (success) {
        // 注册成功，立即取消注册
        globalShortcut.unregister(electronFormat);
        resolve({ hasConflict: false });
      } else {
        // 注册失败，可能是冲突或格式错误
        resolve({
          hasConflict: true,
          error: "Hotkey already registered or invalid format",
        });
      }
    } catch (error) {
      resolve({
        hasConflict: false,
        error: `Exception occurred: ${error.message}`,
      });
    }
  });
}

/**
 * Linux 快捷键冲突检测
 * 使用系统命令检查已注册的快捷键
 */
async function checkHotkeyConflictLinux(keys) {
  return new Promise((resolve) => {
    try {
      // 先尝试使用 Electron 的 globalShortcut API
      const electronFormat = convertToElectronFormat(keys);

      if (!electronFormat) {
        resolve({ hasConflict: false, error: "Invalid key combination" });
        return;
      }

      const success = globalShortcut.register(electronFormat, () => {
        // 空回调函数
      });

      if (success) {
        globalShortcut.unregister(electronFormat);

        // 进一步检查系统级快捷键
        checkLinuxSystemShortcuts(keys)
          .then((systemResult) => {
            resolve(systemResult);
          })
          .catch((error) => {
            resolve({ hasConflict: false, error: error.message });
          });
      } else {
        resolve({
          hasConflict: true,
          error: "Hotkey already registered",
        });
      }
    } catch (error) {
      resolve({
        hasConflict: false,
        error: `Exception occurred: ${error.message}`,
      });
    }
  });
}

/**
 * 检查 Linux 系统级快捷键
 */
async function checkLinuxSystemShortcuts(keys) {
  return new Promise((resolve) => {
    try {
      // 检查 GNOME 快捷键
      exec(
        "gsettings list-recursively org.gnome.desktop.wm.keybindings",
        (error, stdout) => {
          if (error) {
            // 如果不是 GNOME 环境，尝试其他方法
            checkOtherLinuxShortcuts(keys)
              .then(resolve)
              .catch(() => {
                resolve({
                  hasConflict: false,
                  error: "Unable to check system shortcuts",
                });
              });
            return;
          }

          const shortcutString = convertToLinuxFormat(keys);
          const hasConflict = stdout.includes(shortcutString);

          resolve({
            hasConflict,
            error: hasConflict ? "Conflicts with system shortcut" : null,
          });
        }
      );
    } catch (error) {
      resolve({ hasConflict: false, error: error.message });
    }
  });
}

/**
 * 检查其他 Linux 桌面环境的快捷键
 */
async function checkOtherLinuxShortcuts(keys) {
  return new Promise((resolve) => {
    // 检查 KDE 快捷键
    exec("kreadconfig5 --group Shortcuts", (error, stdout) => {
      if (!error && stdout) {
        const shortcutString = convertToLinuxFormat(keys);
        const hasConflict = stdout.includes(shortcutString);
        resolve({
          hasConflict,
          error: hasConflict ? "Conflicts with KDE shortcut" : null,
        });
        return;
      }

      // 如果都检查不到，认为没有冲突
      resolve({ hasConflict: false });
    });
  });
}

/**
 * 将键位数组转换为 Electron 格式
 */
function convertToElectronFormat(keys) {
  const modifiers = [];
  let mainKey = "";

  for (const key of keys) {
    switch (key.toLowerCase()) {
      case "ctrl":
      case "control":
        modifiers.push("CommandOrControl");
        break;
      case "cmd":
      case "⌘":
        modifiers.push("Command");
        break;
      case "alt":
      case "⌥":
        modifiers.push("Alt");
        break;
      case "shift":
      case "⇧":
        modifiers.push("Shift");
        break;
      case "enter":
      case "↵":
        mainKey = "Return";
        break;
      case "space":
        mainKey = "Space";
        break;
      case "tab":
        mainKey = "Tab";
        break;
      case "esc":
      case "escape":
        mainKey = "Escape";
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

  if (!mainKey) {
    return null;
  }

  return modifiers.length > 0 ? `${modifiers.join("+")}+${mainKey}` : mainKey;
}

/**
 * 将键位数组转换为 Linux 系统格式
 */
function convertToLinuxFormat(keys) {
  return keys
    .map((key) => {
      switch (key.toLowerCase()) {
        case "ctrl":
        case "control":
          return "<Control>";
        case "alt":
        case "⌥":
          return "<Alt>";
        case "shift":
        case "⇧":
          return "<Shift>";
        case "cmd":
        case "⌘":
          return "<Super>";
        case "enter":
        case "↵":
          return "Return";
        case "space":
          return "space";
        default:
          return key.toLowerCase();
      }
    })
    .join("");
}

/**
 * 检测快捷键是否与其他应用程序冲突
 * @param {Array} keys - 快捷键数组，如 ['Ctrl', 'Shift', 'A']
 * @returns {Promise<Object>} - { hasConflict: boolean, error?: string }
 */
async function checkHotkeyConflict(keys) {
  switch (process.platform) {
    case "win32":
      return checkHotkeyConflictWindows(keys);
    case "darwin":
      return checkHotkeyConflictMacOS(keys);
    case "linux":
      return checkHotkeyConflictLinux(keys);
    default:
      return { hasConflict: false, error: "Unsupported platform" };
  }
}

/**
 * Windows 快捷键冲突检测（使用 Electron globalShortcut API）
 */
async function checkHotkeyConflictWindows(keys) {
  return new Promise((resolve) => {
    try {
      // 将键位数组转换为 Electron 格式
      const electronFormat = convertToElectronFormat(keys);

      if (!electronFormat) {
        resolve({ hasConflict: false, error: "Invalid key combination" });
        return;
      }

      // 尝试注册全局快捷键
      const success = globalShortcut.register(electronFormat, () => {
        // 空回调函数
      });

      if (success) {
        // 注册成功，立即取消注册
        globalShortcut.unregister(electronFormat);
        resolve({ hasConflict: false });
      } else {
        // 注册失败，可能是冲突
        resolve({
          hasConflict: true,
          error: "Hotkey already registered by another application",
        });
      }
    } catch (error) {
      resolve({
        hasConflict: false,
        error: `Exception occurred: ${error.message}`,
      });
    }
  });
}

/**
 * 批量检测多个快捷键的冲突情况
 * @param {Array} hotkeyList - 快捷键列表，每个元素是快捷键数组
 * @returns {Promise<Array>} - 检测结果数组
 */
async function checkMultipleHotkeyConflicts(hotkeyList) {
  const results = [];

  for (const keys of hotkeyList) {
    const result = await checkHotkeyConflict(keys);
    results.push({
      keys,
      ...result,
    });
  }

  return results;
}

module.exports = {
  checkHotkeyConflict,
  checkMultipleHotkeyConflicts,
};
