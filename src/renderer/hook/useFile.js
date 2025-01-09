/*
 * @Author: your name
 * @Date: 2024-10-29 11:09:16
 * @LastEditTime: 2025-01-09 09:43:38
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useFile.js
 */
// 文件上传钩子
import { ref, computed, getCurrentInstance, nextTick } from "vue";
import {
  sendMessage,
} from "@/common/utils/ipcRendererEvents";
import { insertChatSync } from "@/common/utils/ipcRender/ipcRenderChat"
import { useChatStore } from "@/store/pinia";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { formatBytes, isVideoFile, isImgFile } from "@/common/utils";
// import  {$message} from "e";
import { ElMessage } from "element-plus";
const { saveImageByBase64 } = window.api;
import base64ToFile from "@/common/utils/base64ToFile";
import { uploadImge } from "@/api";





export default function useFile() {
  const { proxy } = getCurrentInstance();
  const chatStore = useChatStore();
  const sendFileVisible = ref(false);
  const file = ref({});
  const fileMessage = ref("");
  const progress = ref(-1); //文件上传进度
  const nowSession = computed(() => {
    return ref(chatStore.nowSession).value;
  });
  // 选择文件并且发送
  const selectAndSendFile = async () => {
    const clientMessageId = messageIdGenerator();
    if (fileMessage.value) {
      const sendData = {
        messageType: 0,
        chartType: nowSession.value.thirdType,
        msgContent: fileMessage.value,
        targetID: nowSession.value.thirdID,
        messageBody: {
          callNameList: [],
          callIdList: []
        }
      };
      sendMessage(sendData);
    }
    let fileData = {
      chartType: nowSession.value.thirdType,
      targetID: nowSession.value.thirdID,
      messageType: 5,
      msgState: 1,
      messageBody: {
        clientMessageId,
        localUrl: file.value.path,
        fileName: file.value.name,
        fileUrl: file.value.path,
        fileUrlCdn: "", //暂时不使用cdn
        fileType: getFileType(file.value.name),
        fileSuffix: getFileSuffix(file.value.name),
        fileSize: formatBytes(file.value.size),
        // 0 未上传 上传中, 1, 上传成功, 2, 上传暂停
        fileState: 0,
        percentage: 1,
      }
    }
    if (isVideoFile(fileData.messageBody.fileSuffix)) {

      fileData.messageType = 13;
    }
    await insertChatSync(fileData);

    if (isVideoFile(fileData.messageBody.fileSuffix)) {
      nextTick(() => {
        function videoToCanvas() {
          setTimeout(async () => {
            const video = document.getElementById(`video_${clientMessageId}`);
            const canvas = document.getElementById(`canvas_${clientMessageId}`);
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            if (video.readyState >= 2) {
              // 将视频的当前帧绘制到 canvas 上
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              // 将 canvas 转换为图像数据 URL
              const base64Data = canvas.toDataURL('image/png');
              const videoImageLocalUrl = await saveImageByBase64(base64Data)
              fileData.messageBody.videoImageLocalUrl = videoImageLocalUrl.filePath;
              const imgfile = base64ToFile(base64Data, "chatImage.png");
              let result = await uploadImge(imgfile);
              if (result.resultCode === "200") {
                fileData.messageBody.videoImageUrl = result.content.fileUrl;
                fileData.messageBody.videoImageWidth = result.content.fileWidth;
                fileData.messageBody.videoImageHeight = result.content.fileHeight;
              }
              window.api.startUploadFile({
                clientMsgID: clientMessageId,
                thirdID: nowSession.value.thirdID,
                thirdType: nowSession.value.thirdType,
                fileData: JSON.stringify(fileData),
                filePath: file.value.path,
                fileName: file.value.name,
              });
            } else {
              videoToCanvas()
            }
          }, 500)
        };
        videoToCanvas()
      })
    } else if (isImgFile(fileData.messageBody.fileSuffix)) {
      let fileData = {
        chartType: nowSession.value.thirdType,
        targetID: nowSession.value.thirdID,
        messageType: 1,
        msgState: 1,
        messageBody: {
          clientMessageId,
          smallImageUrl: '',
          smallImageWide: '',
          smallImageHeight: '',
          imageUrl: '',
          imageWide: '',
          imageHeight: '',
          imageSuffix: '',
        }
      }

    }
    else {
      window.api.startUploadFile({
        clientMsgID: clientMessageId,
        thirdID: nowSession.value.thirdID,
        thirdType: nowSession.value.thirdType,
        fileData: JSON.stringify(fileData),
        filePath: file.value.path,
        fileName: file.value.name,
      });
    }



    sendFileVisible.value = false;
    fileMessage.value = ''
  }


  // 取消发送文件
  const cancelSendFile = () => {
    sendFileVisible.value = false;
    fileMessage.value = ''
  };
  const triggerFileInput = async () => {
    const data = await window.api.openFileDialog();
    console.log(data, '12332123');

    if (!data) return;

    // 创建一个新的文件对象来存储文件信息
    const fileInfo = {
      name: data.fileName,
      size: data.fileSizeInBytes,
      id: data.id,
      path: data.filePath,
      sizeInM: data.fileSizeInM,
      data: data
    };

    // 检查文件大小
    if (fileInfo.size > 600 * 1024 * 1024) {
      ElMessage.error("文件大小超过600MB，请重新选择！");
      console.log('文件大小超过600MB，请重新选择！');
    } else {
      // 展开发送文件框
      sendFileVisible.value = true;
      // 如果需要，可以将 fileInfo 赋值给 file.value
      file.value = fileInfo; // 这里假设 file 是一个响应式对象
    }
  };


  const updateProgress = (value) => {
    console.log("进度：", value);
    progress.value = value;
    //实时修改上传进度，100时修改消息状态
  };
  const getFileSuffix = (filename) => {
    const parts = filename.split(".");
    return parts[parts.length - 1];
  };
  const getFileType = (filename) => {
    const suffix = getFileSuffix(filename);
    if (
      suffix === "jpg" ||
      suffix === "png" ||
      suffix === "jpeg" ||
      suffix === "gif"
    ) {
      return 0;
    } else if (
      suffix === "mp4" ||
      suffix === "avi" ||
      suffix === "mov" ||
      suffix === "wmv" ||
      suffix === "flv" ||
      suffix === "mkv" ||
      suffix === "rmvb" ||
      suffix === "rm" ||
      suffix === "3gp" ||
      suffix === "webm" ||
      suffix === "m4v" ||
      suffix === "mpg"
    ) {
      return 1;
    } else if (
      suffix === "mp3" ||
      suffix === "wav" ||
      suffix === "wma" ||
      suffix === "aac" ||
      suffix === "flac" ||
      suffix === "ogg" ||
      suffix === "m4a" ||
      suffix === "aiff" ||
      suffix === "wma" ||
      suffix === "amr" ||
      suffix === "mid" ||
      suffix === "ape"
    ) {
      return 1;
    } else if (suffix === "doc" || suffix === "docx") {
      return 2;
    } else if (suffix === "xls" || suffix === "xlsx") {
      return 3;
    } else if (suffix === "pdf") {
      return 4;
    } else if (
      suffix === "zip" ||
      suffix === "rar" ||
      suffix === "7z" ||
      suffix === "tar" ||
      suffix === "gz" ||
      suffix === "iso" ||
      suffix === "cab" ||
      suffix === "dmg" ||
      suffix === "lzh" ||
      suffix === "arj" ||
      suffix === "z" ||
      suffix === "ace" ||
      suffix === "lz"
    ) {
      return 6;
    } else {
      return 5;
    }
  };

  return {
    sendFileVisible,
    file,
    // fileInput,
    fileMessage,
    progress,
    selectAndSendFile,
    cancelSendFile,
    // handleFileChange,
    triggerFileInput,
    getFileType,
  };
}
