<template>
  <div class="tab-content">
    <div class="shortcut-section">
      <div class="shortcut-group">
        <div
          class="shortcut-item"
          v-for="shortcut in windowShortcuts"
          :key="shortcut.key"
        >
          <div class="shortcut-info">
            <span class="shortcut-name">{{ getI18nPath(shortcut.name) }}</span>
          </div>
          <div class="shortcut-input-container">
            <!-- 发送消息使用下拉选择 -->
            <div
              v-if="shortcut.key === 'sendMessage'"
              class="send-message-selector"
            >
              <div
                class="selector-display"
                @click="toggleSendMessageDropdown"
                :class="{ active: showSendMessageDropdown }"
              >
                <span>{{ getSendMessageDisplayText() }}</span>
                <div
                  class="custom-dropdown-icon"
                  :class="{ rotate: showSendMessageDropdown }"
                >
                  <img src="@/assets/images/cletct.png" alt="" />
                </div>
              </div>
              <div v-if="showSendMessageDropdown" class="dropdown-menu">
                <div
                  v-for="option in sendMessageOptions"
                  :key="option.value"
                  class="dropdown-item"
                  :class="{ selected: selectedSendMethod === option.value }"
                  @click="selectSendMethod(option.value)"
                >
                  <span class="option-text">{{ option.label }}</span>
                </div>
              </div>
            </div>
            <!-- 其他快捷键使用普通输入框 -->
            <div v-else class="shortcut-input-wrapper">
              <!-- 始终显示输入框，根据是否有快捷键显示不同内容 -->
              <span
                v-if="shortcut.conflict"
                class="shortcut-conflict-icon"
                @mouseenter="shortcut.showConflictTip = true"
                @mouseleave="shortcut.showConflictTip = false"
                @click="shortcut.showConflictTip = !shortcut.showConflictTip"
                style="margin-right: 6px; cursor: pointer"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="8" fill="#ff4d4f" />
                  <path
                    d="M8 4V9"
                    stroke="#fff"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                  <circle cx="8" cy="11.5" r="1" fill="#fff" />
                </svg>
              </span>
              <input
                v-model="shortcut.displayValue"
                @click="editShortcut(shortcut)"
                @keydown="handleKeyDown($event, shortcut)"
                @keyup="handleKeyUp($event, shortcut)"
                @blur="handleInputBlur(shortcut)"
                :class="[
                  'shortcut-input',
                  {
                    editing: editingShortcut === shortcut,
                    'no-clear-padding': shortcut.displayValue === '点击设置',
                  },
                ]"
                :placeholder="editingShortcut === shortcut ? '请按下键位' : ''"
                :readonly="editingShortcut !== shortcut"
                :size="
                  Math.max(8, (shortcut.displayValue || '点击设置').length)
                "
              />
              <div
                v-if="shortcut.conflict && shortcut.showConflictTip"
                class="shortcut-conflict-tip"
                style="
                  position: absolute;
                  left: -60px;
                  top: 36px;
                  background: #fff2f0;
                  color: #ff4d4f;
                  border: 1px solid #ff4d4f;
                  border-radius: 4px;
                  padding: 4px 10px;
                  font-size: 12px;
                  z-index: 10;
                  white-space: nowrap;
                  box-shadow: 0 2px 8px rgba(255, 77, 79, 0.08);
                "
              >
                快捷键冲突，可修改以恢复使用
              </div>
              <!-- 有快捷键时显示清除按钮 -->
              <div
                v-if="
                  shortcut.displayValue &&
                  shortcut.displayValue !== '点击设置' &&
                  editingShortcut !== shortcut
                "
                class="clear-icon"
                @click="clearShortcut(shortcut)"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="8" cy="8" r="8" fill="#999999" />
                  <path
                    d="M10 6L6 10M6 6L10 10"
                    stroke="#ffffff"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
        <!-- 恢复默认设置按钮 -->
        <div class="reset-button-container">
          <button class="reset-button" @click="resetToDefault">
            恢复默认设置
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath("message.renderer.views.SetupWindow");
const ipcRenderer = window.electron.ipcRenderer;

const isMac = ref(true);
const editingShortcut = ref(null);
const showSendMessageDropdown = ref(false);
const selectedSendMethod = ref("enter");

