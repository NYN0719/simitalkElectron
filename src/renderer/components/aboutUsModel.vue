<!-- 添加好友 -->
<script setup>
import { onMounted, ref } from "vue";
import { getState } from "@/store";
const { ipcRenderer } = window.electron;
// import { ElMessage } from "element-plus";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import UpdateNotification from "./UpdateNotification.vue";
import { VERSION_BETA } from "@/constants/config";
import { createMessage } from "@/common/plugins/globalMessage";
const chatStore = useChatStore();
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useI18n } from 'vue-i18n';
const { locale } = useI18n();
const props = defineProps({
  aboutUsModelShow: {
    type: Boolean,
    default: false,
  },
});
const systemInfo = ref({});
const fileTypeImages = {
  0: new URL("@/assets/images/simitalk.png", import.meta.url).href,
  1: new URL("@/assets/images/icon.png", import.meta.url).href,
};
const iconPath = ref(
  import.meta.env.VITE_APP_TYPE == 'global'
    ? fileTypeImages[0]
    : fileTypeImages[1]
)
const getObjInfo = async () => {
  try {
    systemInfo.value = await ipcRenderer.invoke("get-system-info");
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
};
getObjInfo();
const version = ref("");
const versionName = ref('')
const getVersion = async () => {
  version.value = await getState("appVersion");
  versionName.value = VERSION_BETA?VERSION_BETA:version.value
};
getVersion();
const emit = defineEmits(["update:modelValue"]);
const cancelAddFriend = async () => {
  emit("update:aboutUsModelShow", false);
};


const openUserService = async () => {
  let groupValue = '';
  if(import.meta.env.VITE_APP_TYPE == 'global'){
    groupValue = locale.value == 'en-US' ? 'simiworld_user_service_agreement_english' : 'simiworld_user_service_agreement'
  }else{
    groupValue = locale.value == 'en-US' ? 'simitalk_user_service_agreement_english' : 'simitalk_user_service_agreement'
  }
  const config = await useAsyncData("getConfig",{
    group:groupValue
  });
  await window.api.openExternal(config.content.data);
};

const openPrivacyPolicy = async () => {
  let groupValue = '';
  if(import.meta.env.VITE_APP_TYPE == 'global'){
    groupValue = locale.value == 'en-US' ? 'simiworld_user_privacy_policy_english' : 'simiworld_user_privacy_policy'
  }else{
    groupValue = locale.value == 'en-US' ? 'simitalk_user_privacy_policy_english' : 'simitalk_user_privacy_policy'
  }
  const config = await useAsyncData("getConfig",{
    group:groupValue
  });
  await window.api.openExternal(config.content.data);
};
const dialogTableVisible = ref(false);
const systemVersionClcik = () => {
  dialogTableVisible.value = true;
};
const copyInfo = () => {
  const info = `
${getI18nPath('deviceType')}: ${systemInfo.value.osName}
${getI18nPath('chip')}: ${systemInfo.value.chip}
${getI18nPath('cpu')}: ${systemInfo.value.architecture}
${getI18nPath('systeamVersion')}: ${systemInfo.value.release}
${getI18nPath('systeamLanguage')}: ${systemInfo.value.language}
${getI18nPath('appVersion')}: v${versionName.value}
${getI18nPath('networkInfo')}: ${systemInfo.value.network && systemInfo.value.network.length > 0 ? systemInfo.value.network[0].type : "无网络信息"}
${getI18nPath('resolution')}: ${systemInfo.value.displays.map((item) => `(${item.size.width}x${item.size.height}/${item.label || "内置显示屏"})`).join(", ")}
      `;

  // 使用 Clipboard API 复制信息
  navigator.clipboard
    .writeText(info)
    .then(() => {
      createMessage(getI18nPath('copySuccess'));
      // ElMessage.success("复制成功");
      // 可以在这里添加用户反馈，比如弹出提示
    })
    .catch((err) => {
      console.error("复制失败:", err);
    });
};
const nodeEnvTitle = ref("");
const lastestCommit = ref('');
onMounted(async () => {
  if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
    nodeEnvTitle.value = `dev`;
  }
});
const openLog = () => {
  ipcRenderer.send("open-log-folder");
};
const checkUpdates = ()=>{
  useAsyncData('upgradeVersion',{
    type:'pc',
    appVersion:version.value,
    language:locale.value == 'en_US' ? 'en' : locale.value == 'zh_CN' ? 'zh' : locale.value == 'ru' ? 'ru' : 'tw'
  }).then(res=>{
    if(res.resultCode ==200){
      if(!res.content.upgrade){
        createMessage(getI18nPath('versionTips'))
        // ElMessage.success('当前已是最新版本')
        return
      }
      chatStore.setVersionInfo({
        show:true,
        ...res.content
      })
    }else{
      createMessage(res.resultMsg)
      // ElMessage.error(res.resultMsg)
    }
  })
}
const dialogQuestionVisible = ref(false);
const question = ref('');
const openQuestionDialog = () => {
  dialogQuestionVisible.value = true;
  question.value = '';
  getLogFileUrl();
}
const fileUrl = ref('');
const getLogFileUrl = async () => {
  const res = await ipcRenderer.invoke('upload-log-file');
  fileUrl.value = res;
}
const questionFeedbackLoading = ref(false);
const submitQuestion = async() => {
  questionFeedbackLoading.value = true;
  if(!fileUrl.value){
   await getLogFileUrl();
  }

  // 在提交时过滤内容
  const filteredContent = question.value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

  useAsyncData('questionFeedback',{
    feedbackContent: filteredContent,
    fileUrl: fileUrl.value
  }).then(res=>{
    if(res.resultCode ==200){
      createMessage(getI18nPath('questionFeedbackSuccess'))
      dialogQuestionVisible.value = false;
    }else{
      if(res?.resultCode == 'E001'){
      createMessage(getI18nPath('questionFeedbackFailed')+getI18nPath('operationTooFrequent'))
    }else{
      createMessage(getI18nPath('questionFeedbackFailed'))
    }
  }
  }).finally(()=>{
    questionFeedbackLoading.value = false;  
  })
}
const handleCloseQuestionDialog = () => {
  question.value = '';
  fileUrl.value = '';
  questionFeedbackLoading.value = false;
}
</script>
<template>
  <div>
    <!-- 搜索并添加好友弹窗 -->
    <el-dialog
      class="add-friend-dialog"
      style="border-radius: 10px; width: 470px"
      :model-value="aboutUsModelShow"
      :title="getI18nPath('aboutSimi')"
      @close="cancelAddFriend"
      center
      :append-to-body="true"
    >
      <div class="aboutUsclass">
        <div class="iconPhoto">
          <img :src="iconPath" alt="" />
        </div>
        <div class="versionMsg">
          <p class="versionMsg-title">{{ getI18nPath('versionTittle') }}</p>
          <p class="versionMsg-version">
            V{{ versionName }}
            <span v-if="nodeEnvTitle"> {{ nodeEnvTitle }}</span>
          </p>
        </div>
        <div class="systemVersion">
          <span @click="checkUpdates">{{ getI18nPath('checkUpdate') }}</span>
          <span @click="systemVersionClcik">{{ getI18nPath('systeamVersionInfo') }}</span>
        </div>
        <div class="userAgreement">
          <p class="userAgreement-agreement" @click="openUserService">
            {{ getI18nPath('serviceAgreement') }}
          </p>
          <p class="userAgreementLine">|</p>
          <p class="userAgreement-agreement" @click="openPrivacyPolicy">
            {{ getI18nPath('privacyPolicy') }}
          </p>
          <p class="userAgreementLine">|</p>
          <!-- <p class="userAgreement-agreement" @click="openLog">查看日志</p> -->
          <p class="userAgreement-agreement" @click="openQuestionDialog">{{ getI18nPath('questionFeedback') }}</p>
        </div>
        <div class="reserved">
          <p class="reservedCompany">{{ getI18nPath('commpany') }}</p>
          <p class="reservedMsg">
            {{ getI18nPath('copyRight1') }} ©️ {{ getI18nPath('copyRight2') }}
          </p>
        </div>
      </div>
    </el-dialog>
    <el-dialog v-model="dialogTableVisible" :title="getI18nPath('versionInfo')" width="470" :append-to-body="true" center @close="dialogTableVisible = false">
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('deviceType') }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.osName }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('chip') }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.chip }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('cpu') }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.architecture }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('systeamVersion') }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.release }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('systeamLanguage') }}:</div>
        <div class="userSystemClass-msg">
          {{ systemInfo.language }}
        </div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('appVersion') }}:</div>
        <div class="userSystemClass-msg">V{{ versionName }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('networkInfo') }}:</div>
        <div class="userSystemClass-msg">{{ systemInfo.network[0].type }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">{{ getI18nPath('resolution') }}:</div>
        <div class="display-container">
          <div
            class="userSystemClass-msg"
            v-for="(item, index) in systemInfo.displays"
            :key="index"
            style="margin-bottom: 10px"
          >
            ({{ item.size.width }}x{{ item.size.height }}/{{
              item.label || getI18nPath('builtInDisplay')
            }})
          </div>
        </div>
      </div>
      <div @click="copyInfo" class="copySystemMsg">
        <div>{{ getI18nPath('copyVersion') }}</div>
      </div>
    </el-dialog>
    <!-- 问题反馈 -->
    <el-dialog v-model="dialogQuestionVisible" :title="getI18nPath('questionFeedback')" width="470" center @close="handleCloseQuestionDialog" :append-to-body="true"  >
      <div>
        <div class="question-title">{{ getI18nPath('questionDescription') }}:</div>
        <el-input
          v-model="question"
          type="textarea"
          :maxlength="500"
          show-word-limit
          :autosize="{ minRows: 4, maxRows: 6 }"
          :placeholder="getI18nPath('pleaseInputQuestionDescription')"
        />
      </div>
      <el-text class="tips" type="danger"> *{{ getI18nPath('questionFeedbackTips') }}</el-text>
      <div class="question-btn">
        <el-button  @click="dialogQuestionVisible = false">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" @click="submitQuestion" :loading="questionFeedbackLoading">{{ getI18nPath('submit') }}</el-button>
      </div>
    </el-dialog>
    <UpdateNotification></UpdateNotification>
  </div>
</template>
<style scoped lang="less">
.aboutUsclass {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.iconPhoto {
  width: 73px;
  height: 73px;
  margin-top: 23px;
  img {
    width: 100%;
    height: 100%;
  }
}
.versionMsg {
  margin-top: 13px;
  text-align: center;
  .versionMsg-title {
    font-weight: 600;
    font-size: var(--global-font-size);
    margin-bottom: 4px;
    color: #1a1a1a;
  }
  .versionMsg-version {
    font-weight: 400;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #1a1a1a;
  }
}
.reserved {
  margin-top: 20px;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 0.75);
  color: #b2b2b2;
  text-align: center;
  padding-bottom: 23px;
  .reservedCompany {
    margin-bottom: 4px;
  }
}
.systemVersion {
  margin: 10px 0 20px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  span {
    background: #f3f3f3;
    padding: 8px;
    border-radius: 4px;
    margin-right: 10px;
  }
}
.userAgreement {
  display: flex;
  .userAgreement-agreement {
    color: #3d8af5;
    cursor: pointer;
  }
  .userAgreementLine {
    margin: 0 20px;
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
  div {
    padding: 6px;
    background: #ccc;
    display: inline-block;
    border-radius: 4px;
  }
}
.display-container {
  flex-wrap: wrap; /* 超出时换行 */
  gap: 10px; /* 可选：设置元素之间的间距 */
}
.question-btn{
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}
.question-title{
  margin-bottom: 10px;
}
.tips{
  display: block;
  margin: 10px 0;
  line-height: 16px;
}
:deep(.el-dialog__header){
  padding-right: 0 !important;
}
</style>
<style>
.add-friend-dialog{app-region: no-drag;}
</style>