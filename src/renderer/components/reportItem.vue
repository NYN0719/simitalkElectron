<script setup>
import { ref, computed ,onMounted} from "vue";
import { useAsyncData, uploadFile } from "@/api";
import { ElMessage } from "element-plus";
import { getState } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useI18n } from 'vue-i18n';
const { locale } = useI18n();
const props = defineProps({
  reportShow: {
    type: Boolean,
    default: false,
  },
  nowSession: {
    type: Object,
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
const reportClick = async (item, index) => {
  reportIndex.value = index;
  reportName.value = item.name;
};
const isDisabled = computed(() => {
  return reportName.value && textarea.value;
});
const getReportList = async () => {
  const reportReasonRes = await useAsyncData("reportReasonList",{systemLanguage:locale.value == 'zh_CN' ? 'zh-CN': locale.value == 'zh_TW' ? 'zh-Hant-tw':locale.value == 'ru' ? 'ru' : 'en-us'});
  reportList.value = reportReasonRes.content.data;
};
getReportList();
const submit = async () => {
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
  const reportRes = await useAsyncData("addReport", data);
  if (reportRes.resultCode == 200) {
    ElMessage.success(getI18nPath('reportSuccess'));
    setTimeout(() => {
      cancle();
    });
  } else {
    ElMessage.error(reportRes.resultDesc);
    setTimeout(() => {
      cancle();
    });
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
const baseUrl = ref('');
const uploadUrl = ref('');
onMounted(async() => {
  const ip = await getState('apiIp') || import.meta.env.VITE_API_URL
  baseUrl.value = ip
  uploadUrl.value =import.meta.env.VITE_APP_TYPE != 'global'? `${baseUrl.value}/v1/user/uploadImageFileBatch` : `${baseUrl.value}/v1/user/transmitChatFiles`;
})
</script>
<template>
  <div class="reportItem">
    <el-dialog
      :model-value="reportShow"
      width="500px"
      center
      :show-close="false"
      @close="cancle"
    >
      <div class="content">
        <div class="contentFrientList">
          <div class="reportMsgtitle">{{ getI18nPath('reportReson') }}</div>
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
            <div class="reportImgTitle">{{ getI18nPath('reportImage') }}</div>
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
      <span slot="footer" class="dialog-footer">
        <el-button @click="cancle">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" @click="submit" :disabled="!isDisabled"
          >{{ getI18nPath('confirm') }}</el-button
        >
      </span>
    </el-dialog>
    <el-dialog v-model="dialogVisible">
      <div class="dialogImg">
        <img
          w-full
          :src="dialogImageUrl"
          alt="Preview Image"
        />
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
}

.reportMsgtitle {
  margin-bottom: 10px;
}

.reportItemClass {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 10px;

  .reportItemClassItem {
    padding: 10px;
    display: flex;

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
