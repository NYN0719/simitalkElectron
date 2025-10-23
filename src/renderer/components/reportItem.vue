<script setup>
import { ref, computed, onMounted } from "vue";
import { useAsyncData, uploadFile } from "@/api";
import { getState } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { createMessage } from "@/common/plugins/globalMessage";
import { useI18n } from "vue-i18n";
const { locale } = useI18n();
const props = defineProps({
  reportShow: {
    type: Boolean,
    default: false,
  },
  nowSession: {
    type: Object,
  },
  thirdID:{
    type: String,
  },
  thirdType:{
    type: String,
  },
});
const emit = defineEmits(["update:modelValue", "update:reportShow", "close"]);
const cancle = async () => {
  emit("update:reportShow", false);
  emit("close");
};
const reportList = ref([]);
const reportIndex = ref(null);
const reportName = ref(null);
const textarea = ref("");
const loading = ref(false);
const reportClick = async (item, index) => {
  reportIndex.value = index;
  reportName.value = item.name;
};
const isDisabled = computed(() => {
  if(reportIndex.value == reportList.value.length - 1){
    // 最后一个选项，需要同时满足：选择了选项且输入了内容
    return !!(reportName.value && textarea.value);
  }else{
    // 不是最后一个选项，只需要选择了选项
    return !!reportName.value;
  }
});
const getReportList = async () => {
  const reportReasonRes = await useAsyncData("reportReasonList", {
    systemLanguage:
      locale.value == "zh_CN"
        ? "zh-CN"
        : locale.value == "zh_TW"
          ? "zh-Hant-tw"
          : locale.value == "ru"
            ? "ru"
            : "en-us",
  });
  reportList.value = reportReasonRes.content.data;
};
getReportList();
const submit = async () => {
  loading.value = true;
  try {
    const data = {
      articleType: props.nowSession.thirdType == 0 ? "3" : "4", // 举报类型 0 社区 1 博客 2评论 3 用户 4群组
      reportTitle: reportName.value, // 举报标题
      reportReason: textarea.value, // 举报原因
      reportImages: imgList.value, // 举报的图片
      byReportUser:
        props.nowSession.thirdType == 0 ? props.nowSession.thirdID : "", //被举报的用户ID
      byReportGroup:
        props.nowSession.thirdType == 1 ? props.nowSession.thirdID : "", // 被举报的群组id
    };
    if (imgList.value.length == 0) {
      delete data.reportImages;
    }
    if(props.thirdType == 0){
      delete data.byReportGroup;
    }
    if(props.thirdType == 1){
      delete data.byReportUser;
    }
    const reportRes = await useAsyncData("addReport", data);
    if (reportRes.resultCode == 200) {
      createMessage(getI18nPath("reportSuccess"));
      // 成功时延迟3秒关闭窗口，让用户看到成功提示
      setTimeout(() => {
        cancle();
        reportName.value = "";
        textarea.value = "";
        imgList.value = [];
        reportIndex.value = null;
      }, 2000);
    } else {
      createMessage(reportRes.resultDesc);
      // 失败时不自动关闭窗口，让用户重试
    }
  } catch (error) {
    console.error('举报提交失败:', error);
    // createMessage('举报提交失败，请重试');
  } finally {
    loading.value = false;
  }
};
const imgList = ref([]);
const handleSuccess = async (response) => {
  imgList.value.push(response.content.thumbnailList[0].fileThumbnailUrl);
};
const handleRemove = async (response) => {
  const index = imgList.value.findIndex(
    (item) =>
      item === response.response.content.thumbnailList[0].fileThumbnailUrl
  );
  if (index !== -1) {
    imgList.value.splice(index, 1);
  }
};
const dialogVisible = ref(false);
const dialogImageUrl = ref("");
const handlepreview = async (response) => {
  dialogImageUrl.value =
    response.response.content.thumbnailList[0].fileThumbnailUrl;
  dialogVisible.value = true;
};
const baseUrl = ref("");
const uploadUrl = ref("");
onMounted(async () => {
  const ip = (await getState("apiIp")) || import.meta.env.VITE_API_URL;
  baseUrl.value = ip;
  uploadUrl.value =
    import.meta.env.VITE_APP_TYPE != "global"
      ? `${baseUrl.value}/v1/user/uploadImageFileBatch`
      : `${baseUrl.value}/v1/user/transmitChatFiles`;
});
</script>
<template>
  <div class="reportItem">
    <div class="content">
      <div class="contentFrientList">
        <div class="reportMsgtitle">{{ getI18nPath("reportReson") }}</div>
        <div class="reportItemClass">
          <div
            v-for="(item, index) in reportList"
            :key="index"
            :class="[reportIndex == index ? 'active' : 'reportItemClassItem']"
            @click="reportClick(item, index)"
          >
            <span>{{ item.name }}</span>
          </div>
        </div>
        <div class="mb-10">
          <el-input
            v-model="textarea"
            resize="none"
            style="height: 150px"
            show-word-limit
            :maxlength="2000"
            :minlength="2"
            type="textarea"
            :placeholder="getI18nPath('reportReasonTips')"
          />
        </div>
        <div>
          <div class="reportImgTitle">{{ getI18nPath("reportImage") }}</div>
          <el-upload
            :file-list="imgList"
            accept="image/*"
            :action="uploadUrl"
            list-type="picture-card"
            :on-success="handleSuccess"
            @remove="handleRemove"
            :on-preview="handlepreview"
          >
            <el-icon>
              <Plus />
            </el-icon>
          </el-upload>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <el-button @click="cancle">{{ getI18nPath("cancel") }}</el-button>
      <el-button 
        type="primary" 
        @click="submit" 
        :disabled="!isDisabled"
        :loading="loading"
      >
        {{ loading ? getI18nPath("submitting") : getI18nPath("confirm") }}
      </el-button>
    </div>
    <el-dialog v-model="dialogVisible">
      <div class="dialogImg">
        <img w-full :src="dialogImageUrl" alt="Preview Image" />
      </div>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
