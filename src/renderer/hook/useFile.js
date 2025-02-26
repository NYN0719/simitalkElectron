/*
 * @Author: your name
 * @Date: 2024-10-29 11:09:16
 * @LastEditTime: 2025-01-21 22:38:03
 * @LastEditors: guoweikaideMacBook-Pro-2.local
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
import { ElMessage } from "element-plus";
const { saveImageByBase64 } = window.api;
import base64ToFile from "@/common/utils/base64ToFile";
import { uploadImge } from "@/api";
import { updateImageChat } from "@/common/utils/ipcRender/ipcRenderImg";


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
    const currentFile = { ...file.value };
    console.log('clientMessageId', clientMessageId)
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
        localUrl: currentFile.path,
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
    } else if (isImgFile(fileData.messageBody.fileSuffix)) {
      fileData = {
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
          imageSuffix: getFileSuffix(file.value.name),
          localUrl: currentFile.path,
        }
      }
    }
    await insertChatSync(fileData);
    sendFileVisible.value = false;
    fileMessage.value = ''
    file.value = {}; 
    if (fileData.messageType === 13) {
      nextTick(() => {
        function videoToCanvas(localUrl, fileName, nowSession) {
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
                thirdID: nowSession.thirdID,
                thirdType: nowSession.thirdType,
                fileData: JSON.stringify(fileData),
                filePath: currentFile.path,
                fileName: fileName
              });
            } else {
              videoToCanvas(localUrl, fileName)
            }
          }, 500)
        };
        videoToCanvas(fileData.messageBody.localUrl, fileData.messageBody.fileName, nowSession.value)
      })
    } else if (fileData.messageType === 1) {
      async function uploadImgeTask(currentFile, nowSession) {
        const result = await window.api.readFile(currentFile.path);
        const { code, data } = result;
        const blob = new Blob([data], { type: "image/png" }); // 创建 Blob 对象
        const imgFile = new File([blob], "chatImage.png", { type: "image/png" });

        if (code == 200) {
          try {
            console.log('imgFile',imgFile)
            let userUploadFileObj = await uploadImge(imgFile);
            if (userUploadFileObj.resultCode === "200") {
              const sendData = {
                messageType: 1,
                chartType: nowSession.thirdType,
                targetID: nowSession.thirdID,
                messageBody: {
                  clientMessageId,
                  smallImageUrl: userUploadFileObj.content.fileThumbnailUrl,
                  smallImageWide: userUploadFileObj.content.thumbnailFileWidth,
                  smallImageHeight: userUploadFileObj.content.thumbnailFileHeight,
                  imageUrl: userUploadFileObj.content.fileUrl,
                  imageWide: userUploadFileObj.content.fileWidth,
                  imageHeight: userUploadFileObj.content.fileHeight,
                  imageSuffix: userUploadFileObj.content.fileSuffix,
                  localUrl: currentFile.path,
                },
              };
              sendMessage(sendData);
            } else {
              updateImageChat({
                thirdID: nowSession.thirdID,
                thirdType: nowSession.thirdType,
                clientMsgID: clientMessageId,
                msgState: 3,
              });
            }
          } catch (error) {
            console.log('error', error);
            updateImageChat({
              thirdID: nowSession.thirdID,
              thirdType: nowSession.thirdType,
              clientMsgID: clientMessageId,
              msgState: 3,
            });
          }
        }
      }
      uploadImgeTask(currentFile, nowSession.value)
    } else {
      window.api.startUploadFile({
        clientMsgID: clientMessageId,
        thirdID: nowSession.value.thirdID,
        thirdType: nowSession.value.thirdType,
        fileData: JSON.stringify(fileData),
        filePath: currentFile.path,
        fileName: currentFile.name,
      });
    }
  }


  // 取消发送文件
  const cancelSendFile = () => {
    sendFileVisible.value = false;
    fileMessage.value = ''
  };
  const triggerFileInput = async () => {
    const data = await window.api.openFileDialog();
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
    if (fileInfo.size > 1000 * 1024 * 1024) {
      ElMessage.error("文件大小超过1GB，请重新选择！");
      console.log('文件大小超过1GB，请重新选择！');
    } else {
      // 展开发送文件框
      sendFileVisible.value = true;
      // 如果需要，可以将 fileInfo 赋值给 file.value
      file.value = fileInfo; // 这里假设 file 是一个响应式对象
    }
  };


  const updateProgress = (value) => {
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
