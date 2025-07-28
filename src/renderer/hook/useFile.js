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
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { insertChatSync, updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import { useChatStore } from "@/store/pinia";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { formatBytes, isVideoFile, isImgFile,delay } from "@/common/utils";
import { ElMessage } from "element-plus";
const { saveImageByBase64 } = window.api;
import base64ToFile from "@/common/utils/base64ToFile";
import { uploadImge } from "@/api";
import { updateImageChat } from "@/common/utils/ipcRender/ipcRenderImg";
const { ipcRenderer } = window.electron
import { MESSAGE_TYPE } from "@/constants/index";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.hook.useFile');
export default function useFile() {
  // const { proxy } = getCurrentInstance();
  const chatStore = useChatStore();
  const sendFileVisible = ref(false);
  const file = ref([]);
  const fileMessage = ref("");
  const progress = ref(-1); //文件上传进度
  const nowSession = computed(() => {
    return ref(chatStore.nowSession).value;
  });
  const captureBase64Data = ref('')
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
          callIdList: [],
        },
      };
      sendMessage(sendData);
    }
    const filesToProcess = [...file.value];
    sendFileVisible.value = false;
    fileMessage.value = "";
    file.value = [];

    // 限制一次最多处理的文件数量
    const maxFilesToProcess =
      filesToProcess.length > 9 ? 9 : filesToProcess.length;

    // 等待所有文件处理完成
    const filePromises = [];

    for (let i = 0; i < maxFilesToProcess; i++) {
      const currentFile = filesToProcess[i];
      const clientMessageId = messageIdGenerator();
      await new Promise((resolve) => setTimeout(resolve, 100));
      let fileData = {
        chartType: nowSession.value.thirdType,
        targetID: nowSession.value.thirdID,
        messageType: MESSAGE_TYPE.FILE,
        msgState: 1,
        messageBody: {
          clientMessageId,
          localUrl: currentFile.path,
          fileName: currentFile.name,
          fileUrl: currentFile.path,
          fileUrlCdn: "", //暂时不使用cdn
          fileType: getFileType(currentFile.name),
          fileSuffix: getFileSuffix(currentFile.name),
          fileSize: formatBytes(currentFile.size),
          // 0 未上传 上传中, 1, 上传成功, 2, 上传暂停
          fileState: 0,
          percentage: 1,
        },
      };
      if (isVideoFile(fileData.messageBody.fileSuffix)) {
        fileData.messageType = 13;
        // 获取视频第一帧,创建视频封面
        const base64Data = await ipcRenderer.invoke('capture-first-frame', currentFile.path);
        captureBase64Data.value = base64Data
        const videoImageLocalUrl = await saveImageByBase64(base64Data);
        const { width, height } = await ipcRenderer.invoke('getImageWidthAndHeight', videoImageLocalUrl.filePath);

        fileData.messageBody.videoImageLocalUrl = videoImageLocalUrl.filePath;
        // 视频封面宽度和高度
        fileData.messageBody.videoImageWidth = width;
        fileData.messageBody.videoImageHeight = height;
      } else if (isImgFile(fileData.messageBody.fileSuffix)) {
        fileData = {
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          messageType: 1,
          msgState: 1,
          messageBody: {
            clientMessageId,
            smallImageUrl: "",
            smallImageWide: "",
            smallImageHeight: "",
            imageUrl: "",
            imageWide: "",
            imageHeight: "",
            imageSuffix: getFileSuffix(currentFile.name),
            localUrl: currentFile.path,
          },
        };
      }
      await delay(100);

      // 等待文件消息插入完成
      await insertChatSync(fileData);

      if (fileData.messageType === MESSAGE_TYPE.VIDEO) {
        // 重置上传视频状态fileState =0 作用：上传视频时，先显示上传图标--------start
        fileData.messageBody.fileState = 0;
        let { chartType: thirdType, targetID: thirdID, messageBody } = fileData
        updateFileToChatOrGroup({ thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgContent: JSON.stringify(messageBody) })
        // 重置上传文件状态fileState =0 --------end
        if(!captureBase64Data.value){
          captureBase64Data.value = await ipcRenderer.invoke('capture-first-frame', currentFile.path);
        }
        const base64Data = captureBase64Data.value
          // 添加封面上传重试机制
        const uploadThumbnail = async (maxRetries = 3) => {
          let retryCount = 0;
          
          while (retryCount < maxRetries) {
            try {
              const imgfile = base64ToFile(base64Data, "chatImage.png");
              const result = await uploadImge(imgfile);
              
              // 确保 result 存在且有 resultCode 属性
              if (result && result.resultCode === "200") {
                console.log("视频封面上传成功:", result.content.fileUrl);
                fileData.messageBody.videoImageUrl = result.content.fileUrl;
                fileData.messageBody.videoImageWidth = result.content.fileWidth;
                fileData.messageBody.videoImageHeight = result.content.fileHeight;
                return true;
              } else {
                throw new Error("上传结果无效或上传失败");
              }
            } catch (error) {
              retryCount++;
              console.error(`视频封面上传失败(第${retryCount}次尝试):`, error);
              
              if (retryCount >= maxRetries) {
                console.error("视频封面上传失败，达到最大重试次数");
                return false;
              }
              
              // 指数退避策略
              await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, retryCount - 1)));
            }
          }
        };
        // 先开始上传视频文件，不等待封面图上传完成
        processVideoFile(fileData, currentFile, clientMessageId);
        
        // 异步上传封面图，不阻塞视频上传
        uploadThumbnail().then(success => {
          if (success) {
            console.log("视频封面上传成功，更新消息内容");
            // 更新消息内容，包含封面图信息
            updateFileToChatOrGroup({ 
              thirdID: fileData.targetID, 
              thirdType: fileData.chartType, 
              clientMsgID: fileData.messageBody.clientMessageId, 
              msgContent: JSON.stringify(fileData.messageBody) 
            });
          }
        }).catch(error => {
          console.error("视频封面上传失败:", error);
        });
      } else if (fileData.messageType === MESSAGE_TYPE.IMAGE) {
        processImageFile(currentFile, nowSession.value, clientMessageId);
      } else {
        await delay(100);
         // 重置上传文件状态fileState =0 作用：上传视频时，先显示上传图标--------start
         fileData.messageBody.fileState = 0;
         let { chartType: thirdType, targetID: thirdID, messageBody } = fileData
         updateFileToChatOrGroup({ thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgContent: JSON.stringify(messageBody) })
          // 重置上传文件状态fileState =0 --------end
        window.api.startUploadFile({
          clientMsgID: clientMessageId,
          thirdID: nowSession.value.thirdID,
          thirdType: nowSession.value.thirdType,
          fileData: JSON.stringify(fileData),
          filePath: currentFile.path,
          fileName: currentFile.name,
        });
      }
      // 处理完所有文件后，重置状态
      sendFileVisible.value = false;
      fileMessage.value = "";
      file.value = [];
    }
  };
  // 处理图片文件的函数
  const processImageFile = async (currentFile, nowSession, clientMessageId) => {
    const result = await window.api.readFile(currentFile.path);
    const { code, data } = result;
    if (code == 200) {
      try {
        const blob = new Blob([data], { type: "image/png" });
        const imgFile = new File([blob], "chatImage.png", {
          type: "image/png",
        });

        let userUploadFileObj = await uploadImge(imgFile);
        console.log('userUploadFileObj',userUploadFileObj)
        if (userUploadFileObj.resultCode === "200") {
          const sendData = {
            messageType: MESSAGE_TYPE.IMAGE,
            chartType: nowSession.thirdType,
            targetID: nowSession.thirdID,
            messageBody: {
              ...userUploadFileObj.content,
              clientMessageId,
              smallImageUrl: userUploadFileObj.content.fileThumbnailUrl,
              smallImageWide: userUploadFileObj.content.thumbnailFileWidth,
              smallImageHeight: userUploadFileObj.content.thumbnailFileHeight,
              imageUrl: userUploadFileObj.content.fileUrl,
              imageWide: userUploadFileObj.content.fileWidth,
              imageHeight: userUploadFileObj.content.fileHeight,
              imageSuffix: userUploadFileObj.content.fileSuffix,
              fileReduceUrl: userUploadFileObj.content.fileReduceUrl,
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
        console.log("error", error);
        updateImageChat({
          thirdID: nowSession.thirdID,
          thirdType: nowSession.thirdType,
          clientMsgID: clientMessageId,
          msgState: 3,
        });
      }
    }
  };
  // 处理视频文件的函数
  const processVideoFile = (fileData, currentFile, clientMessageId) => {
    nextTick(async() => {
      const fileName = fileData.messageBody.fileName
      // 无论截图成功与否，都继续上传视频文件
      window.api.startUploadFile({
        clientMsgID: clientMessageId,
        thirdID: nowSession.thirdID,
        thirdType: nowSession.thirdType,
        fileData: JSON.stringify(fileData),
        filePath: currentFile.path,
        fileName: fileName,
      });
    });
  };
  // 取消发送文件
  const cancelSendFile = () => {
    sendFileVisible.value = false;
    fileMessage.value = "";
  };
  const triggerFileInput = async () => {
    
    // 清空已有文件数据
    file.value = [];
    sendFileVisible.value = false;
    fileMessage.value = "";
    
    const data = await window.api.openFileDialog();
    if (!data) return;
    if (data.length > 9) {
      ElMessage.error(getI18nPath('greaterThan'));
      return;
    }
    // 创建一个新的文件对象来存储文件信息
    // 全量文件大小校验
    const hasOversizeFile = data.some(item => item.fileSizeInBytes > 2000 * 1024 * 1024);
    if (hasOversizeFile) {
      ElMessage.error(getI18nPath('upSizeTips'));
      sendFileVisible.value = false;
      file.value = [];
      return;
    }

    for (let i = 0; i < data.length; i++) {
      const fileInfo = {
        name: data[i].fileName,
        size: data[i].fileSizeInBytes,
        id: data[i].id,
        path: data[i].filePath,
        sizeInM: data[i].fileSizeInM,
        data: data[i]
      };

      sendFileVisible.value = true;
      file.value.push(fileInfo);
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

  // 重试上传视频
  const retryUploadFile = async(msgData) => {
    const { fileData, clientMessageId } = msgData;
    if (msgData.messageType === MESSAGE_TYPE.VIDEO) {
      const captureBase64Data = await ipcRenderer.invoke('capture-first-frame', fileData.path);
      const base64Data = captureBase64Data
        // 添加封面上传重试机制
      const uploadThumbnail = async (maxRetries = 3) => {
        let retryCount = 0;
        
        while (retryCount < maxRetries) {
          try {
            const imgfile = base64ToFile(base64Data, "chatImage.png");
            const result = await uploadImge(imgfile);
            
            // 确保 result 存在且有 resultCode 属性
            if (result && result.resultCode === "200") {
              console.log("视频封面上传成功:", result.content.fileUrl);
              fileData.messageBody.videoImageUrl = result.content.fileUrl;
              fileData.messageBody.videoImageWidth = result.content.fileWidth;
              fileData.messageBody.videoImageHeight = result.content.fileHeight;
              return true;
            } else {
              throw new Error("上传结果无效或上传失败");
            }
          } catch (error) {
            retryCount++;
            console.error(`视频封面上传失败(第${retryCount}次尝试):`, error);
            
            if (retryCount >= maxRetries) {
              console.error("视频封面上传失败，达到最大重试次数");
              return false;
            }
            
            // 指数退避策略
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, retryCount - 1)));
          }
        }
      };
      const fileName = fileData.messageBody.fileName
      // 先开始上传视频文件，不等待封面图上传完成
      window.api.startUploadFile({
        clientMsgID: clientMessageId,
        thirdID: fileData.thirdID,
        thirdType: fileData.thirdType,
        fileData: JSON.stringify(fileData),
        filePath: fileData.path,
        fileName: fileName,
      });
      
      // 异步上传封面图，不阻塞视频上传
      uploadThumbnail().then(success => {
        if (success) {
          console.log("重试视频封面上传成功，更新消息内容");
          // 更新消息内容，包含封面图信息
          updateFileToChatOrGroup({ 
            thirdID: fileData.thirdID, 
            thirdType: fileData.thirdType, 
            clientMsgID: clientMessageId, 
            msgContent: JSON.stringify(fileData.messageBody) 
          });
        }
      }).catch(error => {
        console.error("重试视频封面上传失败:", error);
      });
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
    retryUploadFile
  };
}