// 默认快捷键配置
const defaultShortcuts = {
  sendMessage: ["Enter"],
  screenshot: ["Ctrl", "Shift", "A"],
  showHideWindow: ["Ctrl", "W"],
  zoomWindow: ["Ctrl", "+"],
  shrinkWindow: ["Ctrl", "-"],
  resetZoom: ["Ctrl", "0"],
};

// 发送消息选项 - 使用计算属性根据操作系统动态生成
const sendMessageOptions = computed(() => [
  {
    value: "enter",
    label: isMac.value ? "↵" : "Enter",
    keys: ["Enter"],
  },
  {
    value: "ctrl_enter",
    label: isMac.value ? "⌘ + ↵" : "Ctrl + Enter",
    keys: isMac.value ? ["⌘", "Enter"] : ["Ctrl", "Enter"],
  },
  {
    value: "button_only",
    label: "按钮发送",
    keys: [],
  },
]);

// 1. 优化 convertKeysForOS，Command/Control 显示更直观
const convertKeysForOS = (keys) => {
  if (isMac.value) {
    return keys.map((key) => {
      switch (key) {
        case "Ctrl":
        case "Control":
          return "⌘"; // macOS 上统一显示为 Command
        case "Cmd":
          return "⌘";
        case "Alt":
          return "⌥";
        case "Shift":
          return "Shift";
        case "Enter":
          return "↵";
        default:
          return key;
      }
    });
  } else {
    return keys.map((key) => {
      switch (key) {
        case "⌘":
        case "Cmd":
        case "Control":
          return "Ctrl";
        case "⌥":
          return "Alt";
        case "Shift":
          return "Shift";
        case "↵":
          return "Enter";
        default:
          return key;
      }
    });
  }
};

// 标准化 keys 用于冲突检测
const normalizeKeys = (keys) =>
  keys.map((k) => {
    switch (k) {
      case "⌘":
      case "Command":
      case "Cmd":
        return "Cmd";
      case "Control":
      case "Ctrl":
        return "Ctrl";
      case "Alt":
      case "⌥":
        return "Alt";
      case "Shift":
      case "⇧":
        return "Shift";
      case "↵":
      case "Enter":
        return "Enter";
      default:
        return k;
    }
  });

