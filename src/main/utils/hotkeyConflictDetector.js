const { app, globalShortcut } = require("electron");
const { execSync, exec } = require("child_process");
const path = require("path");
const fs = require("fs");

// Windows API 相关
const ffi = require("ffi-napi");
const ref = require("ref-napi");

// Windows API 常量
const MOD_ALT = 0x0001;
const MOD_CONTROL = 0x0002;
const MOD_SHIFT = 0x0004;
const MOD_WIN = 0x0008;
const ERROR_HOTKEY_ALREADY_REGISTERED = 1409;

// 定义 Windows API 函数
let user32, kernel32;

if (process.platform === "win32") {
  try {
    user32 = ffi.Library("user32", {
      RegisterHotKey: ["bool", ["pointer", "int", "uint", "uint"]],
      UnregisterHotKey: ["bool", ["pointer", "int"]],
    });

    kernel32 = ffi.Library("kernel32", {
      GetLastError: ["uint32", []],
    });
  } catch (error) {
    console.error("Failed to load Windows API libraries:", error);
  }
}

/**
 * 将快捷键字符串转换为 Windows API 所需的修饰符和虚拟键码
 * @param {Array} keys - 快捷键数组，如 ['Ctrl', 'Shift', 'A']
 * @returns {Object} - { modifiers, vkCode }
 */
function parseHotkey(keys) {
  let modifiers = 0;
  let vkCode = 0;

  for (const key of keys) {
    switch (key.toLowerCase()) {
      case "ctrl":
      case "control":
        modifiers |= MOD_CONTROL;
        break;
      case "alt":
        modifiers |= MOD_ALT;
        break;
      case "shift":
        modifiers |= MOD_SHIFT;
        break;
      case "win":
      case "cmd":
      case "⌘":
        modifiers |= MOD_WIN;
        break;
      default:
        // 处理字母和数字键
        if (key.length === 1) {
          const char = key.toUpperCase();
          if (char >= "A" && char <= "Z") {
            vkCode = char.charCodeAt(0);
          } else if (char >= "0" && char <= "9") {
            vkCode = char.charCodeAt(0);
          }
        } else {
          // 处理特殊键
          switch (key.toLowerCase()) {
            case "enter":
            case "↵":
              vkCode = 0x0d; // VK_RETURN
              break;
            case "space":
              vkCode = 0x20; // VK_SPACE
              break;
            case "tab":
              vkCode = 0x09; // VK_TAB
              break;
            case "esc":
            case "escape":
              vkCode = 0x1b; // VK_ESCAPE
              break;
            case "f1":
              vkCode = 0x70; // VK_F1
              break;
            case "f2":
              vkCode = 0x71; // VK_F2
              break;
            case "f3":
              vkCode = 0x72; // VK_F3
              break;
            case "f4":
              vkCode = 0x73; // VK_F4
              break;
            case "f5":
              vkCode = 0x74; // VK_F5
              break;
            case "f6":
              vkCode = 0x75; // VK_F6
              break;
            case "f7":
              vkCode = 0x76; // VK_F7
              break;
            case "f8":
              vkCode = 0x77; // VK_F8
              break;
            case "f9":
              vkCode = 0x78; // VK_F9
              break;
            case "f10":
              vkCode = 0x79; // VK_F10
              break;
            case "f11":
              vkCode = 0x7a; // VK_F11
              break;
            case "f12":
              vkCode = 0x7b; // VK_F12
              break;
            case "`":
            case "~":
              vkCode = 0xc0; // VK_OEM_3
              break;
            case "-":
            case "_":
              vkCode = 0xbd; // VK_OEM_MINUS
              break;
            case "=":
            case "+":
              vkCode = 0xbb; // VK_OEM_PLUS
              break;
            case "[":
            case "{":
              vkCode = 0xdb; // VK_OEM_4
              break;
            case "]":
            case "}":
              vkCode = 0xdd; // VK_OEM_6
              break;
            case "\\":
            case "|":
              vkCode = 0xdc; // VK_OEM_5
              break;
            case ";":
            case ":":
              vkCode = 0xba; // VK_OEM_1
              break;
            case "'":
            case '"':
              vkCode = 0xde; // VK_OEM_7
              break;
            case ",":
            case "<":
              vkCode = 0xbc; // VK_OEM_COMMA
              break;
            case ".":
            case ">":
              vkCode = 0xbe; // VK_OEM_PERIOD
              break;
            case "/":
            case "?":
              vkCode = 0xbf; // VK_OEM_2
              break;
            case "arrowup":
            case "↑":
              vkCode = 0x26; // VK_UP
              break;
            case "arrowdown":
            case "↓":
              vkCode = 0x28; // VK_DOWN
              break;
            case "arrowleft":
            case "←":
              vkCode = 0x25; // VK_LEFT
              break;
            case "arrowright":
            case "→":
              vkCode = 0x27; // VK_RIGHT
              break;
          }
        }
        break;
    }
  }

  return { modifiers, vkCode };
}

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
 * Windows 快捷键冲突检测（原有实现）
 */
async function checkHotkeyConflictWindows(keys) {
  return new Promise((resolve) => {
    // 检查是否成功加载了 Windows API
    if (!user32 || !kernel32) {
      resolve({ hasConflict: false, error: "Windows API not available" });
      return;
    }

    try {
      const { modifiers, vkCode } = parseHotkey(keys);

      // 如果没有有效的虚拟键码，则认为没有冲突
      if (vkCode === 0) {
        resolve({ hasConflict: false, error: "Invalid key combination" });
        return;
      }

      // 使用一个唯一的 ID 来注册热键
      const hotkeyId = Math.floor(Math.random() * 10000) + 1000;

      // 尝试注册热键
      const success = user32.RegisterHotKey(
        ref.NULL,
        hotkeyId,
        modifiers,
        vkCode
      );

      if (success) {
        // 注册成功，立即取消注册
        user32.UnregisterHotKey(ref.NULL, hotkeyId);
        resolve({ hasConflict: false });
      } else {
        // 注册失败，检查错误码
        const lastError = kernel32.GetLastError();

        if (lastError === ERROR_HOTKEY_ALREADY_REGISTERED) {
          resolve({
            hasConflict: true,
            error: "Hotkey already registered by another application",
          });
        } else {
          resolve({
            hasConflict: false,
            error: `Registration failed with error code: ${lastError}`,
          });
        }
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
  parseHotkey,
};
