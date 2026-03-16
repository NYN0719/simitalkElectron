<template>
  <div class="tab-content">
    <!-- 版本信息卡片 -->
    <div class="version-card">
      <div class="version-info">
        <div class="version-title">{{ getI18nPath("versionTittle") }}</div>
        <div class="version-number">{{ versionName }}</div>
      </div>
      <div class="check-update-btn" @click="checkUpdates">
        {{ getI18nPath("checkUpdate") }}
      </div>
    </div>

    <!-- 系统信息卡片 -->
    <div class="version-card">
      <div class="system-item">
        <span class="version-title">{{
          getI18nPath("systeamVersionInfo")
        }}</span>
      </div>
      <div class="system-item" @click="dialogTableVisible = true">
        <span class="check-update-btn">{{
          getI18nPath("viewSysteamInfo")
        }}</span>
      </div>
    </div>

    <!-- 底部链接区域 -->
    <div class="footer-section">
      <div class="footer-links">
        <span class="footer-link" @click="openUserService">{{
          getI18nPath("serviceAgreement")
        }}</span>
        <span class="footer-separator">|</span>
        <span class="footer-link" @click="openPrivacyPolicy">
          {{ getI18nPath("privacyPolicy") }}</span
        >
        <span class="footer-separator">|</span>
        <span class="footer-link" @click="openQuestionDialog">{{
          getI18nPath("questionFeedback")
        }}</span>
      </div>

      <!-- 版权信息 -->
      <div class="copyright">
        <!-- <div class="company">{{ getI18nPath("commpany") }}</div> -->
        <div class="copyright-text">
          {{ getI18nPath("commpany") }}©️{{ getI18nPath("copyRight1") }} {{ getI18nPath("copyRight2") }}
        </div>
      </div>
    </div>
    <!-- 系统版本信息 -->
    <el-dialog
      v-model="dialogTableVisible"
      :title="getI18nPath('versionInfo')"
      width="470"
      :append-to-body="true"
      center
      @close="dialogTableVisible = false"
    >
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("deviceType") }}:
        </div>
        <div class="userSystemClass-msg">{{ systemInfo.osName }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath("chip") }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.chip }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath("cpu") }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.architecture }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("systeamVersion") }}:
        </div>
        <div class="userSystemClass-msg">{{ systemInfo.release }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("systeamLanguage") }}:
        </div>
        <div class="userSystemClass-msg">
          {{ systemInfo.language }}
        </div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("appVersion") }}:
        </div>
        <div class="userSystemClass-msg">V{{ versionName }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("networkInfo") }}:
        </div>
        <div class="userSystemClass-msg">{{ systemInfo.network[0].type }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">
          {{ getI18nPath("resolution") }}:
        </div>
        <div class="display-container">
          <div
            class="userSystemClass-msg"
            v-for="(item, index) in systemInfo.displays"
            :key="index"
            style="margin-bottom: 10px"
          >
            ({{ item.size.width }}x{{ item.size.height }}/{{
              item.label || getI18nPath("builtInDisplay")
            }})
          </div>
        </div>
      </div>
      <div @click="copyInfo" class="copySystemMsg">
        <div>{{ getI18nPath("copyVersion") }}</div>
      </div>
    </el-dialog>

    <!-- 问题反馈对话框 -->
    <el-dialog
      v-model="dialogQuestionVisible"
      :title="getI18nPath('questionFeedback')"
      width="470"
      center
      @close="handleCloseQuestionDialog"
      :append-to-body="true"
    >
      <div>
        <div class="question-title">
          {{ getI18nPath("questionDescription") }}:
        </div>
        <el-input
          v-model="question"
          type="textarea"
          :maxlength="500"
          show-word-limit
          :autosize="{ minRows: 4, maxRows: 6 }"
          :placeholder="getI18nPath('pleaseInputQuestionDescription')"
        />
      </div>
      <el-text class="tips" type="danger">
        *{{ getI18nPath("questionFeedbackTips") }}</el-text
      >
      <div class="question-btn">
        <el-button @click="dialogQuestionVisible = false">{{
          getI18nPath("cancel")
        }}</el-button>
        <el-button
          type="primary"
          @click="submitQuestion"
          :loading="questionFeedbackLoading"
          >{{ getI18nPath("submit") }}</el-button
        >
      </div>
    </el-dialog>
    <UpdateNotification></UpdateNotification>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { getState } from "@/store";
import { useAsyncData } from "@/api";
import { VERSION_BETA } from "@/constants/config";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath("message.renderer.components.aboutUsModel");
import { useI18n } from "vue-i18n";
import UpdateNotification from '@/components/UpdateNotification.vue'
const { locale } = useI18n();
import { createMessage } from "@/common/plugins/globalMessage";
import { useChatStore } from "@/store/pinia";
const { ipcRenderer } = window.electron;
const chatStore = useChatStore();

const version = ref("1.0.1");
const dialogTableVisible = ref(false); // 系统版本信息弹窗显示状态
const systemInfo = ref({}); //系统版本信息

// 问题反馈相关
const dialogQuestionVisible = ref(false);
const question = ref("");
const fileUrl = ref("");
const questionFeedbackLoading = ref(false);
const getObjInfo = async () => {
  try {
    systemInfo.value = await ipcRenderer.invoke("get-system-info");
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
};
// 复制版本信息
const copyInfo = () => {
  const info = `
${getI18nPath("deviceType")}: ${systemInfo.value.osName}
${getI18nPath("chip")}: ${systemInfo.value.chip}
${getI18nPath("cpu")}: ${systemInfo.value.architecture}
${getI18nPath("systeamVersion")}: ${systemInfo.value.release}
${getI18nPath("systeamLanguage")}: ${systemInfo.value.language}
${getI18nPath("appVersion")}: v${versionName.value}
${getI18nPath("networkInfo")}: ${systemInfo.value.network && systemInfo.value.network.length > 0 ? systemInfo.value.network[0].type : "无网络信息"}
${getI18nPath("resolution")}: ${systemInfo.value.displays.map((item) => `(${item.size.width}x${item.size.height}/${item.label || "内置显示屏"})`).join(", ")}
      `;

  // 使用 Clipboard API 复制信息
  navigator.clipboard
    .writeText(info)
    .then(() => {
      createMessage(getI18nPath("copySuccess"));
      // ElMessage.success("复制成功");
      // 可以在这里添加用户反馈，比如弹出提示
    })
    .catch((err) => {
      console.error("复制失败:", err);
    });
};
const versionName = ref('')
// 获取版本信息
const getVersion = async () => {
  try {
    const appVersion = await getState("appVersion");
    if(appVersion) {
      version.value = appVersion;
    }
    versionName.value= VERSION_BETA?VERSION_BETA:appVersion
  } catch (error) {
    console.log("获取版本信息失败:", error);
  }
};
// 服务协议
const openUserService = async () => {
  let groupValue = "";
  if (import.meta.env.VITE_APP_TYPE == "global") {
    groupValue =
      locale.value == "en_US"
        ? "simiworld_user_service_agreement_english"
        : "simiworld_user_service_agreement";
        console.log(groupValue)
  } else {
    groupValue =
      locale.value == "en_US"
        ? "simitalk_user_service_agreement_english"
        : "simitalk_user_service_agreement";
  }
  const config = await useAsyncData("getConfig", {
    group: groupValue,
  });
  await window.api.openExternal(config.content.data);
};

// 检查更新
const checkUpdates = () => {
  useAsyncData("upgradeVersion", {
    type: "pc",
    appVersion: version.value,
    language:
      locale.value == "en_US" ? "en" : locale.value == "zh_CN" ? "zh" : locale.value == "ru" ? "ru" : "tw",
  }).then((res) => {
    if (res.resultCode == 200) {
      if (!res.content.upgrade) {
        createMessage(getI18nPath("versionTips"));
        // ElMessage.success('当前已是最新版本')
        return;
      }
      chatStore.setVersionInfo({
        show: true,
        ...res.content,
      });
    } else {
      createMessage(res.resultMsg);
      // ElMessage.error(res.resultMsg)
    }
  });
};
// 隐私政策
const openPrivacyPolicy = async () => {
  let groupValue = "";
  if (import.meta.env.VITE_APP_TYPE == "global") {
    groupValue =
      locale.value == "en_US"
        ? "simiworld_user_privacy_policy_english"
        : "simiworld_user_privacy_policy";
  } else {
    groupValue =
      locale.value == "en_US"
        ? "simitalk_user_privacy_policy_english"
        : "simitalk_user_privacy_policy";
  }
  const config = await useAsyncData("getConfig", {
    group: groupValue,
  });
  await window.api.openExternal(config.content.data);
};

// 打开问题反馈对话框
const openQuestionDialog = () => {
  dialogQuestionVisible.value = true;
  question.value = "";
  getLogFileUrl();
};

// 获取日志文件URL
const getLogFileUrl = async () => {
  try {
    const res = await ipcRenderer.invoke("upload-log-file");
    fileUrl.value = res;
  } catch (error) {
    console.error("获取日志文件URL失败:", error);
  }
};

// 提交问题反馈
const submitQuestion = async () => {
  if (!question.value.trim()) {
    createMessage(getI18nPath('pleaseQuestion'));
    return;
  }

  questionFeedbackLoading.value = true;

  if (!fileUrl.value) {
    await getLogFileUrl();
  }

  // 在提交时过滤内容
  const filteredContent = question.value
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  try {
    const res = await useAsyncData("questionFeedback", {
      feedbackContent: filteredContent,
      fileUrl: fileUrl.value,
    });

    if (res.resultCode == 200) {
      createMessage(getI18nPath("questionFeedbackSuccess"));
      dialogQuestionVisible.value = false;
    } else {
      if (res?.resultCode == "E001") {
        createMessage(
          getI18nPath("questionFeedbackFailed") +
            getI18nPath("operationTooFrequent")
        );
      } else {
        createMessage(getI18nPath("questionFeedbackFailed"));
      }
    }
  } catch (error) {
    console.error("提交问题反馈失败:", error);
    createMessage("提交失败，请稍后重试");
  } finally {
    questionFeedbackLoading.value = false;
  }
};

// 关闭问题反馈对话框
const handleCloseQuestionDialog = () => {
  question.value = "";
  fileUrl.value = "";
  questionFeedbackLoading.value = false;
};

onMounted(() => {
  getVersion();
  getObjInfo();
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
  gap: 12px;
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
  width: 90%;
  margin: 0 auto;
  border-radius: 12px;
  cursor: pointer;
  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }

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
    color: #000;
    font-size: 14px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
    display: inline-block;
    text-align: center;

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
    text-align: center;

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
.userSystemClass {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  flex-wrap: wrap;
  .userSystemClass-title {
    flex: 0 0 100px; /* 固定宽度 */
    font-weight: bold; /* 加粗字体 */
  }

  .userSystemClass-msg {
    flex: 1; /* 占据剩余空间 */
    margin-left: 10px; /* 左边距 */
    overflow-wrap: break-word; /* 允许单词换行 */
  }
}
.copySystemMsg {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 20px;
  cursor: pointer;
  div {
    padding: 6px;
    background: #ccc;
    display: inline-block;
    border-radius: 4px;
  }
}

// 问题反馈对话框样式
.question-btn {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.question-title {
  margin-bottom: 10px;
  font-weight: 500;
  color: #333;
}

.tips {
  display: block;
  margin: 10px 0;
  line-height: 16px;
}

// 全局样式覆盖
:deep(.el-dialog__header) {
  padding-right: 0 !important;
}
</style>