// 2. windowShortcuts 初始化时动态设置 keys
const getDefaultShortcuts = () => [
  {
    key: "sendMessage",
    name: "sendMessage",
    desc: "sendMessageDesc",
    keys: ["Enter"], // 这里保持 Enter，在显示时通过 convertKeysForOS 转换
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
  {
    key: "screenshot",
    name: "screenshot",
    desc: "screenshotDesc",
    keys: isMac.value ? ["⌘", "Shift", "A"] : ["Ctrl", "Shift", "A"],
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
  {
    key: "showHideWindow",
    name: "showHideWindow",
    desc: "showHideWindowDesc",
    keys: isMac.value ? ["⌘", "W"] : ["Ctrl", "W"],
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
  {
    key: "zoomWindow",
    name: "zoomWindow",
    desc: "zoomWindowDesc",
    keys: isMac.value ? ["⌘", "+"] : ["Ctrl", "+"],
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
  {
    key: "shrinkWindow",
    name: "shrinkWindow",
    desc: "shrinkWindowDesc",
    keys: isMac.value ? ["⌘", "-"] : ["Ctrl", "-"],
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
  {
    key: "resetZoom",
    name: "resetZoom",
    desc: "resetZoomDesc",
    keys: isMac.value ? ["⌘", "0"] : ["Ctrl", "0"],
    displayValue: "",
    conflict: false,
    conflictMsg: "",
    showConflictTip: false,
  },
];

const windowShortcuts = ref(getDefaultShortcuts());

// 3. 在 onMounted 时根据系统重新初始化快捷键
onMounted(async () => {
  try {
    const systemInfo = await ipcRenderer.invoke("get-system-info");
    isMac.value = systemInfo.osName === "macOS";
    // 重新初始化快捷键
    windowShortcuts.value = getDefaultShortcuts();
    // 初始化快捷键显示值
    initShortcutDisplayValues();
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
});

// 格式化快捷键显示
const formatShortcutDisplay = (keys) => {
  if (!keys || keys.length === 0) return "";
  const convertedKeys = convertKeysForOS(keys);
  return convertedKeys.join(" + ");
};

// 计算文本宽度
const calculateTextWidth = (
  text,
  fontSize = "12px",
  fontFamily = '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", monospace'
) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = `500 ${fontSize} ${fontFamily}`;
  return context.measureText(text).width;
};

// 初始化快捷键显示值
const initShortcutDisplayValues = () => {
  windowShortcuts.value.forEach((shortcut) => {
    if (shortcut.key !== "sendMessage") {
      // 有快捷键时显示快捷键，没有时显示"点击设置"
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "点击设置";
      }
    }
  });
};

// 切换发送消息下拉菜单
const toggleSendMessageDropdown = () => {
  showSendMessageDropdown.value = !showSendMessageDropdown.value;
};

// 获取发送消息显示文本
const getSendMessageDisplayText = () => {
  const option = sendMessageOptions.value.find(
    (opt) => opt.value === selectedSendMethod.value
  );
  return option ? option.label : isMac.value ? "↵" : "Enter";
};

// 选择发送方式
const selectSendMethod = (method) => {
  selectedSendMethod.value = method;
  showSendMessageDropdown.value = false;

  // 更新对应的快捷键配置
  const sendMessageShortcut = windowShortcuts.value.find(
    (s) => s.key === "sendMessage"
  );
  if (sendMessageShortcut) {
    const option = sendMessageOptions.value.find((opt) => opt.value === method);
    if (option) {
      sendMessageShortcut.keys = option.keys;
      sendMessageShortcut.displayValue = formatShortcutDisplay(option.keys);
    }
  }
};

// 编辑快捷键
const editShortcut = (shortcut) => {
  editingShortcut.value = shortcut;
  // 清空显示值，让占位符显示"请按下键位"
  shortcut.displayValue = "";
  currentPressedKeys.value.clear();
  shortcut.conflict = false;
  shortcut.conflictMsg = "";
  shortcut.showConflictTip = false;
  // 清除之前的定时器
  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

  // 聚焦到输入框
  setTimeout(() => {
    const input = document.querySelector(".shortcut-input.editing");
    if (input) {
      input.focus();
    }
  }, 50);
};

// 当前按下的键位状态
const currentPressedKeys = ref(new Set());
const keyPressTimer = ref(null);
const isProcessingConflictCheck = ref(false);

// 处理按键输入
const handleKeyDown = (event, shortcut) => {
  // 只有在编辑模式下才处理按键
  if (editingShortcut.value !== shortcut) return;

  event.preventDefault();
  event.stopPropagation();

  const keys = [];

  // 检测修饰键 - 分别检测每个修饰键
  if (event.ctrlKey) {
    const ctrlKey = isMac.value ? "Control" : "Ctrl";
    keys.push(ctrlKey);
    currentPressedKeys.value.add(ctrlKey);
  }
  if (event.metaKey) {
    const metaKey = isMac.value ? "⌘" : "Win";
    keys.push(metaKey);
    currentPressedKeys.value.add(metaKey);
  }
  if (event.altKey) {
    const altKey = isMac.value ? "⌥" : "Alt";
    keys.push(altKey);
    currentPressedKeys.value.add(altKey);
  }
  if (event.shiftKey) {
    const shiftKey = isMac.value ? "Shift" : "Shift";
    keys.push(shiftKey);
    currentPressedKeys.value.add(shiftKey);
  }

  // 检测主键
  const key = event.key;
  if (key !== "Control" && key !== "Alt" && key !== "Shift" && key !== "Meta") {
    let displayKey = key;

    // 特殊键映射
    switch (key) {
      case "Enter":
        displayKey = isMac.value ? "↵" : "Enter";
        break;
      case " ":
        displayKey = "Space";
        break;
      case "ArrowUp":
        displayKey = "↑";
        break;
      case "ArrowDown":
        displayKey = "↓";
        break;
      case "ArrowLeft":
        displayKey = "←";
        break;
      case "ArrowRight":
        displayKey = "→";
        break;
      case "Escape":
        // ESC键取消编辑
        editingShortcut.value = null;
        currentPressedKeys.value.clear();
        if (keyPressTimer.value) {
          clearTimeout(keyPressTimer.value);
        }
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);

        // 让输入框失去焦点
        const input = document.querySelector(".shortcut-input.editing");
        if (input) {
          input.blur();
        }
        return;
      default:
        displayKey = key.toUpperCase();
    }

    keys.push(displayKey);
    currentPressedKeys.value.add(displayKey);
  }

  // 实时显示当前已按下的所有键
  shortcut.displayValue = keys.join(" + ");

  // 判断是否包含功能键（修饰键）
  const hasFunctionKey = keys.some(
    (key) =>
      key === "⌘" ||
      key === "Ctrl" ||
      key === "⌥" ||
      key === "Alt" ||
      key === "⇧" ||
      key === "Shift"
  );

  // 检查键位数量限制 - 只有在不包含功能键时才立即校验
  if (!hasFunctionKey) {
    if (keys.length > 3) {
      // 超过3个键位，立即回显上次设置的快捷键并失去焦点
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "";
      }

      // 先获取输入框引用，再清除编辑状态
      const input = document.querySelector(".shortcut-input.editing");

      // 立即失去焦点
      editingShortcut.value = null;
      currentPressedKeys.value.clear();
      if (keyPressTimer.value) {
        clearTimeout(keyPressTimer.value);
      }

      // 让输入框失去焦点
      if (input) {
        input.blur();
      }
      return;
    }

    if (keys.length < 2) {
      // 少于2个键位，立即回显上次设置的快捷键并失去焦点
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "";
      }

      // 先获取输入框引用，再清除编辑状态
      const input = document.querySelector(".shortcut-input.editing");

      // 立即失去焦点
      editingShortcut.value = null;
      currentPressedKeys.value.clear();
      if (keyPressTimer.value) {
        clearTimeout(keyPressTimer.value);
      }

      // 让输入框失去焦点
      if (input) {
        input.blur();
      }
      return;
    }
  }

  // 只有在有完整的快捷键组合时才显示，避免显示不完整的组合
  // const hasMainKey = keys.some(
  //   (key) => !["⌘", "Control", "Ctrl", "⌥", "Alt", "Shift", "Win"].includes(key)
  // );
  //
  // if (hasMainKey && keys.length >= 2) {
  //   shortcut.displayValue = keys.join(" + ");
  // } else if (keys.length === 1 && hasMainKey) {
  //   shortcut.displayValue = keys.join(" + ");
  // } else {
  //   shortcut.displayValue = "请按下键位";
  // }

  // 清除之前的定时器
  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

  // 设置定时器，在用户停止按键后保存快捷键
  keyPressTimer.value = setTimeout(async () => {
    if (keys.length >= 2 && keys.length <= 3) {
      // 转换为标准格式用于冲突检测
      const keysForConflictCheck = keys.map((k) => {
        switch (k) {
          case "⌘":
            return "Cmd";
          case "Control":
            return "Ctrl";
          case "⌥":
            return "Alt";
          case "Shift":
            return "Shift";
          case "↵":
            return "Enter";
          default:
            return k;
        }
      });

      try {
        const conflictResult = await checkHotkeyConflict(
          shortcut,
          keysForConflictCheck
        );

        console.log("快捷键检测结果:", conflictResult, keysForConflictCheck);
        if (
          conflictResult.hasConflict ||
          (conflictResult.error &&
            conflictResult.error.includes("Invalid key combination"))
        ) {
          shortcut.displayValue = "请按下键位";
          shortcut.keys = [];
          shortcut.conflict = true;
          shortcut.conflictMsg = conflictResult.error || "快捷键冲突";
          setTimeout(() => {}, 2000);
          return;
        } else {
          shortcut.conflict = false;
          shortcut.conflictMsg = "";
        }

        // 无冲突，更新内部键值
        shortcut.keys = keysForConflictCheck;
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);

        // 保存成功，退出编辑模式并失去焦点
        editingShortcut.value = null;
        currentPressedKeys.value.clear();

        // 让输入框失去焦点
        const input = document.querySelector(".shortcut-input.editing");
        if (input) {
          input.blur();
        }
      } catch (error) {
        console.error("快捷键检测出错:", error);
        // 出错时恢复原值
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = "";
        }
        // 退出编辑模式
        editingShortcut.value = null;
        currentPressedKeys.value.clear();
        const input = document.querySelector(".shortcut-input.editing");
        if (input) {
          input.blur();
        }
      }
    }
  }, 200); // 200ms后自动保存
};

