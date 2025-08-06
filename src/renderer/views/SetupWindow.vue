<template>
  <div class="setup-window">
    <!-- 顶部工具栏 -->
    <div class="toolbar" :style="{ paddingLeft: isMac ? '80px' : '20px' }">
      <!-- <div class="toolbar-left">
        <span class="window-title">{{ getI18nPath("set") }}</span>
      </div> -->
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <!-- 左侧导航栏 -->
      <div class="sidebar">
        <div class="nav-menu">
          <div
            v-for="tab in tabs"
            :key="tab.key"
            class="nav-item"
            :class="{ active: activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            <el-icon class="nav-icon">
              <component :is="tab.icon" />
            </el-icon>
            <span class="nav-text">{{ getI18nPath(tab.label) }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <div class="content-area">
        <!-- 通用设置 -->
        <div v-if="activeTab === 'general'" class="tab-content">
          <!-- <div class="content-header">
            <h3>{{ getI18nPath("generalSettings") }}</h3>
            <p>{{ getI18nPath("generalSettingsDesc") }}</p>
          </div> -->
          <div class="user-card">
            <!-- <img :src="userInfoObj.userHeadUrl" class="user-avatar" /> -->
            <AvatarImage
              :src="userInfoObj.userHeadUrl"
              :name="`user-${userInfoObj.id}`"
              class="user-avatar"
            />
            <div class="user-info">
              <div class="user-name">{{ userInfoObj.userNick }}</div>
              <div class="user-id">
                CID: {{ userInfoObj.userName }}
                <el-icon
                  @click="copyOrderNumber(userInfoObj.userName)"
                  class="copy-icon"
                >
                  <CopyDocument />
                </el-icon>
              </div>
            </div>
            <div class="sidebar-footer">
              <el-button class="logout-btn" @click="logout">
                {{ getI18nPath("logout") }}
              </el-button>
            </div>
          </div>
          <div class="setting-group">
            <!-- <div class="group-title">{{ getI18nPath("tipsVoice") }}</div> -->
            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("newMsgVoice")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("newMsgVoiceDesc")
                }}</span>
              </div>
              <el-switch
                v-model="notificationSound"
                @change="handleSoundChange"
                class="setting-control"
              />
            </div>
          </div>
        </div>

        <!-- 语言设置 -->
        <div v-if="activeTab === 'language'" class="tab-content">
          <!-- <div class="content-header">
            <h3>{{ getI18nPath("languageSettings") }}</h3>
            <p>{{ getI18nPath("languageSettingsDesc") }}</p>
          </div> -->

          <div class="setting-group">
            <!-- <div class="group-title">{{ getI18nPath("selectLang") }}</div> -->
            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("setAppViewLanguage")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("appLanguageDesc")
                }}</span>
              </div>
              <div class="setting-control">
                <LanguageSelect />
              </div>
            </div>
          </div>

          <div class="setting-group">
            <!-- <div class="group-title">
              {{ getI18nPath("translateTargetLanguage") }}
            </div> -->
            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("setTranslateTargetLanguage")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("translateLanguageDesc")
                }}</span>
              </div>
              <div class="setting-control">
                <TranslateLanguageSelect
                  @change="handleTranslateLanguageChange"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 快捷键设置 -->
        <!-- <div v-if="activeTab === 'shortcuts'" class="tab-content">
          <div class="content-header">
            <h3>{{ getI18nPath("shortcutSettings") }}</h3>
            <p>{{ getI18nPath("shortcutSettingsDesc") }}</p>
          </div>

          <div class="setting-group">
            <div class="group-title">{{ getI18nPath("windowOperations") }}</div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("minimizeWindow")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("minimizeWindowDesc")
                }}</span>
              </div>
              <div class="setting-control">
                <el-button size="small" @click="minimizeWindow">
                  {{ getI18nPath("minimize") }}
                </el-button>
              </div>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("hideWindow")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("hideWindowDesc")
                }}</span>
              </div>
              <div class="setting-control">
                <el-button size="small" @click="hideWindow">
                  {{ getI18nPath("hide") }}
                </el-button>
              </div>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-label">{{
                  getI18nPath("showWindow")
                }}</span>
                <span class="setting-desc">{{
                  getI18nPath("showWindowDesc")
                }}</span>
              </div>
              <div class="setting-control">
                <el-button size="small" @click="showWindow">
                  {{ getI18nPath("show") }}
                </el-button>
              </div>
            </div>
          </div>

          <div class="setting-group">
            <div class="group-title">
              {{ getI18nPath("keyboardShortcuts") }}
            </div>

            <div class="shortcut-list">
              <div
                class="shortcut-item"
                v-for="shortcut in shortcuts"
                :key="shortcut.key"
              >
                <div class="shortcut-info">
                  <span class="shortcut-name">{{
                    getI18nPath(shortcut.name)
                  }}</span>
                  <span class="shortcut-desc">{{
                    getI18nPath(shortcut.desc)
                  }}</span>
                </div>
                <div class="shortcut-keys">
                  <span
                    v-for="key in shortcut.keys"
                    :key="key"
                    class="key-badge"
                  >
                    {{ key }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div> -->
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, markRaw } from "vue";
import { getState, setState, getUserInfo } from "@/store";
import { ElMessage, ElMessageBox } from "element-plus";
import { logoutFunction } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
import LanguageSelect from "@/components/LanguageSelect.vue";
import TranslateLanguageSelect from "@/components/TranslateLanguageSelect.vue";
import useI18nPath from "@/hook/useI18n";
import { createMessage } from "@/common/plugins/globalMessage";
import {
  CopyDocument,
  Setting,
  ChatDotRound,
  Operation,
  SwitchButton,
} from "@element-plus/icons-vue";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const chatStore = useChatStore();
const ipcRenderer = window.electron.ipcRenderer;
import AvatarImage from "@/components/AvatarImage.vue";
const notificationSound = ref(false);
const userInfoObj = ref({});
const isMac = ref(true);
const activeTab = ref("general");

