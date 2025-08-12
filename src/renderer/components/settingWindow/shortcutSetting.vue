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
                @click="
                  isReadOnlyShortcut(shortcut) ? null : editShortcut(shortcut)
                "
                @keydown="
                  isReadOnlyShortcut(shortcut)
                    ? null
                    : handleKeyDown($event, shortcut)
                "
                @keyup="
                  isReadOnlyShortcut(shortcut)
                    ? null
                    : handleKeyUp($event, shortcut)
                "
                @blur="
                  isReadOnlyShortcut(shortcut)
                    ? null
                    : handleInputBlur(shortcut)
                "
                :class="[
                  'shortcut-input',
                  {
                    editing: editingShortcut === shortcut,
                    'no-clear-padding':
                      shortcut.displayValue === getClickToSetText(),
                    'readonly-shortcut': isReadOnlyShortcut(shortcut),
                  },
                ]"
                :placeholder="
                  editingShortcut === shortcut ? getI18nPath('pressKeys') : ''
                "
                :readonly="
                  editingShortcut !== shortcut || isReadOnlyShortcut(shortcut)
                "
                :size="
                  Math.max(
                    8,
                    (shortcut.displayValue || getClickToSetText()).length
                  )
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
                  white-space: wrap;
                  box-shadow: 0 2px 8px rgba(255, 77, 79, 0.08);
                "
              >
                {{ getI18nPath("shortcutConflict") }}
              </div>
              <!-- 有快捷键时显示清除按钮，但只读快捷键不显示 -->
              <div
                v-if="
                  shortcut.displayValue &&
                  shortcut.displayValue !== getClickToSetText() &&
                  editingShortcut !== shortcut &&
                  !isReadOnlyShortcut(shortcut)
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
            {{ getI18nPath("restoreDefaults") }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import useI18nPath from "@/hook/useI18n";
import { setState, getState } from "@/store";
import { useAppShortcuts } from "@/composables/useAppShortcuts";

const { getI18nPath } = useI18nPath("message.renderer.views.SetupWindow");
const ipcRenderer = window.electron.ipcRenderer;
const { reloadShortcuts } = useAppShortcuts();

const isMac = ref(true);
const editingShortcut = ref(null);
const showSendMessageDropdown = ref(false);
const selectedSendMethod = ref("enter");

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
    label: getI18nPath("buttonSend"),
    keys: [],
  },
]);