// 处理按键释放
const handleKeyUp = (event, shortcut) => {
  if (editingShortcut.value !== shortcut) return;

  // 从当前按下的键位中移除释放的键
  const key = event.key;
  let displayKey = key;

  switch (key) {
    case "Control":
      currentPressedKeys.value.delete(isMac.value ? "Control" : "Ctrl");
      break;
    case "Meta":
      currentPressedKeys.value.delete(isMac.value ? "⌘" : "Win");
      break;
    case "Alt":
      currentPressedKeys.value.delete(isMac.value ? "⌥" : "Alt");
      break;
    case "Shift":
      currentPressedKeys.value.delete(isMac.value ? "Shift" : "Shift");
      break;
    case "Enter":
      displayKey = isMac.value ? "↵" : "Enter";
      currentPressedKeys.value.delete(displayKey);
      break;
    case " ":
      currentPressedKeys.value.delete("Space");
      break;
    default:
      currentPressedKeys.value.delete(key.toUpperCase());
  }

  // 松手即检测：如果所有键都松开，立即失焦并检测
  if (
    currentPressedKeys.value.size === 0 &&
    editingShortcut.value === shortcut
  ) {
    // 立即退出编辑模式并失去焦点
    editingShortcut.value = null;
    const input = document.querySelector(".shortcut-input.editing");
    if (input) {
      input.blur();
    }
    // 解析当前显示的组合
    const currentKeys = shortcut.displayValue
      .split(" + ")
      .filter((k) => k.trim());
    const isValidShortcut = currentKeys.length >= 2 && currentKeys.length <= 3;
    if (isValidShortcut) {
      // 转换为标准格式用于冲突检测
      const keysForConflictCheck = currentKeys.map((k) => {
        switch (k) {
          case "⌘":
            return "Cmd";
          case "Control":
            return "Ctrl";
          case "⌥":
            return "Alt";
          case "Shift":
            return "Shift";
          case "↵":
            return "Enter";
          default:
            return k;
        }
      });
      // 检测快捷键冲突（包括内部和系统级）
      checkHotkeyConflict(shortcut, keysForConflictCheck).then(
        (conflictResult) => {
          console.log("快捷键检测结果:", conflictResult, keysForConflictCheck);
          if (
            conflictResult.hasConflict ||
            (conflictResult.error &&
              conflictResult.error.includes("Invalid key combination"))
          ) {
            shortcut.displayValue = "请按下键位";
            shortcut.keys = [];
            shortcut.conflict = true;
            shortcut.conflictMsg = conflictResult.error || "快捷键冲突";
            setTimeout(() => {}, 2000);
          } else {
            // 快捷键有效且无冲突，保存设置
            shortcut.keys = keysForConflictCheck;
            shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
            shortcut.conflict = false;
            shortcut.conflictMsg = "";
          }
          if (keyPressTimer.value) {
            clearTimeout(keyPressTimer.value);
          }
        }
      );
    } else {
      // 快捷键无效，恢复原值
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "";
      }
      if (keyPressTimer.value) {
        clearTimeout(keyPressTimer.value);
      }
    }
  }
};