.dialogImg {
  display: flex;
  align-items: center;
  justify-content: center;
}

.mb-10 {
  margin-bottom: 10px;
}

.content {
  display: flex;
  flex-direction: column;
  // height:calc(100% - 80px);
}

.reportMsgtitle {
  margin-bottom: 10px;
}
.reportItem {
  padding: 20px;
  // height: calc(100% - 70px);
  overflow: hidden;
}
.reportItemClass {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 10px;

  .reportItemClassItem {
    padding: 10px;
    display: flex;
    cursor: pointer;

    span {
      background: #e0e1e2;
      padding: 10px;
      border-radius: 8px;
      color: black;
    }
  }

  .active {
    padding: 10px;
    display: flex;

    span {
      background: #3d8af5;
      padding: 10px;
      border-radius: 8px;
      color: #fff;
    }
  }
}

.reportImgTitle {
  color: #7f7f7f;
  margin-bottom: 10px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 40px;
  cursor: pointer;
}

.contentList {
  margin: 35px 0;
  display: flex;
  align-items: center;

  img {
    width: 30px;
    height: 30px;
  }
}
:deep(.el-icon--close-tip) {
  display: none;
}
</style>

<style lang="less">
.reportItem {
  :deep(.el-dialog) {
    background: #c8c8c8 !important;
  }

  :deep(.el-input__wrapper) {
    border-radius: 15px !important;
  }

  :deep(.el-dialog__header) {
    padding-bottom: 0 !important;
  }

  :deep(.el-checkbox__inner) {
    width: 15px !important;
    height: 15px !important;
    margin-right: 10px;
  }
}

.reportItem textarea.el-textarea__inner {
  min-height: 0;
  height: 150px;
}
</style>