// 优化 convertKeysForOS，Command/Control 显示更直观
const convertKeysForOS = (keys) => {
  if (isMac.value) {
    return keys.map((key) => {
      switch (key) {
        case "CommandOrControl":
          return "⌘";
        case "Ctrl":
        case "Control":
          return "Control";
        case "Cmd":
          return "⌘";
        case "Alt":
          return "⌥";
        case "Shift":
          return "Shift";
        case "Enter":
          return "↵";
        case "Plus":
          return "+";
        case "Minus":
          return "-";
        default:
          return key;
      }
    });
  } else {
    return keys.map((key) => {
      switch (key) {
        case "CommandOrControl":
          return "Ctrl";
        case "⌘":
        case "Cmd":
          return "Win";
        case "Control":
          return "Ctrl";
        case "⌥":
          return "Alt";
        case "Shift":
          return "Shift";
        case "↵":
          return "Enter";
        case "Plus":
          return "+";
        case "Minus":
          return "-";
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

// 获取默认快捷键配置
const getDefaultShortcuts = () => [
  {
    key: "sendMessage",
    name: "sendMessage",
    desc: "sendMessageDesc",
    keys: ["Enter"],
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

const windowShortcuts = ref([]);

// 保存快捷键配置到本地
const saveShortcutsToLocal = async () => {
  try {
    const shortcutsConfig = {
      shortcuts: {},
    };

    // 提取所有快捷键配置
    windowShortcuts.value.forEach((shortcut) => {
      shortcutsConfig.shortcuts[shortcut.key] = {
        keys: shortcut.keys ? [...shortcut.keys] : [],
        conflict: shortcut.conflict || false,
        conflictMsg: shortcut.conflictMsg || "",
      };
    });

    // 使用同步方式保存配置
    await window.electron.ipcRenderer.invoke(
      "update-state-sync",
      shortcutsConfig,
      "getDefaultShortcuts"
    );

    // 重新加载应用内快捷键（异步执行）
    reloadShortcuts()
      .then(() => {
        // 验证是否成功加载
        setTimeout(async () => {
          const shortcuts =
            await window.electron.ipcRenderer.invoke("get-app-shortcuts");
        }, 1000);
      })
      .catch((error) => {
        console.error("reloadShortcuts 失败:", error);
      });
  } catch (error) {
    console.error("❌ 保存快捷键配置失败:", error);
  }
};

// 同步发送方式到editor组件
const syncSendMethodToEditor = async (method) => {
  try {
    let editorSendType = 1; // 默认Enter发送

    switch (method) {
      case "button_only":
        editorSendType = 0;
        break;
      case "enter":
        editorSendType = 1;
        break;
      case "ctrl_enter":
        editorSendType = 2;
        break;
    }

    // 保存到editor的配置中
    setState(editorSendType, "editorSendType");
  } catch (error) {
    console.error("同步发送方式到editor失败:", error);
  }
};

// 从editor配置加载发送方式
const loadSendMethodFromEditor = async () => {
  try {
    const editorSendType = await getState("editorSendType");
    if (editorSendType !== undefined) {
      let method = "enter"; // 默认

      switch (editorSendType) {
        case 0:
          method = "button_only";
          break;
        case 1:
          method = "enter";
          break;
        case 2:
          method = "ctrl_enter";
          break;
      }

      // 如果当前选择的方式与editor不同，则同步
      if (selectedSendMethod.value !== method) {
        selectedSendMethod.value = method;

        // 更新快捷键配置
        const sendMessageShortcut = windowShortcuts.value.find(
          (s) => s.key === "sendMessage"
        );
        if (sendMessageShortcut) {
          const option = sendMessageOptions.value.find(
            (opt) => opt.value === method
          );
          if (option) {
            sendMessageShortcut.keys = option.keys;
            sendMessageShortcut.displayValue = formatShortcutDisplay(
              option.keys
            );
            sendMessageShortcut.conflict = false;
            sendMessageShortcut.conflictMsg = "";
            sendMessageShortcut.showConflictTip = false;
          }
        }

        // 保存配置
        saveShortcutsToLocal();
      }
    }
  } catch (error) {
    console.error("从editor加载发送方式失败:", error);
  }
};

// 从本地加载快捷键配置
const loadShortcutsFromLocal = async () => {
  try {
    const localConfig = await getState("getDefaultShortcuts");

    if (localConfig && localConfig.shortcuts) {
      const shortcuts = localConfig.shortcuts;

      // 基于本地配置创建快捷键数组
      const loadedShortcuts = [];

      // 定义快捷键的顺序和基本信息
      const shortcutOrder = [
        { key: "sendMessage", name: "sendMessage", desc: "sendMessageDesc" },
        { key: "screenshot", name: "screenshot", desc: "screenshotDesc" },
        {
          key: "showHideWindow",
          name: "showHideWindow",
          desc: "showHideWindowDesc",
        },
        { key: "zoomWindow", name: "zoomWindow", desc: "zoomWindowDesc" },
        { key: "shrinkWindow", name: "shrinkWindow", desc: "shrinkWindowDesc" },
        { key: "resetZoom", name: "resetZoom", desc: "resetZoomDesc" },
      ];

      // 遍历快捷键顺序，从本地配置中获取数据
      shortcutOrder.forEach((shortcutInfo) => {
        const localShortcut = shortcuts[shortcutInfo.key];
        const shortcut = {
          key: shortcutInfo.key,
          name: shortcutInfo.name,
          desc: shortcutInfo.desc,
          keys:
            localShortcut && localShortcut.keys ? [...localShortcut.keys] : [],
          displayValue: "",
          conflict: localShortcut ? localShortcut.conflict || false : false,
          conflictMsg: localShortcut ? localShortcut.conflictMsg || "" : "",
          showConflictTip: false,
        };

        // 设置显示值
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else if (shortcut.key !== "sendMessage") {
          shortcut.displayValue = getClickToSetText();
        }

        loadedShortcuts.push(shortcut);
      });

      // 更新发送消息的选择状态
      const sendMessageConfig = shortcuts.sendMessage;
      if (sendMessageConfig && sendMessageConfig.keys) {
        const keys = sendMessageConfig.keys;
        if (keys.length === 1 && keys[0] === "Enter") {
          selectedSendMethod.value = "enter";
        } else if (
          keys.length === 2 &&
          (keys.includes("⌘") || keys.includes("Ctrl")) &&
          keys.includes("Enter")
        ) {
          selectedSendMethod.value = "ctrl_enter";
        } else if (keys.length === 0) {
          selectedSendMethod.value = "button_only";
        }
      }

      windowShortcuts.value = loadedShortcuts;
      // console.log("快捷键配置已从本地加载并应用:", windowShortcuts.value);
      return true;
    } else {
      console.log("未找到本地快捷键配置，将使用默认配置");
      return false;
    }
  } catch (error) {
    console.error("加载本地快捷键配置失败:", error);
    return false;
  }
};

// 格式化快捷键显示
const formatShortcutDisplay = (keys) => {
  if (!keys || keys.length === 0) return "";
  const convertedKeys = convertKeysForOS(keys);
  return convertedKeys.join(" + ");
};

// 初始化快捷键显示值
const initShortcutDisplayValues = () => {
  windowShortcuts.value.forEach((shortcut) => {
    if (shortcut.key !== "sendMessage") {
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = getClickToSetText();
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
const selectSendMethod = async (method) => {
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
      // 清除冲突状态
      sendMessageShortcut.conflict = false;
      sendMessageShortcut.conflictMsg = "";
      sendMessageShortcut.showConflictTip = false;
    }
  }

  // 保存到本地配置
  await saveShortcutsToLocal();

  // 同步到editor组件
  syncSendMethodToEditor(method);
};

// 编辑快捷键
const editShortcut = (shortcut) => {
  editingShortcut.value = shortcut;
  shortcut.displayValue = "";
  currentPressedKeys.value.clear();

  // 清除冲突状态，准备重新检测
  shortcut.conflict = false;
  shortcut.conflictMsg = "";
  shortcut.showConflictTip = false;

  // 立即保存清除冲突状态后的配置
  saveShortcutsToLocal();

  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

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

// 处理按键输入
const handleKeyDown = (event, shortcut) => {
  if (editingShortcut.value !== shortcut) return;

  event.preventDefault();
  event.stopPropagation();

  const keys = [];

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
    const shiftKey = "Shift";
    keys.push(shiftKey);
    currentPressedKeys.value.add(shiftKey);
  }

  const key = event.key;
  if (key !== "Control" && key !== "Alt" && key !== "Shift" && key !== "Meta") {
    let displayKey = key;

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
        editingShortcut.value = null;
        currentPressedKeys.value.clear();
        if (keyPressTimer.value) {
          clearTimeout(keyPressTimer.value);
        }
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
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

  shortcut.displayValue = keys.join(" + ");

  const hasFunctionKey = keys.some(
    (key) =>
      key === "⌘" ||
      key === "Ctrl" ||
      key === "⌥" ||
      key === "Alt" ||
      key === "⇧" ||
      key === "Shift"
  );

  if (!hasFunctionKey) {
    if (keys.length > 3 || keys.length < 2) {
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = "";
      }

      const input = document.querySelector(".shortcut-input.editing");
      editingShortcut.value = null;
      currentPressedKeys.value.clear();
      if (keyPressTimer.value) {
        clearTimeout(keyPressTimer.value);
      }
      if (input) {
        input.blur();
      }
      return;
    }
  }

  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

  keyPressTimer.value = setTimeout(async () => {
    if (keys.length >= 2 && keys.length <= 3) {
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
        if (
          conflictResult.hasConflict ||
          (conflictResult.error &&
            conflictResult.error.includes("Invalid key combination"))
        ) {
          shortcut.displayValue = getI18nPath("pressKeys");
          shortcut.keys = [];
          shortcut.conflict = true;
          shortcut.conflictMsg =
            conflictResult.error || getI18nPath("shortcutConflict");
          // 保存冲突状态到本地
          saveShortcutsToLocal();
          return;
        } else {
          shortcut.conflict = false;
          shortcut.conflictMsg = "";
        }

        shortcut.keys = keysForConflictCheck;
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);

        editingShortcut.value = null;
        currentPressedKeys.value.clear();

        const input = document.querySelector(".shortcut-input.editing");
        if (input) {
          input.blur();
        }

        // 保存成功设置的快捷键到本地
        saveShortcutsToLocal();
      } catch (error) {
        console.error("快捷键检测出错:", error);
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = "";
        }
        editingShortcut.value = null;
        currentPressedKeys.value.clear();
        const input = document.querySelector(".shortcut-input.editing");
        if (input) {
          input.blur();
        }
      }
    }
  }, 200);
};

// 处理按键释放
const handleKeyUp = (event, shortcut) => {
  if (editingShortcut.value !== shortcut) return;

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
      currentPressedKeys.value.delete("Shift");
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

  if (
    currentPressedKeys.value.size === 0 &&
    editingShortcut.value === shortcut
  ) {
    editingShortcut.value = null;
    const input = document.querySelector(".shortcut-input.editing");
    if (input) {
      input.blur();
    }

    const currentKeys = shortcut.displayValue
      .split(" + ")
      .filter((k) => k.trim());
    const isValidShortcut = currentKeys.length >= 2 && currentKeys.length <= 3;

    if (isValidShortcut) {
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

      checkHotkeyConflict(shortcut, keysForConflictCheck).then(
        (conflictResult) => {
          if (
            conflictResult.hasConflict ||
            (conflictResult.error &&
              conflictResult.error.includes("Invalid key combination"))
          ) {
            shortcut.displayValue = getI18nPath("pressKeys");
            shortcut.keys = [];
            shortcut.conflict = true;
            shortcut.conflictMsg =
              conflictResult.error || getI18nPath("shortcutConflict");
            // 保存冲突状态到本地
            saveShortcutsToLocal();
          } else {
            shortcut.keys = keysForConflictCheck;
            shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
            shortcut.conflict = false;
            shortcut.conflictMsg = "";
            saveShortcutsToLocal();
          }
          if (keyPressTimer.value) {
            clearTimeout(keyPressTimer.value);
          }
        }
      );
    } else {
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
          error: getI18nPath("shortcutConflictWith").replace(
            "{name}",
            getI18nPath(shortcut.name)
          ),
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
    const internalResult = checkInternalConflict(currentShortcut, keys);
    if (internalResult.hasConflict) {
      return internalResult;
    }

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
    editingShortcut.value = null;
    currentPressedKeys.value.clear();

    if (
      shortcut.displayValue &&
      !shortcut.displayValue.includes("检测") &&
      !shortcut.displayValue.includes("冲突") &&
      shortcut.displayValue !== getPressKeysText()
    ) {
      const currentKeys = shortcut.displayValue
        .split(" + ")
        .filter((k) => k.trim());
      const hasMainKey = currentKeys.some(
        (key) =>
          !["⌘", "Control", "Ctrl", "⌥", "Alt", "Shift", "Win"].includes(key)
      );

      if (!hasMainKey) {
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = getClickToSetText();
        }
        return;
      }
    }

    if (keyPressTimer.value) {
      clearTimeout(keyPressTimer.value);
    }

    const currentKeys = shortcut.displayValue
      .split(" + ")
      .filter((k) => k.trim());
    const isValidShortcut = currentKeys.length >= 2 && currentKeys.length <= 3;

    if (shortcut.displayValue && shortcut.displayValue !== getPressKeysText()) {
      if (isValidShortcut) {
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

        shortcut.displayValue = getConflictDetectingText();

        try {
          const conflictResult = await checkHotkeyConflict(
            shortcut,
            keysForConflictCheck
          );

          if (
            conflictResult.hasConflict ||
            (conflictResult.error &&
              conflictResult.error.includes("Invalid key combination"))
          ) {
            shortcut.displayValue = getI18nPath("pressKeys");
            shortcut.keys = [];
            shortcut.conflict = true;
            shortcut.conflictMsg =
              conflictResult.error || getI18nPath("shortcutConflict");
            // 保存冲突状态到本地
            saveShortcutsToLocal();
            return;
          }

          shortcut.keys = keysForConflictCheck;
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
          shortcut.conflict = false;
          shortcut.conflictMsg = "";
          saveShortcutsToLocal();
        } catch (error) {
          console.error("快捷键检测出错:", error);
          if (shortcut.keys && shortcut.keys.length > 0) {
            shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
          } else {
            shortcut.displayValue = getClickToSetText();
          }
        }
      } else {
        if (shortcut.keys && shortcut.keys.length > 0) {
          shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        } else {
          shortcut.displayValue = getClickToSetText();
        }
      }
    } else {
      if (shortcut.keys && shortcut.keys.length > 0) {
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
      } else {
        shortcut.displayValue = getClickToSetText();
      }
    }
  }
};

// 清除快捷键
const clearShortcut = (shortcut) => {
  shortcut.displayValue = getClickToSetText();
  shortcut.keys = [];
  // 清除冲突状态
  shortcut.conflict = false;
  shortcut.conflictMsg = "";
  shortcut.showConflictTip = false;

  if (editingShortcut.value === shortcut) {
    editingShortcut.value = null;
    currentPressedKeys.value.clear();
    if (keyPressTimer.value) {
      clearTimeout(keyPressTimer.value);
    }
  }
  saveShortcutsToLocal();
};

// 判断是否为只读快捷键
const isReadOnlyShortcut = (shortcut) => {
  const readOnlyKeys = ["zoomWindow", "shrinkWindow", "resetZoom"];
  return readOnlyKeys.includes(shortcut.key);
};

// 获取getClickToSetText()的国际化文本
const getClickToSetText = () => {
  return getI18nPath("clickToSet");
};

// 获取getPressKeysText()的国际化文本
const getPressKeysText = () => {
  return getI18nPath("pressKeys");
};

// 获取"检测冲突中"的国际化文本
const getConflictDetectingText = () => {
  return getI18nPath("conflictDetecting");
};

// 重置到默认设置
const resetToDefault = () => {
  windowShortcuts.value = getDefaultShortcuts();
  selectedSendMethod.value = "enter";
  initShortcutDisplayValues();

  // 清除所有冲突状态
  windowShortcuts.value.forEach((shortcut) => {
    shortcut.conflict = false;
    shortcut.conflictMsg = "";
    shortcut.showConflictTip = false;
  });

  editingShortcut.value = null;
  currentPressedKeys.value.clear();
  if (keyPressTimer.value) {
    clearTimeout(keyPressTimer.value);
  }

  saveShortcutsToLocal();

  // 同步到editor
  syncSendMethodToEditor("enter");
};

// 定时器引用
const checkInterval = ref(null);

onMounted(async () => {
  try {
    showSendMessageDropdown.value = false
    const systemInfo = await ipcRenderer.invoke("get-system-info");
    isMac.value = systemInfo.osName === "macOS";

    const hasLocalConfig = await loadShortcutsFromLocal();

    if (!hasLocalConfig) {
      windowShortcuts.value = getDefaultShortcuts();
      initShortcutDisplayValues();
    }

    // 监听editor发送方式的变化
    loadSendMethodFromEditor();

    // 使用定时器定期检查editor配置变化
    let lastEditorSendType = null;
    const checkEditorConfigChange = async () => {
      try {
        const currentEditorSendType = await getState("editorSendType");
        if (
          currentEditorSendType !== lastEditorSendType &&
          currentEditorSendType !== undefined
        ) {
          lastEditorSendType = currentEditorSendType;
          await loadSendMethodFromEditor();
        }
      } catch (error) {
        console.error("检查editor配置变化失败:", error);
      }
    };

    // 每500ms检查一次配置变化
    checkInterval.value = setInterval(checkEditorConfigChange, 500);
  } catch (error) {
    console.error("获取系统信息失败:", error);
    windowShortcuts.value = getDefaultShortcuts();
    initShortcutDisplayValues();
  }
});

// 组件卸载时清除定时器
onBeforeUnmount(() => {
  if (checkInterval.value) {
    clearInterval(checkInterval.value);
    checkInterval.value = null;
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
          width: fit-content;

          .selector-display {
            width: 100%;
            min-width: 80px; // 确保有足够宽度显示英文文本
            height: 28px; // 与其他输入框保持一致
            padding: 0 30px 0 12px; // 右侧留出空间给下拉图标
            border: 1px solid #ddd;
            border-radius: 6px;
            background: #fff;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 12px;
            color: #000;
            transition: all 0.2s;
            white-space: nowrap;
            box-sizing: border-box;

            &:hover {
              border-color: #409eff;
            }

            &.active {
              border-color: #409eff;
              box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
            }

            span {
              flex: 1;
              text-align: left;
              overflow: hidden;
              text-overflow: ellipsis;
            }

            .custom-dropdown-icon {
              position: absolute;
              right: 8px;
              top: 50%;
              transform: translateY(-50%);
              display: flex;
              align-items: center;
              justify-content: center;
              color: #666;
              transition: transform 0.2s;


              img {
                width: 16px;
                height: 16px;
                display: block;
              }
            }
          }

          .dropdown-menu {
            min-width: 80px; // 增加最小宽度以适应英文文本
            // width: 100%;
            position: absolute;
            top: 100%;
            left: 0;
            background: #fff;
            border: 1px solid #ddd;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            margin-top: 4px;
            overflow: hidden;
            .dropdown-item {
              padding: 10px 12px;
              cursor: pointer;
              display: flex;
              align-items: center;
              justify-content: center; // 居中显示
              transition: all 0.2s;
              font-size: 12px;
              white-space: nowrap;

              &:hover {
                background: #f5f5f5;
              }

              &.selected {
                background: #409eff;
                color: #fff;
              }

              .option-text {
                color: #333;
                font-weight: 500;
                text-align: center;
                width: 100%;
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
            min-width: 80px; // 最小宽度（容纳getClickToSetText()）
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
              padding: 0 12px !important; // 显示getClickToSetText()时移除右侧预留空间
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

            &.readonly-shortcut {
              background: #f5f5f5;
              color: #999;
              cursor: not-allowed;
              border-color: #e8e8e8;
              padding: 0 12px !important; // 确保只读状态下文字居中
              text-align: center;

              &:hover {
                border-color: #e8e8e8;
                background: #f5f5f5;
              }

              &:focus {
                outline: none;
                border-color: #e8e8e8;
                background: #f5f5f5;
                box-shadow: none;
              }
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