// 检测应用内部快捷键冲突
const checkInternalConflict = (currentShortcut, keys) => {
  const keysString = normalizeKeys(keys).join("+");
  // 检查是否与其他快捷键冲突
  for (const shortcut of windowShortcuts.value) {
    if (
      shortcut.key !== currentShortcut.key &&
      shortcut.keys &&
      shortcut.keys.length > 0
    ) {
      const existingKeysString = normalizeKeys(shortcut.keys).join("+");
      if (existingKeysString === keysString) {
        return {
          hasConflict: true,
          conflictWith: shortcut.name,
          error: `与"${getI18nPath(shortcut.name)}"冲突`,
        };
      }
    }
  }
  return { hasConflict: false };
};

// 带超时的系统级检测
const checkSystemConflictWithTimeout = async (keys, timeout = 3000) => {
  return new Promise(async (resolve) => {
    const timeoutId = setTimeout(() => {
      resolve({ hasConflict: false, error: "检测超时" });
    }, timeout);

    try {
      const result = await ipcRenderer.invoke("check-hotkey-conflict", keys);
      clearTimeout(timeoutId);
      resolve(result);
    } catch (error) {
      clearTimeout(timeoutId);
      resolve({ hasConflict: false, error: error.message });
    }
  });
};

// 检测快捷键冲突（包括内部和系统级）
const checkHotkeyConflict = async (currentShortcut, keys) => {
  try {
    // 首先检测应用内部冲突
    const internalResult = checkInternalConflict(currentShortcut, keys);
    if (internalResult.hasConflict) {
      return internalResult;
    }

    // 然后检测系统级冲突（带超时）
    const systemResult = await checkSystemConflictWithTimeout(keys, 2000);
    return systemResult;
  } catch (error) {
    console.error("检测快捷键冲突失败:", error);
    return { hasConflict: false, error: error.message };
  }
};