// 定义标签页配置
const tabs = ref([
  {
    key: "general",
    label: "generalSettings",
    icon: markRaw(Setting),
  },
  {
    key: "language",
    label: "languageSettings",
    icon: markRaw(ChatDotRound),
  },
  //   {
  //     key: "shortcuts",
  //     label: "shortcutSettings",
  //     icon: markRaw(Operation),
  //   },
]);

// 退出登录
const logout = () => {
  ElMessageBox.confirm(getI18nPath("logoutTips"), getI18nPath("tips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    type: "warning",
  })
    .then(() => {
      // 通过 IPC 通知主进程执行退出登录
      ipcRenderer.send("logout-from-settings");
      // 关闭设置窗口
      window.close();
    })
    .catch((e) => {
      console.log(e);
    });
};

// 处理声音开关
const handleSoundChange = async (value) => {
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.notificationSound = value ? 0 : 1;
  setState(newGlobal, "state");
};

// 获取声音设置
const getSoundSetting = async () => {
  const sound = await getState("state");
  // 0 代表开启声音，1 代表关闭声音
  notificationSound.value = sound.notificationSound == 0 ? true : false;
};

const handleTranslateLanguageChange = () => {
  chatStore.clearTableMsgTranslateStatus();
};

function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    createMessage(getI18nPath("copySuccess"));
  });
}

// 快捷键列表
const shortcuts = ref([
  {
    key: "newChat",
    name: "newChatShortcut",
    desc: "newChatShortcutDesc",
    keys: ["Ctrl", "N"],
  },
  {
    key: "search",
    name: "searchShortcut",
    desc: "searchShortcutDesc",
    keys: ["Ctrl", "F"],
  },
  {
    key: "settings",
    name: "settingsShortcut",
    desc: "settingsShortcutDesc",
    keys: ["Ctrl", ","],
  },
  {
    key: "minimize",
    name: "minimizeShortcut",
    desc: "minimizeShortcutDesc",
    keys: ["Ctrl", "M"],
  },
  {
    key: "hide",
    name: "hideShortcut",
    desc: "hideShortcutDesc",
    keys: ["Ctrl", "H"],
  },
]);

// 窗口操作方法
const minimizeWindow = () => {
  ipcRenderer.send("minimize-window");
  ElMessage.success(getI18nPath("windowMinimized"));
};

const hideWindow = () => {
  // 显示确认对话框
  ElMessageBox.confirm(getI18nPath("hideWindowConfirm"), getI18nPath("tips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    type: "warning",
  })
    .then(() => {
      ipcRenderer.send("hide-window");
      ElMessage.success(getI18nPath("windowHidden"));
    })
    .catch(() => {
      // 用户取消了隐藏操作
    });
};

const showWindow = () => {
  ipcRenderer.send("show-window");
  ElMessage.success(getI18nPath("windowShown"));
};

onMounted(async () => {
  getSoundSetting();
  const userInfo = await getUserInfo();
  userInfoObj.value = userInfo;

  // 检测系统类型
  const systemInfo = await ipcRenderer.invoke("get-system-info");
  if (systemInfo.osName !== "macOS") {
    isMac.value = false;
  }
});
</script>

