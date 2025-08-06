<template>
  <div class="tab-content">
    <!-- 版本信息卡片 -->
    <div class="version-card">
      <div class="version-info">
        <div class="version-title">版本信息</div>
        <div class="version-number">{{ version }}{{ CHILD_VERSION }}</div>
      </div>
      <div class="check-update-btn" @click="checkUpdate">检查更新</div>
    </div>

    <!-- 系统信息卡片 -->
    <div class="version-card">
      <div class="system-item" @click="showSystemInfo">
        <span class="version-title">系统版本信息</span>
      </div>
      <div class="system-item" @click="showVersionInfo">
        <span class="check-update-btn">查看版本信息</span>
      </div>
    </div>

    <!-- 底部链接区域 -->
    <div class="footer-section">
      <div class="footer-links">
        <span class="footer-link" @click="openServiceAgreement">服务协议</span>
        <span class="footer-separator">|</span>
        <span class="footer-link" @click="openPrivacyPolicy">隐私政策</span>
        <span class="footer-separator">|</span>
        <span class="footer-link" @click="openFeedback">问题反馈</span>
      </div>

      <!-- 版权信息 -->
      <div class="copyright">
        <div class="company">北京隋唐史信息科技有限公司版权所有</div>
        <div class="copyright-text">
          Copyright©2025私聊.com，All right ResReserved
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { getState } from "@/store";
import { ElMessage } from "element-plus";
import { CHILD_VERSION } from "@/constants/config";

const ipcRenderer = window.electronAPI || window.electron;

const version = ref("1.0.1");

// 获取版本信息
const getVersion = async () => {
  try {
    const appVersion = await getState("appVersion");
    if (appVersion) {
      version.value = appVersion;
    }
  } catch (error) {
    console.log("获取版本信息失败:", error);
  }
};

// 检查更新
const checkUpdate = () => {
  ElMessage.info("正在检查更新...");
  // 这里可以添加检查更新的逻辑
  if (ipcRenderer) {
    ipcRenderer.send("check-for-updates");
  }
};

// 显示系统信息
const showSystemInfo = () => {
  ElMessage.info("显示系统版本信息");
  if (ipcRenderer) {
    ipcRenderer.send("show-system-info");
  }
};

// 显示版本信息
const showVersionInfo = () => {
  ElMessage.info("查看版本信息");
  if (ipcRenderer) {
    ipcRenderer.send("show-version-info");
  }
};

// 打开服务协议
const openServiceAgreement = () => {
  if (ipcRenderer) {
    ipcRenderer.send("open-external-url", "https://www.simitalk.com/agreement");
  }
};

// 打开隐私政策
const openPrivacyPolicy = () => {
  if (ipcRenderer) {
    ipcRenderer.send("open-external-url", "https://www.simitalk.com/privacy");
  }
};

// 打开问题反馈
const openFeedback = () => {
  if (ipcRenderer) {
    ipcRenderer.send("open-external-url", "https://www.simitalk.com/feedback");
  }
};

onMounted(() => {
  getVersion();
});
</script>

<style scoped lang="less">
.tab-content {
  padding: 20px;
  display: flex;
  flex-direction: column;
  height: 92%;
  background: #f5f5f5;
  overflow: hidden;
}

// 版本信息卡片
.version-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  background: #fff;
  border-radius: 12px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  .version-info {
    flex: 1;

    .version-title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
      margin-bottom: 8px;
    }

    .version-number {
      font-size: 14px;
      color: #999;
    }
  }

  .check-update-btn {
    padding: 8px 16px;
    background: #f0f0f0;
    color: #666;
    font-size: 14px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
    border: none;

    &:hover {
      background: #e8e8e8;
    }
  }
}

// 系统信息卡片
.system-card {
  background: #fff;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;

  .system-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px;
    cursor: pointer;
    transition: all 0.2s;
    border-bottom: 1px solid #f0f0f0;

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: #f8f8f8;
    }

    .system-label {
      font-size: 16px;
      color: #333;
      font-weight: 500;
    }

    &::after {
      content: "";
      width: 8px;
      height: 8px;
      border-right: 2px solid #ccc;
      border-bottom: 2px solid #ccc;
      transform: rotate(-45deg);
      margin-left: auto;
    }
  }
}


// 底部区域
.footer-section {
  margin-top: auto;
  // padding-top: 40px;
  // margin-bottom: 30px;

  .footer-links {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-bottom: 20px;
    gap: 8px;

    .footer-link {
      font-size: 14px;
      color: #576b95;
      cursor: pointer;
      transition: all 0.2s;
      text-decoration: none;

      &:hover {
        color: #1890ff;
      }
    }

    .footer-separator {
      font-size: 14px;
      color: #ccc;
      margin: 0 4px;
    }
  }

  .copyright {
    text-align: center;
    color: #999;
    font-size: 12px;
    line-height: 1.6;

    .company {
      margin-bottom: 4px;
      font-weight: 400;
    }

    .copyright-text {
      opacity: 0.8;
    }
  }
}
</style>