// 处理输入框失焦
const handleInputBlur = async (shortcut) => {
  if (editingShortcut.value === shortcut) {
    // 立即清除按键状态和编辑状态
    editingShortcut.value = null;
    currentPressedKeys.value.clear();

    // 如果当前显示的是不完整的快捷键组合，先恢复原值
    if (
      shortcut.displayValue &&
      !shortcut.displayValue.includes("检测") &&
      !shortcut.displayValue.includes("冲突") &&
      shortcut.displayValue !== "请按下键位"
    ) {
      // 检查是否是有效的快捷键组合
      const currentKeys = shortcut.displayValue
        .split(" + ")
        .filter((k) => k.trim());
      const hasMainKey = currentKeys.some(
        (key) =>
          !["⌘", "Control", "Ctrl", "⌥", "Alt", "Shift", "Win"].includes(key)
      );

      // 如果没有主键，说明是不完整的组合，恢复原值
      if (!hasMainKey) {
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = "点击设置";
        }
        return;
      }
    }

    // 清除定时器
    if (keyPressTimer.value) {
      clearTimeout(keyPressTimer.value);
    }

    // 校验当前显示的快捷键是否有效
    const currentKeys = shortcut.displayValue
      .split(" + ")
      .filter((k) => k.trim());
    const isValidShortcut = currentKeys.length >= 2 && currentKeys.length <= 3;

    // 判断是否包含功能键
    const hasFunctionKey = currentKeys.some(
      (key) =>
        key === "⌘" ||
        key === "Ctrl" ||
        key === "⌥" ||
        key === "Alt" ||
        key === "⇧" ||
        key === "Shift"
    );

    if (shortcut.displayValue && shortcut.displayValue !== "请按下键位") {
      if (isValidShortcut) {
        // 转换为标准格式用于冲突检测
        const keysForConflictCheck = currentKeys.map((k) => {
          switch (k) {
            case "⌘":
              return "Cmd";
            case "Control":
              return "Ctrl";
            case "⌥":
              return "Alt";
            case "Shift":
              return "Shift";
            case "↵":
              return "Enter";
            default:
              return k;
          }
        });

        // 检测快捷键冲突（包括内部和系统级）
        shortcut.displayValue = "检测冲突中...";

        try {
          const conflictResult = await checkHotkeyConflict(
            shortcut,
            keysForConflictCheck
          );

          console.log("快捷键检测结果:", conflictResult, keysForConflictCheck);
          if (
            conflictResult.hasConflict ||
            (conflictResult.error &&
              conflictResult.error.includes("Invalid key combination"))
          ) {
            shortcut.displayValue = "请按下键位";
            shortcut.keys = [];
            shortcut.conflict = true;
            shortcut.conflictMsg = conflictResult.error || "快捷键冲突";
            setTimeout(() => {}, 2000);
            return;
          }

          // 快捷键有效且无冲突，保存设置
          shortcut.keys = keysForConflictCheck;
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } catch (error) {
          console.error("快捷键检测出错:", error);
          // 出错时恢复原值
          if (shortcut.keys && shortcut.keys.length > 0) {
            shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
          } else {
            shortcut.displayValue = "点击设置";
          }
        }
      } else {
        // 快捷键无效，恢复原值
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = "点击设置";
        }
      }
    } else {
      // 没有输入内容，恢复原值
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "点击设置";
      }
    }
  }
};

// 清除快捷键
const clearShortcut = (shortcut) => {
  shortcut.displayValue = "点击设置";
  shortcut.keys = [];
  // 确保退出编辑状态，但不自动聚焦
  if (editingShortcut.value === shortcut) {
    editingShortcut.value = null;
    currentPressedKeys.value.clear();
    if (keyPressTimer.value) {
      clearTimeout(keyPressTimer.value);
    }
  }
  // 清除后不自动进入编辑模式
};

