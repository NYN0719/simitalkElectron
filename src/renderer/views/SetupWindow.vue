<template>
  <div class="setup-window">
    <!-- 顶部工具栏 -->
    <div
      class="toolbar"
      :style="{ paddingLeft: isMac ? '80px' : '20px' }"
    ></div>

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
        <!-- 用户设置 -->
        <UserSetting
          v-if="activeTab === 'phoneNumber'"
          :userInfoObj="userInfoObj"
        />

        <!-- 通用设置 -->
        <GeneralSetting v-if="activeTab === 'general'" />

        <!-- 快捷键设置 -->
        <ShortcutSetting v-if="activeTab === 'shortcuts'" />

        <!-- 通知设置 -->
        <NoticeSetting v-if="activeTab === 'notice'" />

        <!-- 关于我们 -->
        <AboutSimi v-if="activeTab === 'aboutUs'" />
      </div>
    </div>
    <UpdateNotification></UpdateNotification>
  </div>
</template>

<script setup>
import { onMounted, ref, markRaw } from "vue";
import { getUserInfo } from "@/store";
import useI18nPath from "@/hook/useI18n";
import UpdateNotification from "@/components/UpdateNotification.vue";
import {
  Setting,
  Bell,
  User,
  Warning,
  Operation,
} from "@element-plus/icons-vue";

// 导入拆分的组件
import UserSetting from "@/components/settingWindow/userSetting.vue";
import GeneralSetting from "@/components/settingWindow/generalSetting.vue";
import NoticeSetting from "@/components/settingWindow/noticeSetting.vue";
import ShortcutSetting from "@/components/settingWindow/shortcutSetting.vue";
import AboutSimi from "@/components/settingWindow/aboutSimi.vue";
import { setState, getState } from "@/store";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const ipcRenderer = window.electron.ipcRenderer;

const userInfoObj = ref({});
const isMac = ref(true);
const activeTab = ref("phoneNumber");

// 定义标签页配置
const tabs = ref([
  {
    key: "phoneNumber",
    label: "phoneNumber",
    icon: markRaw(User),
  },
  {
    key: "general",
    label: "generalSettings",
    icon: markRaw(Setting),
  },
  {
    key: "shortcuts",
    label: "shortcuts",
    icon: markRaw(Operation),
  },
  {
    key: "notice",
    label: "notice",
    icon: markRaw(Bell),
  },
  {
    key: "aboutUs",
    label: "aboutUs",
    icon: markRaw(Warning),
  },
]);

onMounted(async () => {
  const userInfo = await getUserInfo();
  userInfoObj.value = userInfo;

  // 检测系统类型
  const systemInfo = await ipcRenderer.invoke("get-system-info");
  if (systemInfo.osName !== "macOS") {
    isMac.value = false;
  }
  const global = await getState();
  console.log(global,'11111')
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
  overflow: hidden;

  .toolbar {
    width: 110px;
    height: 40px;
    display: flex;
    align-items: center;
    -webkit-app-region: drag;
    background: #fff;
    justify-content: flex-start;
    // border-bottom: 1px solid #e6e6e6;
    z-index: 10;
    position: relative;

    // 伪类元素填充剩余宽度，透明且可拖拽
    &::after {
      content: "";
      position: absolute;
      top: 0;
      left: 100%; // 从toolbar右侧开始
      width: calc(100vw - 110px); // 剩余宽度
      height: 100%;
      background: transparent;
      -webkit-app-region: drag;
      pointer-events: auto;
    }
  }

  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;

    .sidebar {
      width: 170px;
      background: #fff;
      // border-right: 1px solid #e6e6e6;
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

    .content-area {
      flex: 1;
      background: #f5f5f5;
      overflow-y: auto;
      -webkit-app-region: no-drag;
    }
  }
}
</style>
