<!-- 添加好友 -->
<script setup>
import { onMounted, ref } from "vue";
import { getState } from "@/store";
const { ipcRenderer } = window.electron;
// import { ElMessage } from "element-plus";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import UpdateNotification from "./UpdateNotification.vue";
import { CHILD_VERSION } from "@/constants/config";
import { createMessage } from "@/common/plugins/globalMessage";
const chatStore = useChatStore();

const props = defineProps({
  aboutUsModelShow: {
    type: Boolean,
    default: false,
  },
});
const systemInfo = ref({});
const getObjInfo = async () => {
  try {
    systemInfo.value = await ipcRenderer.invoke("get-system-info");
  } catch (error) {
    console.error("获取系统信息失败:", error);
  }
};
getObjInfo();
const version = ref("2.6.0");
const getVersion = async () => {
  version.value = await getState("appVersion");
};
getVersion();
const emit = defineEmits(["update:modelValue"]);
const cancelAddFriend = async () => {
  emit("update:aboutUsModelShow", false);
};
const openUserService = async () => {
  await window.api.openExternal(
    "https://cnv0rhttwcqq.objectstorage.ap-singapore-1.oci.customer-oci.com/n/cnv0rhttwcqq/b/bucket-im/o/im-system%2Fsimitalk_user_service_agreement.html"
  );
};

const openPrivacyPolicy = async () => {
  await window.api.openExternal(
    "https://cnv0rhttwcqq.objectstorage.ap-singapore-1.oci.customer-oci.com/n/cnv0rhttwcqq/b/bucket-im/o/im-system%2Fsimitalk_user_privacy_policy.html"
  );
};
const dialogTableVisible = ref(false);
const systemVersionClcik = () => {
  dialogTableVisible.value = true;
};
const copyInfo = () => {
  const info = `
        设备类型: ${systemInfo.value.osName}
        芯片: ${systemInfo.value.chip}
        CPU: ${systemInfo.value.architecture}
        系统版本: ${systemInfo.value.release}
        系统语言: ${systemInfo.value.language}
        当前App版本: v${version}${CHILD_VERSION}
        网络信息：${systemInfo.value.network && systemInfo.value.network.length > 0 ? systemInfo.value.network[0].type : "无网络信息"}
        分辨率: ${systemInfo.value.displays.map((item) => `(${item.size.width}x${item.size.height}/${item.label || "内置显示屏"})`).join(", ")}
      `;

  // 使用 Clipboard API 复制信息
  navigator.clipboard
    .writeText(info)
    .then(() => {
      createMessage("复制成功");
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
    appVersion:version.value 
  }).then(res=>{
    if(res.resultCode ==200){
      if(!res.content.upgrade){
        createMessage('当前已是最新版本')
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
      createMessage('问题反馈成功')
      dialogQuestionVisible.value = false;
    }else{
      createMessage('问题反馈失败:'+res?.resultDesc)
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
      title="关于私米"
      @close="cancelAddFriend"
      center
    >
      <div class="aboutUsclass">
        <div class="iconPhoto">
          <img src="../assets/images/icon.png" alt="" />
        </div>
        <div class="versionMsg">
          <p class="versionMsg-title">私米</p>
          <p class="versionMsg-version">
            V{{ version }}{{ CHILD_VERSION }}
            <span v-if="nodeEnvTitle"> {{ nodeEnvTitle }}</span>
          </p>
        </div>
        <div class="systemVersion">
          <span @click="checkUpdates">检查更新</span>
          <span @click="systemVersionClcik">系统版本信息</span>
        </div>
        <div class="userAgreement">
          <p class="userAgreement-agreement" @click="openUserService">
            服务协议
          </p>
          <p class="userAgreementLine">|</p>
          <p class="userAgreement-agreement" @click="openPrivacyPolicy">
            隐私政策
          </p>
          <p class="userAgreementLine">|</p>
          <!-- <p class="userAgreement-agreement" @click="openLog">查看日志</p> -->
          <p class="userAgreement-agreement" @click="openQuestionDialog">问题反馈</p>
        </div>
        <div class="reserved">
          <p class="reservedCompany">北京隋唐史信息科技有限公司版权所有</p>
          <p class="reservedMsg">
            Copytight ©️ 2025私米 com，All Rights Reserved
          </p>
        </div>
      </div>
    </el-dialog>
    <el-dialog v-model="dialogTableVisible" title="版本信息" width="470">
      <div class="userSystemClass">
        <div class="userSystemClass-title">设备类型:</div>
        <div class="userSystemClass-msg">{{ systemInfo.osName }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">芯片:</div>
        <div class="userSystemClass-msg">{{ systemInfo.chip }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">CPU:</div>
        <div class="userSystemClass-msg">{{ systemInfo.architecture }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">系统版本:</div>
        <div class="userSystemClass-msg">{{ systemInfo.release }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">系统语言:</div>
        <div class="userSystemClass-msg">
          {{ systemInfo.language }}
        </div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">当前App版本:</div>
        <div class="userSystemClass-msg">V{{ version }}{{ CHILD_VERSION }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">网络信息:</div>
        <div class="userSystemClass-msg">{{ systemInfo.network[0].type }}</div>
      </div>
      <div class="userSystemClass">
        <div class="userSystemClass-title">分辨率:</div>
        <div class="display-container">
          <div
            class="userSystemClass-msg"
            v-for="(item, index) in systemInfo.displays"
            :key="index"
            style="margin-bottom: 10px"
          >
            ({{ item.size.width }}x{{ item.size.height }}/{{
              item.label || "内置显示屏"
            }})
          </div>
        </div>
      </div>
      <div @click="copyInfo" class="copySystemMsg">
        <div>复制版本信息</div>
      </div>
    </el-dialog>
    <!-- 问题反馈 -->
    <el-dialog v-model="dialogQuestionVisible" title="问题反馈" width="470" center @close="handleCloseQuestionDialog">
      <div>
        <div class="question-title">问题描述:</div>
        <el-input 
          v-model="question" 
          type="textarea" 
          :maxlength="500" 
          show-word-limit  
          :autosize="{ minRows: 4, maxRows: 6 }" 
          placeholder="请输入问题描述"
        />
      </div>
      <el-text class="tips" type="danger"> *进行问题反馈将上传您的应用日志，用以问题排查，日志内不会涉及您的聊天记录等隐私信息，请悉知。</el-text>
      <div class="question-btn">
        <el-button  @click="dialogQuestionVisible = false">取消</el-button>
        <el-button type="primary" @click="submitQuestion" :loading="questionFeedbackLoading">提交</el-button>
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
    font-size: 16px;
    margin-bottom: 4px;
    color: #1a1a1a;
  }
  .versionMsg-version {
    font-weight: 400;
    font-size: 14px;
    color: #1a1a1a;
  }
}
.reserved {
  margin-top: 20px;
  font-weight: 500;
  font-size: 12px;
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

</style>