// 重置所有编辑状态（调试用）
const resetAllStates = () => {
  editingShortcut.value = null;
  currentPressedKeys.value.clear();
  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

  // 重置所有快捷键的显示值
  windowShortcuts.value.forEach((shortcut) => {
    if (shortcut.key !== "sendMessage") {
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "";
      }
    }
  });
};

// 恢复默认设置
const resetToDefault = () => {
  // 重置所有快捷键到默认值
  windowShortcuts.value.forEach((shortcut) => {
    if (defaultShortcuts[shortcut.key]) {
      shortcut.keys = [...defaultShortcuts[shortcut.key]];
      shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
    }
    // 清除所有冲突状态
    shortcut.conflict = false;
    shortcut.conflictMsg = "";
    shortcut.showConflictTip = false;
  });

  // 重置发送消息方式
  selectedSendMethod.value = "enter";
  const sendMessageShortcut = windowShortcuts.value.find(
    (s) => s.key === "sendMessage"
  );
  if (sendMessageShortcut) {
    sendMessageShortcut.keys = ["Enter"];
    sendMessageShortcut.displayValue = formatShortcutDisplay(
      sendMessageShortcut.keys
    );
  }

  // 清除编辑状态
  editingShortcut.value = null;
  currentPressedKeys.value.clear();
  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }
};

// 在开发环境下暴露重置函数到全局，方便调试
if (process.env.NODE_ENV === "development") {
  window.resetShortcutStates = resetAllStates;
}

// 点击外部关闭下拉菜单
document.addEventListener("click", (e) => {
  if (!e.target.closest(".send-message-selector")) {
    showSendMessageDropdown.value = false;
  }
});
</script>

<style scoped lang="less">
.tab-content {
  padding: 20px;
  background: #f5f5f5;
  overflow-y: auto;
  overflow-x: visible; // 允许水平方向超出，但不显示滚动条
}

