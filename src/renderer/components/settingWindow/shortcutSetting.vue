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
                 <img src="@/assets/images/cletct.png" alt="">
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
            <input
              v-else
              v-model="shortcut.displayValue"
              @click="editShortcut(shortcut)"
              @keydown="handleKeyDown($event, shortcut)"
              @blur="handleInputBlur(shortcut)"
              class="shortcut-input"
              :class="{ editing: editingShortcut === shortcut }"
              :placeholder="
                editingShortcut === shortcut
                  ? '按下快捷键...'
                  : formatShortcutDisplay(shortcut.keys)
              "
              :readonly="editingShortcut !== shortcut"
            />
          </div>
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

// 获取系统信息
onMounted(async () => {
  try {
    const systemInfo = await ipcRenderer.invoke("get-system-info");
    isMac.value = systemInfo.osName === "macOS";

    // 初始化快捷键显示值
    initShortcutDisplayValues();
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
});

// 根据操作系统转换快捷键
const convertKeysForOS = (keys) => {
  if (isMac.value) {
    return keys.map((key) => {
      switch (key) {
        case "Ctrl":
          return "⌘";
        case "Alt":
          return "⌥";
        case "Shift":
          return "⇧";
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
          return "Ctrl";
        case "⌥":
          return "Alt";
        case "⇧":
          return "Shift";
        case "↵":
          return "Enter";
        default:
          return key;
      }
    });
  }
};

// 格式化快捷键显示
const formatShortcutDisplay = (keys) => {
  if (!keys || keys.length === 0) return "";
  const convertedKeys = convertKeysForOS(keys);
  return convertedKeys.join(" + ");
};

// 窗口相关快捷键
const windowShortcuts = ref([
  {
    key: "sendMessage",
    name: "sendMessage",
    desc: "sendMessageDesc",
    keys: ["Enter"],
    displayValue: "",
  },
  {
    key: "screenshot",
    name: "screenshot",
    desc: "screenshotDesc",
    keys: ["Ctrl","shift","A"],
    displayValue: "",
  },
  {
    key: "showHideWindow",
    name: "showHideWindow",
    desc: "showHideWindowDesc",
    keys: ["Ctrl", "W"],
    displayValue: "",
  },
  {
    key: "zoomWindow",
    name: "zoomWindow",
    desc: "zoomWindowDesc",
    keys: ["Ctrl", "+"],
    displayValue: "",
  },
  {
    key: "shrinkWindow",
    name: "shrinkWindow",
    desc: "shrinkWindowDesc",
    keys: ["Ctrl", "-"],
    displayValue: "",
  },
  {
    key: "resetZoom",
    name: "resetZoom",
    desc: "resetZoomDesc",
    keys: ["Ctrl", "0"],
    displayValue: "",
  },
]);

// 初始化快捷键显示值
const initShortcutDisplayValues = () => {
  windowShortcuts.value.forEach((shortcut) => {
    if (shortcut.key !== "sendMessage") {
      shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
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
  shortcut.displayValue = "";
  // 聚焦到输入框
  setTimeout(() => {
    const input = document.querySelector(".shortcut-input.editing");
    if (input) {
      input.focus();
    }
  }, 50);
};

// 处理按键输入
const handleKeyDown = (event, shortcut) => {
  // 只有在编辑模式下才处理按键
  if (editingShortcut.value !== shortcut) return;

  event.preventDefault();
  event.stopPropagation();

  const keys = [];

  // 检测修饰键
  if (event.ctrlKey || event.metaKey) {
    keys.push(isMac.value ? "⌘" : "Ctrl");
  }
  if (event.altKey) {
    keys.push(isMac.value ? "⌥" : "Alt");
  }
  if (event.shiftKey) {
    keys.push(isMac.value ? "⇧" : "Shift");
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
        shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
        return;
      default:
        displayKey = key.toUpperCase();
    }

    keys.push(displayKey);
  }

  if (keys.length > 0) {
    shortcut.displayValue = keys.join(" + ");

    // 更新内部键值（用于保存）
    shortcut.keys = keys.map((k) => {
      switch (k) {
        case "⌘":
          return "Ctrl";
        case "⌥":
          return "Alt";
        case "⇧":
          return "Shift";
        case "↵":
          return "Enter";
        default:
          return k;
      }
    });

    // 设置快捷键后自动退出编辑模式
    setTimeout(() => {
      editingShortcut.value = null;
    }, 500);
  }
};

// 处理输入框失焦
const handleInputBlur = (shortcut) => {
  if (editingShortcut.value === shortcut) {
    editingShortcut.value = null;

    // 如果没有设置快捷键，恢复原值
    if (!shortcut.displayValue) {
      shortcut.displayValue = formatShortcutDisplay(shortcut.keys);
    }
  }
};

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
    background: #f7f7f7;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    overflow: hidden;

    .shortcut-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      position: relative;
      transition: all 0.2s;

      &::after {
        content: "";
        position: absolute;
        bottom: 0;
        left: 20px;
        right: 20px;
        height: 1px;
        background-color: #c8c8c8;
      }

      &:last-child::after {
        display: none;
      }

      &:hover {
        background: #f8f8f8;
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

        // 发送消息选择器样式
        .send-message-selector {
          position: relative;

          .selector-display {
            width: 70px;
            height: 32px;
            padding: 0 12px;
            border: 1px solid #ddd;
            border-radius: 6px;
            background: #fff;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 12px;
            color: #666;
            transition: all 0.2s;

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
              width: 12px;
              height: 12px;
              color: #666;
              transition: transform 0.2s;
              margin-left: 8px;
              img {
                width: 24px;
                height: 24px;
                display: block;
              }
            }
          }

          .dropdown-menu {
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

        // 普通输入框样式
        .shortcut-input {
            width: 70px;
          height: 32px;
          padding: 0 12px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 500;
          text-align: center;
          color: #666;
          background: #fff;
          font-family:
            "SF Mono", "Monaco", "Inconsolata", "Roboto Mono", monospace;
          cursor: pointer;
          transition: all 0.2s;

          &:focus {
            outline: none;
            border-color: #409eff;
            background: #fff;
            box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
          }

          &.editing {
            border-color: #52c41a;
            background: #f6ffed;
            box-shadow: 0 0 0 2px rgba(82, 196, 26, 0.1);
            animation: pulse 1.5s infinite;
          }

          &::placeholder {
            color: #999;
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
}
</style>
