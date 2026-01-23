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
const reportLoading = ref(true);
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
  reportLoading.value = true;
  try {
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
    reportList.value = reportReasonRes?.content?.data || [];
  } catch (error) {
    console.error("获取举报原因失败", error);
    reportList.value = [];
  } finally {
    reportLoading.value = false;
  }
};
getReportList();

// 子社区举报原因映射表
const reasonIdList = [
  {
    name: '赌博',
    value: 1,
  },
  {
    name: '色情低俗',
    value: 2,
  },
  {
    name: '政治谣言',
    value: 3,
  },
  {
    name: '暴恐血腥',
    value: 4,
  },
  {
    name: '违法犯罪及违禁品',
    value: 5,
  },
  {
    name: '传播谣言信息',
    value: 6,
  },
  {
    name: '欺诈',
    value: 7,
  },
  {
    name: '骚扰',
    value: 8,
  },
  {
    name: '其他行为',
    value: 9,
  },
];

const submit = async () => {
  loading.value = true;
  try {
    // 确保 thirdType 是数字类型
    const thirdType = Number(props.nowSession.thirdType);
    
    let data = {
      articleType: thirdType === 2 ? "0" : (thirdType === 0 ? "3" : "4"), // 举报类型 0 社区 1 博客 2评论 3 用户 4群组
      reportReason: textarea.value, // 举报原因
      fileUrl: imgList.value, // 举报的图片
    };
    
    // 添加 reportTitle 参数（从 reasonIdList 中获取对应的 value）
    const reasonItem = reasonIdList.find(item => item.name === reportName.value);
    if (reasonItem) {
      data.reportTitle = reasonItem.value;
    }
    
    // 根据举报类型添加对应的ID字段
    if (thirdType === 2) {
      // 社区内容举报
      data.articleId = props.nowSession.thirdID;
      // 如果是子社区帖子，添加 communityId 和 reasonId
      if (props.nowSession.isSubCommunity && props.nowSession.communityId) {
        data.communityId = props.nowSession.communityId;
        // 根据选择的举报标题映射 reasonId
        if (reasonItem) {
          data.reasonId = reasonItem.value;
        }
      }
    } else if (thirdType === 0) {
      // 用户举报
      data.byReportUser = props.nowSession.thirdID;
    } else if (thirdType === 1) {
      // 群组举报
      data.byReportGroup = props.nowSession.thirdID;
    }
    
    if (imgList.value.length == 0) {
      delete data.fileUrl;
    }
    // 只返回响应数据，不调用API
    if(props.nowSession.onlyReponseData){
      if (reasonItem) {
        data.reasonId = reasonItem.value;
      }
      window.api.dispatchRendererMessage({
        channel: 'report-window-response',
        payload: JSON.parse(JSON.stringify(data)),
        target: { name: 'third-party-admin' },
        includeSender: false,
        fallbackToMain: true,
      });
      cancle();
      return
    }
    // 根据不同场景选择对应的接口
    let apiName;
    if (thirdType === 2 && props.nowSession.isSubCommunity) {
      // 子社区帖子举报 - 使用子社区举报接口
      apiName = "communityReport";
    } else if (props.nowSession.isAdminDelete) {
      // 管理员删帖 - 重新构建参数
      const reasonItem = reasonIdList.find(item => item.name === reportName.value);
      data = {
        communityId: props.nowSession.communityId, // 子社区ID
        articleId: props.nowSession.thirdID, // 帖子ID
        extendReason: textarea.value, // 举报理由
        reasonId: reasonItem ? reasonItem.value : null // 举报原因ID
      };
      // 如果上传了图片，添加 fileUrl 参数
      if (imgList.value.length > 0) {
        data.fileUrl = imgList.value;
      }
      apiName = "deleteCommunityPost";
    } else if (props.nowSession.isMarkAd) {
      // 标记广告 - 重新构建参数
      const reasonItem = reasonIdList.find(item => item.name === reportName.value);
      data = {
        communityId: props.nowSession.communityId, // 子社区ID
        reasonId: reasonItem ? reasonItem.value : null, // 举报原因ID
        articleId: props.nowSession.thirdID, // 帖子ID
        extendReason: textarea.value, // 举报理由
        type: 'setAdSignage', // 标记广告
      };
      // 如果上传了图片，添加 fileUrl 参数
      if (imgList.value.length > 0) {
        data.fileUrl = imgList.value;
      }
      apiName = "markAdvertisement";
    } else {
      // 默认举报接口 - 包含社区帖子、用户、群组
      apiName = "addReport";
    }
    
    let reportRes;
    try {
      reportRes = await useAsyncData(apiName, data);
    } catch (apiError) {
      createMessage('网络请求失败，请检查网络连接');
      return;
    }
    
    if (reportRes && reportRes.resultCode == 200) {
      createMessage(getI18nPath("reportSuccess"));
      // 成功时延迟3秒关闭窗口，让用户看到成功提示
      setTimeout(() => {
        cancle();
        reportName.value = "";
        textarea.value = "";
        imgList.value = [];
        reportIndex.value = null;
      }, 2000);
    } else if (reportRes && reportRes.resultDesc) {
      createMessage(reportRes.resultDesc);
      // 失败时不自动关闭窗口，让用户重试
    } else {
      createMessage('提交失败，请重试');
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
    <div class="content" v-if="!reportLoading">
      <div class="contentFrientList">
        <div class="reportMsgtitle">{{ getI18nPath("reportReson") }}</div>
        <el-empty
          v-if="!reportList.length"
          :description="getI18nPath('noReportReason') || '暂无举报原因'"
          image-size="100"
          class="report-empty"
        />
        <div v-else class="reportItemClass">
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
    <div class="content skeleton-container" v-else>
      <el-skeleton animated>
        <template #template>
          <div class="skeleton-section">
            <div class="skeleton-title"></div>
            <div class="skeleton-chip-group">
              <el-skeleton-item
                v-for="n in 6"
                :key="`chip-${n}`"
                variant="button"
                class="skeleton-chip"
              />
            </div>
          </div>
          <div class="skeleton-section">
            <div class="skeleton-title"></div>
            <el-skeleton-item variant="rect" class="skeleton-textarea" />
          </div>
          <div class="skeleton-section">
            <div class="skeleton-title"></div>
            <div class="skeleton-upload">
              <el-skeleton-item
                v-for="n in 3"
                :key="`upload-${n}`"
                variant="image"
                class="skeleton-upload-thumb"
              />
            </div>
          </div>
        </template>
      </el-skeleton>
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
    <el-dialog v-model="dialogVisible" width="80%">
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
.report-empty {
  margin: 16px 0 24px;
}
.skeleton-container {
  justify-content: center;
  padding: 20px;
}
.skeleton-section {
  margin-bottom: 24px;
}
.skeleton-title {
  width: 160px;
  height: 18px;
  border-radius: 10px;
  background: #efefef;
  margin-bottom: 12px;
}
.skeleton-chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.skeleton-chip {
  width: 120px;
  height: 36px;
  border-radius: 8px;
}
.skeleton-textarea {
  width: 100%;
  height: 150px;
  border-radius: 16px;
}
.skeleton-upload {
  display: flex;
  gap: 12px;
}
.skeleton-upload-thumb {
  width: 90px;
  height: 90px;
  border-radius: 12px;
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