.shortcut-section {
  margin-bottom: 30px;

  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #333;
    margin-bottom: 16px;
    padding-left: 4px;
  }

  .shortcut-group {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    overflow: visible;

    .shortcut-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 20px;
      position: relative;
      transition: all 0.2s;
      overflow: visible;

      &::after {
        content: "";
        position: absolute;
        bottom: 0;
        left: 20px;
        right: 20px;
        height: 1px;
        background-color: #f0f0f0;
      }

      &:last-child::after {
        display: none;
      }

      .shortcut-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;

        .shortcut-name {
          font-size: 14px;
          font-weight: 500;
          color: #333;
        }

        .shortcut-desc {
          font-size: 12px;
          color: #999;
          line-height: 1.4;
        }
      }

      .shortcut-input-container {
        display: flex;
        align-items: center;
        gap: 8px;
        overflow: visible; // 允许子元素超出边界

        // 发送消息选择器样式
        .send-message-selector {
          position: relative;
          .selector-display {
            width: auto; // 改为auto，更好的自适应
            // min-width: 80px; // 设置最小宽度
            height: 26px;
            padding: 0 12px;
            border: 1px solid #ddd;
            border-radius: 6px;
            background: #fff;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: flex-start; // 改为左对齐，避免内容被挤压
            gap: 8px; // 添加间距
            font-size: 12px;
            color: #666;
            transition: all 0.2s;
            white-space: nowrap; // 防止文字换行

            &:hover {
              border-color: #409eff;
            }

            &.active {
              border-color: #409eff;
              box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
            }

            .custom-dropdown-icon {
              display: flex;
              align-items: center;
              justify-content: center;
              color: #666;
              transition: transform 0.2s;
              flex-shrink: 0; // 防止图标被压缩
              img {
                width: 16px;
                height: 16px;
                display: block;
              }
            }
          }

          .dropdown-menu {
            min-width: 80px;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: #fff;
            border: 1px solid #ddd;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            margin-top: 4px;
            overflow: hidden;

            .dropdown-item {
              padding: 8px 12px;
              cursor: pointer;
              display: flex;
              align-items: center;
              justify-content: space-between;
              transition: all 0.2s;
              font-size: 12px;

              &:hover {
                background: #f5f5f5;
              }

              &.selected {
                background: #409eff;
                color: #fff;
              }

              .option-text {
                flex: 1;
                color: #333;
              }

              .option-shortcut {
                color: #999;
                font-family:
                  "SF Mono", "Monaco", "Inconsolata", "Roboto Mono", monospace;
                font-size: 11px;
              }

              &.selected .option-text {
                color: #fff;
              }

              &.selected .option-shortcut {
                color: #fff;
              }
            }
          }
        }

        // 普通输入框包装器样式
        .shortcut-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          overflow: visible; // 允许子元素超出边界

          .shortcut-input {
            width: auto; // 自适应内容宽度
            min-width: 80px; // 最小宽度（容纳"点击设置"）
            max-width: none; // 移除最大宽度限制，让内容完全显示
            height: 28px;
            padding: 0 22px 0 8px; // 右侧留出空间给清除图标
            border: 1px solid #ddd;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 500;
            text-align: center;
            color: #000;
            background: #fff;
            font-family:
              "SF Mono", "Monaco", "Inconsolata", "Roboto Mono", monospace;
            cursor: pointer;
            transition: all 0.2s;
            box-sizing: border-box; // 确保pa

            &:focus {
              outline: none;
              border-color: #409eff;
              background: #fff;
              box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
            }

            &.editing {
              animation: none !important;
              padding: 0 12px !important; // 编辑状态时移除右侧预留空间
            }

            &.no-clear-padding {
              padding: 0 12px !important; // 显示"点击设置"时移除右侧预留空间
            }

            &.conflict {
              border-color: #ff4d4f;
              background: #fff2f0;
              color: #ff4d4f;
              box-shadow: 0 0 0 2px rgba(255, 77, 79, 0.1);
            }

            &.checking {
              border-color: #faad14;
              background: #fffbe6;
              color: #faad14;
              box-shadow: 0 0 0 2px rgba(250, 173, 20, 0.1);
            }

            &::placeholder {
              color: #999;
            }
          }

          .shortcut-conflict-icon {
            // position: absolute;
            // left: 8px;
            // top: 50%;
            // transform: translateY(-50%);
            // width: 16px;
            // height: 16px;
            // display: flex;
            // align-items: center;
            // justify-content: center;
            // cursor: pointer;
            // transition: all 0.2s;

            // &:hover {
            //   opacity: 0.8;
            //   transform: translateY(-50%) scale(1.1);
            // }

            svg {
              width: 16px;
              height: 16px;
            }
          }

          // .shortcut-conflict-tip {
          //   position: absolute;
          //   right: 0;
          //   top: 36px;
          //   background: #fff2f0;
          //   color: #ff4d4f;
          //   border: 1px solid #ff4d4f;
          //   border-radius: 4px;
          //   padding: 4px 10px;
          //   font-size: 12px;
          //   z-index: 99999;
          //   white-space: nowrap;
          //   box-shadow: 0 2px 8px rgba(255, 77, 79, 0.08);
          //   width: fit-content;
          //   word-break: break-all;
          // }

          .clear-icon {
            position: absolute;
            right: 8px;
            top: 50%;
            transform: translateY(-50%);
            width: 16px;
            height: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s;

            &:hover {
              opacity: 0.8;
              transform: translateY(-50%) scale(1.1);
            }

            svg {
              width: 12px;
              height: 12px;
            }
          }
        }

        @keyframes pulse {
          0% {
            box-shadow: 0 0 0 2px rgba(82, 196, 26, 0.1);
          }
          50% {
            box-shadow: 0 0 0 4px rgba(82, 196, 26, 0.2);
          }
          100% {
            box-shadow: 0 0 0 2px rgba(82, 196, 26, 0.1);
          }
        }
      }
    }
  }

  // 恢复默认设置按钮样式
  .reset-button-container {
    display: flex;
    justify-content: flex-end;
    // margin-top: 20px;
    padding: 12px 20px;

    .reset-button {
      padding: 6px 16px;
      background: #f0f0f0;
      color: #000;
      border: none;
      border-radius: 4px;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: #e8e8e8;
        border-color: #bbb;
        color: #333;
      }

      &:active {
        background: #ddd;
        transform: translateY(1px);
      }
    }
  }
}
</style>
