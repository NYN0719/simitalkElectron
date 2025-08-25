<script setup>
import { ref, computed } from "vue";
import { ElMessage } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
const { downloadChatFile } = window.api
import { useChatStore } from '@/store/pinia';
const { ipcRenderer } = window.electron
const chatStore = useChatStore();
import moment from "moment";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  groupFileShow: {
    type: Boolean,
    default: false,
  },
  nowSession: {
    type: Object,
  },
});
const emit = defineEmits(["update:modelValue"]);

const cancle = async () => {
  emit("update:groupFileShow", false);
};

const fileListArr = ref({
  downLoadFiles: [],
  freeFiles: [],
});
const getList = async () => {
  const userInfo = await getUserInfo();
  const fileList = await useAsyncData("getGroupFiles", {
    userId: userInfo.id,
    groupId: props.nowSession.thirdID,
  });
  fileListArr.value = fileList.content.data;
};
getList();
const fileShow = ref(false);
const fileState = ref(null);
const openFile = async (num) => {
    if(fileListArr.value.downLoadFiles.length==0 && num ==0){
       return ElMessage({
          message: getI18nPath('noDownFileList'),
        });
    }else if(fileListArr.value.freeFiles.length==0 && num ==1){
      return ElMessage({
          message: getI18nPath('noFreeFileList'),
        });
    }
  fileShow.value = true;
  fileState.value = num;
};
// 计算属性，返回一个包含文件和对应图标路径的对象数组
const fileIcons = computed(() => {
  var  arrList = [];
  if (fileState.value == 0) {
    arrList = fileListArr.value.downLoadFiles;
  } else {
    arrList = fileListArr.value.freeFiles;
  }
  return arrList.map((element) => {
    element.sendTime = moment(element.sendTime).format(getI18nPath('dateInfo'));
    let iconPath = "../assets/images/apk.png"; // 默认图标路径
    switch (element.fileSuffix) {
      case "pdf":
        iconPath = "../assets/images/pdf.png";
        break;
      case "word":
      case "docx":
        iconPath = "../assets/images/word.png";
        break;
      case "jpg":
      case "jpeg": // 注意：jpeg 和 jpg 应该使用不同的图标，这里只是示例
        iconPath = "../assets/images/jpg.png"; // 对于 jpg 和 jpeg，你可能想要不同的图标
        break;
      case "png":
        iconPath = "../assets/images/png.png"; // 注意：这里为 png 指定了正确的图标
        break;
      case "xlsx":
      case "xls": // xlsx 和 xls 使用相同的图标，这里只是示例
        iconPath = "../assets/images/xlsx.png"; // 对于 xlsx 和 xls，你可能想要相同的图标，但最好确认一下
        break;
      case "video":
      case "mp4":
        iconPath = "../assets/images/video.png";
        break;
      case "zip":
        iconPath = "../assets/images/zip.png";
        break;
      case "apk":
        iconPath = "../assets/images/apk.png";
        break;
      default:
        // 默认情况下，可以使用一个通用的图标或者保持默认的 iconPath
        break;
    }
    return { ...element, iconPath }; // 返回一个新的对象，包含原始文件信息和图标路径
  });
});
const downFile = async (data) => {
  try {
    const result = await ipcRenderer.invoke('open-file', data.fileUrl);
    if (!result.success) {
      ElMessage({
        type: "error",
        message: `打开文件失败: ${result.error}`,
      });
    }
  } catch (error) {
    ElMessage({
      type: "error",
      message: `打开文件失败: ${error.message}`,
    });
  }
  // if (fileState.value == 1) {
  //   const item = {
  //     fileName: data.fileName,
  //     fileURL:data.fileUrl
  //   }
  //   ipcRenderer.on(`downloadProgress-${item.fileName}`, (event, data) => {
  //     console.log(data,'12312')
  //     percentage.value = data.progress.toFixed(0);
  //   });
  // } else if (fileState.value == 0) {
  //   //打开文件
  //   ipcRenderer.send('open-file', data.fileUrl)
  // }
}
</script>
<template>
  <div class="reportItem">
    <el-dialog
      :model-value="groupFileShow"
      width="500px"
      center
      @close="cancle"
      :title="getI18nPath('groupFile')"
      style="border-radius: 10px; background: #f3f3f3"

    >
      <div class="content" v-if="!fileShow" style="min-height: 400px">
        <div class="fileList" @click="openFile('1')">
          <div class="fileList-title">{{ getI18nPath('freeFile') }}</div>
          <div class="fileList-num">
            <span>{{ fileListArr.freeFiles.length || 0 }}</span
            ><el-icon size="14"><ArrowRight /></el-icon>
          </div>
        </div>
        <div class="fileList" @click="openFile('0')">
          <div class="fileList-title">{{ getI18nPath('downFile') }}</div>
          <div class="fileList-num">
            <span>{{ fileListArr.downLoadFiles.length || 0 }}</span
            ><el-icon size="14"><ArrowRight /></el-icon>
          </div>
        </div>
      </div>
      <div class="content" v-else style="height: 400px">
        <div
          class="contentList"
          v-for="(item, index) in fileIcons"
          :key="index"
          @click="downFile(item)"
        >
          <div class="contentList-icon">
            <img :src="item.iconPath" alt="" />
          </div>
          <div class="contentList-content">
            <div class="contentList-content-top">
              <div class="contentList-content-top-fileName">
                {{ item.fileName }}
              </div>
              <div class="contentList-content-top-sendTime">{{ item.sendTime }}</div>
            </div>
            <div class="contentList-content-bot">
              {{
                item.fileSize > 1024
                  ? (item.fileSize / 1048576).toFixed(2) + "MB"
                  : item.fileSize + "KB"
              }}
            </div>
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer" v-if="fileShow">
        <el-button @click="fileShow = false">{{ getI18nPath('back') }}</el-button>
    </span>
    </el-dialog>
  </div>
</template>
<style scoped>
.content {
  max-height: 400px;
  overflow-y: scroll;
  margin-top: 10px;
  .fileList {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 30px;
    .fileList-title {
      font-weight: 500;
      font-size: calc(var(--global-font-size) * 0.875);
      color: #181818;
    }
    .fileList-num {
      span {
        font-size: calc(var(--global-font-size) * 0.875);
        color: #7f7f7f;
        margin-right: 10px;
      }
    }
  }
  .contentList {
    display: flex;
    padding: 14px 0;
    max-height: 400px;
    overflow-y: scroll;
    .contentList-icon {
      width: 32px;
      height: 42px;
      margin-right: 10px;
      img {
        width: 100%;
        height: 100%;
      }
    }
    .contentList-content {
      display: flex;
      flex-grow: 1;
      flex-direction: column;
      border-bottom: solid 1px #e7e7e7;
      padding-bottom: 14px;
      .contentList-content-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
        font-size: calc(var(--global-font-size) * 0.75);
        color: #afafaf;
        .contentList-content-top-fileName {
          font-weight: 500;
          font-size: calc(var(--global-font-size) * 0.875);
          color: #181818;
          overflow: hidden; /* 确保超出的内容被裁剪 */
          white-space: nowrap; /* 确保文本在一行内显示 */
          text-overflow: ellipsis; /* 超出部分显示为省略号 */
        }
        .contentList-content-top-sendTime{
            flex-shrink: 0;
        }
      }
      .contentList-content-bot {
        margin-left: auto;
        font-size: calc(var(--global-font-size) * 0.75);
        color: #afafaf;
      }
    }
  }
}
.dialog-footer{
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>