<style scoped lang="less">
.setup-window {
  width: 100vw;
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;

  .toolbar {
    height: 40px;
    display: flex;
    align-items: center;
    -webkit-app-region: drag;
    background: #fff;
    justify-content: flex-start;
    border-bottom: 1px solid #e6e6e6;
    z-index: 10;

    .toolbar-left {
      display: flex;
      align-items: center;

      .window-title {
        font-size: 16px;
        font-weight: 500;
        color: #333;
        -webkit-app-region: no-drag;
      }
    }
  }
  .user-card {
    padding: 20px;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    align-items: center;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 20px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: all 0.2s;
    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
    .user-avatar {
      width: 48px;
      height: 48px;
      border-radius: 8px;
      margin-right: 12px;
    }

    .user-info {
      flex: 1;
      min-width: 0;
      .user-name {
        font-size: 16px;
        font-weight: 500;
        color: #333;
        margin-bottom: 8px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .user-id {
        font-size: 12px;
        color: #999;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;

        .copy-icon {
          font-size: 14px;
          cursor: pointer;
          opacity: 0.6;
          transition: all 0.2s;
          flex-shrink: 0;

          &:hover {
            opacity: 1;
            color: #1890ff;
          }
        }
      }
    }
  }
  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;

    .sidebar {
      width: 140px;
      background: #fff;
      border-right: 1px solid #e6e6e6;
      display: flex;
      flex-direction: column;
      -webkit-app-region: no-drag;
      padding: 0 10px;
      .nav-menu {
        flex: 1;
        padding: 8px 0;

        .nav-item {
          display: flex;
          align-items: center;
          padding: 12px 15px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;

          &:hover {
            background: #eaeaea;
            border-radius: 6px;
          }

          &.active {
            background: #e4e4e4;
            border-radius: 6px;
            // color: #1890ff;

            // &::before {
            //   content: "";
            //   position: absolute;
            //   left: 0;
            //   top: 0;
            //   bottom: 0;
            //   width: 3px;
            //   background: #1890ff;
            // }
          }

          .nav-icon {
            font-size: 18px;
            margin-right: 12px;
            width: 18px;
            height: 18px;
          }

          .nav-text {
            font-size: 14px;
            font-weight: 400;
          }
        }
      }
    }
    .sidebar-footer {
      // padding: 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      .logout-btn {
        width: 100%;
        justify-content: center;
        font-size: 12px;
        background: #efefef;
        border-radius: 4px;
        border: none;
        color: #000;
      }
    }

    .content-area {
      flex: 1;
      background: #f5f5f5;
      overflow-y: auto;
      -webkit-app-region: no-drag;

      .tab-content {
        padding: 20px;
        // max-width: 800px;

        .content-header {
          margin-bottom: 20px;

          h3 {
            font-size: 20px;
            font-weight: 600;
            color: #333;
            margin: 0 0 8px 0;
          }

          p {
            font-size: 14px;
            color: #666;
            margin: 0;
            line-height: 1.5;
          }
        }

        .setting-group {
          margin-bottom: 20px;

          .group-title {
            font-size: 16px;
            font-weight: 500;
            color: #333;
            margin-bottom: 12px;
            padding-left: 4px;
          }

          .setting-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 20px;
            background: #fff;
            border-radius: 12px;
            margin-bottom: 12px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            transition: all 0.2s;

            &:hover {
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
            }

            &:last-child {
              margin-bottom: 0;
            }

            .setting-info {
              flex: 1;
              margin-right: 16px;

              .setting-label {
                display: block;
                font-size: 14px;
                font-weight: 500;
                color: #333;
                margin-bottom: 4px;
              }

              .setting-desc {
                display: block;
                font-size: 12px;
                color: #999;
                line-height: 1.4;
              }
            }

            .setting-control {
              flex-shrink: 0;
            }
          }

          .account-info-card {
            display: flex;
            align-items: center;
            padding: 20px;
            background: #fff;
            border-radius: 12px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            transition: all 0.2s;

            &:hover {
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
            }

            .account-avatar {
              width: 64px;
              height: 64px;
              border-radius: 12px;
              margin-right: 16px;
            }

            .account-details {
              flex: 1;

              .account-name {
                font-size: 18px;
                font-weight: 500;
                color: #333;
                margin-bottom: 8px;
              }

              .account-id {
                font-size: 14px;
                color: #666;
                display: flex;
                align-items: center;
                gap: 8px;
              }
            }
          }

          .shortcut-list {
            .shortcut-item {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 20px;
              background: #fff;
              border-radius: 12px;
              margin-bottom: 12px;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
              transition: all 0.2s;

              &:hover {
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
              }

              &:last-child {
                margin-bottom: 0;
              }

              .shortcut-info {
                flex: 1;

                .shortcut-name {
                  display: block;
                  font-size: 16px;
                  font-weight: 500;
                  color: #333;
                  margin-bottom: 4px;
                }

                .shortcut-desc {
                  display: block;
                  font-size: 13px;
                  color: #999;
                  line-height: 1.4;
                }
              }

              .shortcut-keys {
                display: flex;
                align-items: center;
                gap: 6px;

                .key-badge {
                  display: inline-block;
                  padding: 6px 10px;
                  background: #f5f5f5;
                  border: 1px solid #d9d9d9;
                  border-radius: 6px;
                  font-size: 12px;
                  font-weight: 500;
                  color: #666;
                  min-width: 28px;
                  text-align: center;
                  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
                }
              }
            }
          }
        }
      }
    }
  }
}
</style>
